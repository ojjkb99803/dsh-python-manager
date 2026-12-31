/**
 * Host half of the Python environment manager.
 *
 * The plugin owns three surfaces:
 * - a same-origin JSON API for the manager page;
 * - a trusted shell-environment contributor that tells the Python shims which
 *   bound interpreter one tool call must use;
 * - a `load_workspace_dependencies` result rewrite, so a skill that asks DSH
 *   for its bundled Python receives the bound environment instead.
 *
 * Bindings live outside every skill and workspace file, in
 * `$DSH_HOME/python-env-manager/state.json`.
 */
import { randomUUID } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import * as core from './lib/core.js'

const execFileAsync = promisify(execFile)
const API_PATH = '/api/python-env-manager'
const MAX_BODY_BYTES = 1024 * 1024
const ENV_CACHE_MS = 15_000
const PACKAGE_CACHE_MS = 20_000
const CONDA_CACHE_MS = 30_000
const PENDING_MS = 5 * 60_000

export const name = 'python-env-manager'
export const inject = [
  'webServer', 'connection', 'subprocess', 'workspaceRegistry', 'skills', 'shellEnv', 'agents',
]

function errorMessage(error) {
  if (error instanceof Error) return error.message
  return String(error)
}

function tail(text, limit = 12_000) {
  const value = String(text || '')
  return value.length <= limit ? value : value.slice(value.length - limit)
}

function jsonResponse(res, status, payload) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(payload))
}

async function readJsonBody(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) throw new Error('请求体过大。')
    chunks.push(chunk)
  }
  const text = Buffer.concat(chunks).toString('utf8')
  if (text.trim() === '') return {}
  try {
    const parsed = JSON.parse(text)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) throw new Error('请求体必须是 JSON 对象。')
    return parsed
  } catch (error) {
    throw new Error(`无法解析请求：${errorMessage(error)}`)
  }
}

function condaMetaPythonVersion(envPath) {
  const meta = join(envPath, 'conda-meta')
  try {
    for (const file of readdirSync(meta)) {
      if (!file.startsWith('python-') || !file.endsWith('.json')) continue
      const parsed = JSON.parse(readFileSync(join(meta, file), 'utf8'))
      if (typeof parsed.version === 'string') return parsed.version
    }
  } catch { /* no conda metadata */ }
  return ''
}

export function apply(ctx, config = {}) {
  const statePath = config.statePath ? resolve(config.statePath) : core.defaultStatePath()
  const shimDir = config.shimDir ? resolve(config.shimDir) : join(dirname(statePath), 'shim')
  const defaultIndexUrl = core.validateIndexUrl(config.defaultIndexUrl || core.DEFAULT_INDEX_URL) || core.DEFAULT_INDEX_URL
  let state = core.readState(statePath)
  let disposed = false

  let condaCache = { at: 0, value: undefined }
  let envListCache = { at: 0, value: [] }
  let envCache = new Map()
  let packageCache = new Map()
  let distributionCache = new Map()
  const inspectCache = new Map()
  const activeSkills = new Map()
  const activeSkillLogCache = new Map()
  const pending = new Map()
  let mutationChain = Promise.resolve()
  let fallbackPython = ''

  const log = (message) => {
    try { ctx.logger?.warn?.(`python-env-manager: ${message}`) } catch { /* logger is optional */ }
  }

  function serialize(work) {
    if (disposed) return Promise.reject(new Error('Python 环境管理器正在卸载。'))
    const pendingWork = mutationChain.then(work)
    mutationChain = pendingWork.catch(() => undefined)
    return pendingWork
  }

  async function run(argv, options = {}) {
    const env = {
      ...process.env,
      PYTHONUTF8: '1',
      PYTHONIOENCODING: 'utf-8',
      ...options.env,
    }
    const native = core.nativeArgv(argv)
    if (ctx.subprocess?.spawn) {
      let handle
      try {
        handle = ctx.subprocess.spawn({
          argv: native,
          cwd: options.cwd || process.cwd(),
          stdio: {
            stdin: 'ignore',
            stdout: { maxBytes: 16 * 1024 * 1024 },
            stderr: { maxBytes: 8 * 1024 * 1024 },
          },
          graceMs: 5_000,
          env,
        })
      } catch (error) {
        log(`subprocess.spawn failed for ${native[0]}: ${errorMessage(error)}`)
      }
      if (handle !== undefined) {
        try {
          const outcome = await handle.done
          const stdout = handle.collected?.stdout?.readFrom(0).text ?? ''
          const stderr = handle.collected?.stderr?.readFrom(0).text ?? ''
          return { code: outcome.exitCode ?? -1, stdout, stderr }
        } catch (error) {
          return { code: -1, stdout: '', stderr: errorMessage(error) }
        }
      }
    }
    try {
      const result = await execFileAsync(native[0], native.slice(1), {
        cwd: options.cwd || process.cwd(),
        env,
        timeout: options.timeoutMs || 120_000,
        windowsHide: true,
        maxBuffer: 32 * 1024 * 1024,
      })
      return { code: 0, stdout: result.stdout ?? '', stderr: result.stderr ?? '' }
    } catch (error) {
      return {
        code: typeof error?.code === 'number' ? error.code : 1,
        stdout: error?.stdout ?? '',
        stderr: error?.stderr ?? errorMessage(error),
      }
    }
  }

  async function getCondaInfo(force = false) {
    const now = Date.now()
    if (!force && condaCache.value !== undefined && now - condaCache.at < CONDA_CACHE_MS) return condaCache.value
    const path = core.detectCondaPath(config.condaPath)
    if (!path) {
      const value = {
        found: false, path: '', root: '', version: '',
        error: '未找到 conda。请安装 Miniconda，或在插件配置中设置 condaPath。',
      }
      condaCache = { at: now, value }
      return value
    }
    const root = core.condaRootFromPath(path)
    const result = await run([path, '--version'], { timeoutMs: 20_000 })
    const value = {
      found: true,
      path,
      root,
      version: result.code === 0 ? (result.stdout || result.stderr).trim() : '',
      ...(result.code === 0 ? {} : { error: tail(result.stderr || result.stdout, 2_000) }),
    }
    condaCache = { at: now, value }
    return value
  }

  function syncEnvBasics() {
    const path = core.detectCondaPath(config.condaPath)
    const root = path ? core.condaRootFromPath(path) : ''
    const basics = core.scanEnvPaths(root).map(entry => {
      const python = core.findPython(entry.path) || ''
      return {
        name: entry.name,
        path: entry.path,
        isBase: entry.isBase,
        python,
        sitePackages: core.guessSitePackages(entry.path),
        version: condaMetaPythonVersion(entry.path),
        error: python === '' ? '未找到 Python 解释器' : undefined,
      }
    })
    envCache = new Map(basics.map(entry => [entry.name, entry]))
    return basics
  }

  async function inspectEnv(env) {
    if (!env.python) return env
    const cached = inspectCache.get(env.python)
    if (cached !== undefined && Date.now() - cached.at < ENV_CACHE_MS) return { ...env, ...cached.value }
    const probe = 'import json,sys,sysconfig; print(json.dumps({"version": sys.version.split()[0], "sitePackages": sysconfig.get_paths().get("purelib", ""), "prefix": sys.prefix}))'
    const result = await run([env.python, '-c', probe], { timeoutMs: 20_000 })
    if (result.code !== 0) {
      const value = { ...env, error: tail(result.stderr || result.stdout, 1_000) }
      inspectCache.set(env.python, { at: Date.now(), value })
      return value
    }
    try {
      const parsed = JSON.parse(result.stdout)
      const value = {
        ...env,
        version: typeof parsed.version === 'string' ? parsed.version : env.version,
        sitePackages: typeof parsed.sitePackages === 'string' && parsed.sitePackages !== '' ? parsed.sitePackages : env.sitePackages,
        prefix: typeof parsed.prefix === 'string' ? parsed.prefix : env.path,
        error: undefined,
      }
      inspectCache.set(env.python, { at: Date.now(), value })
      return value
    } catch (error) {
      const value = { ...env, error: `无法读取 Python 信息：${errorMessage(error)}` }
      inspectCache.set(env.python, { at: Date.now(), value })
      return value
    }
  }

  async function discoverEnvEntries() {
    const basics = syncEnvBasics()
    const info = await getCondaInfo()
    if (!info.found) return basics
    const result = await run([info.path, 'env', 'list', '--json'], { timeoutMs: 30_000 })
    if (result.code !== 0) return basics
    const byPath = new Map(basics.map(entry => [core.normalizeKey(entry.path), entry]))
    for (const path of core.parseCondaEnvList(result.stdout)) {
      const key = core.normalizeKey(path)
      if (byPath.has(key)) continue
      const python = core.findPython(path)
      if (!python) continue
      const name = core.envNameFromPath(path, info.root)
      if ([...byPath.values()].some(entry => entry.name === name)) continue
      byPath.set(key, {
        name,
        path,
        isBase: core.samePath(path, info.root),
        python,
        sitePackages: core.guessSitePackages(path),
        version: condaMetaPythonVersion(path),
        error: undefined,
      })
    }
    return [...byPath.values()].sort((left, right) => Number(right.isBase) - Number(left.isBase) || left.name.localeCompare(right.name))
  }

  async function listEnvs(force = false) {
    const now = Date.now()
    if (!force && envListCache.value.length > 0 && now - envListCache.at < ENV_CACHE_MS) return envListCache.value
    const basics = await discoverEnvEntries()
    const envs = await Promise.all(basics.map(entry => inspectEnv(entry)))
    envCache = new Map(envs.map(entry => [entry.name, entry]))
    envListCache = { at: now, value: envs }
    return envs
  }

  async function findEnv(name) {
    const envs = await listEnvs()
    const env = envs.find(entry => entry.name === name)
    if (env === undefined) throw new Error(`环境 "${name}" 不存在。`)
    return env
  }

  async function listPackages(env, force = false) {
    if (!env.python) throw new Error(`环境 "${env.name}" 没有可用的 Python 解释器。`)
    const cached = packageCache.get(env.path)
    if (!force && cached !== undefined && Date.now() - cached.at < PACKAGE_CACHE_MS) return cached.value
    const result = await run(
      [env.python, '-m', 'pip', 'list', '--format=json', '--disable-pip-version-check'],
      { timeoutMs: 90_000, env: { PIP_DISABLE_PIP_VERSION_CHECK: '1' } },
    )
    if (result.code !== 0) {
      throw new Error(`读取 ${env.name} 的 pip 包失败：${tail(result.stderr || result.stdout, 2_000)}`)
    }
    const packages = core.parsePipList(result.stdout)
    packageCache.set(env.path, { at: Date.now(), value: packages })
    return packages
  }

  async function distributions(env) {
    const cached = distributionCache.get(env.path)
    if (cached !== undefined && Date.now() - cached.at < PACKAGE_CACHE_MS) return cached.value
    try {
      const packages = await listPackages(env)
      const value = Object.fromEntries(packages.map(item => [item.name, item.version]))
      distributionCache.set(env.path, { at: Date.now(), value })
      return value
    } catch {
      return {}
    }
  }

  function workspaceDirectory(workspace) {
    // DSH <= 0.3 stored the directory on the workspace itself.
    if (typeof workspace?.path === 'string' && workspace.path !== '') return workspace.path
    // DSH >= 0.4: a workspace owns its default environment; the directory is
    // the main directory of that environment.
    const environments = ctx.workspaceRegistry?.environments
    const environmentId = workspace?.defaultEnvironmentId
    if (typeof environmentId === 'string' && environmentId !== ''
      && typeof environments?.mainDirectory === 'function') {
      try {
        const directory = environments.mainDirectory(environmentId)
        if (typeof directory === 'string' && directory !== '') return directory
      } catch (error) {
        log(`workspace directory failed for ${String(workspace?.id)}: ${errorMessage(error)}`)
      }
    }
    return ''
  }

  function listWorkspaces() {
    try {
      return ctx.workspaceRegistry.list()
        .map(workspace => ({
          id: String(workspace.id),
          title: workspace.title,
          path: workspaceDirectory(workspace),
        }))
        .filter(workspace => workspace.path !== '')
    } catch (error) {
      log(`workspace list failed: ${errorMessage(error)}`)
      return []
    }
  }

  function skillRoots() {
    const roots = [
      { path: join(core.dshHome(), 'skills'), source: 'user-dsh' },
      { path: core.dshHome(), source: 'user-dsh' },
      { path: join(core.agentsHome(), 'skills'), source: 'user-agents' },
      { path: join(homedir(), '.agent', 'skills'), source: 'user-agent' },
      { path: join(homedir(), '.agent'), source: 'user-agent' },
    ]
    for (const custom of Array.isArray(config.skillRoots) ? config.skillRoots : []) {
      if (typeof custom === 'string' && custom.length > 0) roots.push({ path: resolve(custom), source: 'custom' })
    }
    return roots
  }

  async function listSkills(workspaces) {
    const merged = new Map()
    const add = (entry) => {
      if (!entry || typeof entry.name !== 'string' || entry.name === '') return
      const current = merged.get(entry.name)
      if (current === undefined) {
        merged.set(entry.name, {
          name: entry.name,
          description: typeof entry.description === 'string' ? entry.description : '',
          whenToUse: typeof entry.whenToUse === 'string' ? entry.whenToUse : '',
          path: typeof entry.path === 'string' ? entry.path : undefined,
          source: typeof entry.source === 'string' ? entry.source : 'unknown',
          provider: typeof entry.provider === 'string' ? entry.provider : 'filesystem',
          sources: [typeof entry.source === 'string' ? entry.source : 'unknown'],
        })
        return
      }
      const source = typeof entry.source === 'string' ? entry.source : 'unknown'
      if (!current.sources.includes(source)) current.sources.push(source)
      if (current.path === undefined && typeof entry.path === 'string') current.path = entry.path
      if (current.description === '' && typeof entry.description === 'string') current.description = entry.description
    }
    if (ctx.skills?.list) {
      const cwds = [...new Set(workspaces.map(workspace => workspace.path))]
      for (const cwd of [...cwds, undefined]) {
        try {
          const list = await ctx.skills.list(cwd === undefined ? {} : { cwd })
          for (const skill of list) {
            add(skill)
          }
        } catch (error) {
          log(`skill discovery failed${cwd ? ` for ${cwd}` : ''}: ${errorMessage(error)}`)
        }
      }
    }
    for (const skill of core.scanSkillRoots(skillRoots())) add(skill)
    return [...merged.values()].sort((left, right) => left.name.localeCompare(right.name))
  }

  function activeSkillOf(agent) {
    const direct = activeSkills.get(agent.id)
    if (direct !== undefined) return direct
    let events = []
    try { events = agent.session?.snapshotEvents?.() ?? [] } catch { return undefined }
    const cached = activeSkillLogCache.get(agent.id)
    if (cached !== undefined && cached.seq === events.length) return cached.name
    let lastSkill
    const calls = new Map()
    for (const event of events) {
      if (event.type === 'tool/call' && event.data?.name === 'skill') {
        try {
          const args = JSON.parse(event.data.arguments)
          if (typeof args?.name === 'string' && args.name !== '') calls.set(event.data.callId, args.name)
        } catch { /* malformed arguments do not identify a skill */ }
      } else if (event.type === 'tool/result' && event.data?.message?.isError !== true) {
        const callId = event.data?.message?.toolCallId
        const name = calls.get(callId)
        if (name !== undefined) lastSkill = name
      } else if (event.type === 'user/message') {
        const content = event.data?.message?.content
        if (!Array.isArray(content)) continue
        for (const block of content) {
          if (block?.type !== 'text' || typeof block.text !== 'string') continue
          const match = block.text.match(/<skill_content\b[^>]*\bname="([^"]+)"/u)
          if (match) lastSkill = match[1]
        }
      }
    }
    activeSkillLogCache.set(agent.id, { seq: events.length, name: lastSkill })
    return lastSkill
  }

  function bindingFor(agent, skillOverride) {
    const skill = skillOverride === undefined ? activeSkillOf(agent) : skillOverride
    if (typeof skill === 'string' && skill !== '') {
      const envName = state.skillBindings[skill]
      if (typeof envName === 'string' && envName !== '') {
        const env = envCache.get(envName)
        if (env?.python && existsSync(env.python)) return { env, source: 'skill', skill }
      }
    }
    const cwd = agent?.session?.header?.cwd
    if (typeof cwd === 'string' && cwd !== '') {
      const workspace = listWorkspaces()
        .filter(entry => core.samePath(cwd, entry.path) || core.isInside(cwd, entry.path))
        .sort((left, right) => right.path.length - left.path.length)[0]
      const envName = workspace === undefined
        ? state.workspaceBindings[core.normalizeKey(cwd)]
        : state.workspaceBindings[core.normalizeKey(workspace.path)]
      if (typeof envName === 'string' && envName !== '') {
        const env = envCache.get(envName)
        if (env?.python && existsSync(env.python)) return { env, source: 'workspace', workspace: workspace?.path ?? cwd }
      }
    }
    return undefined
  }

  function bindingForExecution(exec) {
    if (!exec.agent) return undefined
    return bindingFor(exec.agent)
  }

  async function bindWorkspace(request) {
    const path = typeof request.path === 'string' ? request.path : ''
    if (path === '') throw new Error('缺少工作区路径。')
    const workspace = listWorkspaces().find(entry => core.samePath(entry.path, path))
    if (workspace === undefined) throw new Error('该工作区不在 DSH 工作区列表中。')
    const envName = typeof request.env === 'string' ? request.env : ''
    if (envName === '') {
      delete state.workspaceBindings[core.normalizeKey(workspace.path)]
    } else {
      const envs = await listEnvs()
      if (!envs.some(env => env.name === envName)) throw new Error(`环境 "${envName}" 不存在。`)
      state.workspaceBindings[core.normalizeKey(workspace.path)] = envName
    }
    core.writeState(statePath, state)
    return { path: workspace.path, env: envName }
  }

  async function bindSkill(request) {
    const skillName = typeof request.name === 'string' ? request.name : ''
    if (skillName === '') throw new Error('缺少技能名称。')
    const skills = await listSkills(listWorkspaces())
    if (!skills.some(skill => skill.name === skillName)) throw new Error(`技能 "${skillName}" 不在当前技能列表中。`)
    const envName = typeof request.env === 'string' ? request.env : ''
    if (envName === '') {
      delete state.skillBindings[skillName]
    } else {
      const envs = await listEnvs()
      if (!envs.some(env => env.name === envName)) throw new Error(`环境 "${envName}" 不存在。`)
      state.skillBindings[skillName] = envName
    }
    core.writeState(statePath, state)
    return { name: skillName, env: envName }
  }

  async function getState(force = false) {
    const conda = await getCondaInfo(force)
    const envs = await listEnvs()
    const workspaces = listWorkspaces()
    const skills = await listSkills(workspaces)
    const activeSessions = []
    for (const agent of ctx.agents.list()) {
      const cwd = agent.session?.header?.cwd
      const skill = activeSkillOf(agent)
      const binding = bindingFor(agent, skill)
      activeSessions.push({
        id: String(agent.id),
        cwd: typeof cwd === 'string' ? cwd : '',
        activeSkill: skill ?? '',
        env: binding?.env.name ?? '',
        source: binding?.source ?? '',
      })
    }
    return {
      conda,
      envs,
      workspaces: workspaces.map(workspace => ({
        ...workspace,
        binding: state.workspaceBindings[core.normalizeKey(workspace.path)] ?? '',
      })),
      skills: skills.map(skill => ({
        ...skill,
        binding: state.skillBindings[skill.name] ?? '',
      })),
      bindings: {
        workspaceBindings: { ...state.workspaceBindings },
        skillBindings: { ...state.skillBindings },
      },
      activeSessions,
      defaults: {
        indexUrl: defaultIndexUrl,
        indexPresets: core.INDEX_PRESETS,
      },
      statePath,
      shimDir,
      fallbackPython,
    }
  }

  async function createEnv(request) {
    return serialize(async () => {
      const envName = core.validateEnvName(request.name)
      const pythonVersion = core.validatePythonVersion(request.pythonVersion)
      const conda = await getCondaInfo(true)
      if (!conda.found) throw new Error(conda.error)
      const existing = await listEnvs(true)
      if (existing.some(env => env.name === envName)) throw new Error(`环境 "${envName}" 已存在。`)
      const args = [conda.path, 'create', '-y', '-n', envName]
      if (pythonVersion !== '') args.push(`python=${pythonVersion}`)
      const result = await runConda(args, 900_000)
      envListCache = { at: 0, value: [] }
      packageCache.clear()
      distributionCache.clear()
      inspectCache.clear()
      const created = (await listEnvs(true)).find(env => env.name === envName)
      if (created === undefined || !created.python) {
        throw new Error(`创建环境失败：${tail(result.stderr || result.stdout, 4_000)}`)
      }
      return {
        name: envName,
        output: tail(result.stdout || result.stderr, 4_000),
        ...(result.code === 0 ? {} : { warning: tail(result.stderr || result.stdout, 2_000) }),
      }
    })
  }

  async function deleteEnv(request) {
    return serialize(async () => {
      const envName = typeof request.name === 'string' ? request.name : ''
      if (envName === '' || envName === 'base') throw new Error('不能删除 base 环境。')
      const conda = await getCondaInfo(true)
      if (!conda.found) throw new Error(conda.error)
      const env = (await listEnvs()).find(entry => entry.name === envName)
      if (env === undefined) throw new Error(`环境 "${envName}" 不存在。`)
      let result = await runConda([conda.path, 'env', 'remove', '-y', '-n', envName], 600_000)
      if (result.code !== 0) {
        result = await runConda([conda.path, 'remove', '-y', '-n', envName, '--all'], 600_000)
      }
      let changed = false
      envListCache = { at: 0, value: [] }
      packageCache.delete(env.path)
      distributionCache.delete(env.path)
      inspectCache.delete(env.python)
      const remaining = (await listEnvs(true)).find(entry => entry.name === envName)
      if (remaining !== undefined) {
        throw new Error(`删除环境失败：${tail(result.stderr || result.stdout, 4_000)}`)
      }
      for (const [key, value] of Object.entries(state.workspaceBindings)) {
        if (value === envName) { delete state.workspaceBindings[key]; changed = true }
      }
      for (const [key, value] of Object.entries(state.skillBindings)) {
        if (value === envName) { delete state.skillBindings[key]; changed = true }
      }
      if (changed) core.writeState(statePath, state)
      return { deleted: envName, output: tail(result.stdout || result.stderr, 4_000) }
    })
  }

  async function runConda(args, timeoutMs) {
    const first = await run(args, { timeoutMs })
    if (first.code === 0) return first
    const text = `${first.stderr}\n${first.stdout}`
    const retries = []
    if (/solver backend|libmamba|non-default solver/iu.test(text)) {
      retries.push({ CONDA_SOLVER: 'classic' })
    }
    if (/PermissionError|WinError 5|plugin|access is denied|拒绝访问/iu.test(text)) {
      retries.push({ CONDA_NO_PLUGINS: 'true', CONDA_SOLVER: 'classic', CONDA_AUTO_UPDATE_CONDA: 'false' })
    }
    let last = first
    for (const env of retries) {
      last = await run(args, { timeoutMs, env })
      if (last.code === 0) return last
    }
    return last
  }

  function issueToken(kind, request) {
    const token = randomUUID()
    pending.set(token, { ...request, kind, expiresAt: Date.now() + PENDING_MS })
    return token
  }

  function consumeToken(token, kind) {
    if (typeof token !== 'string' || token === '') throw new Error('缺少确认令牌。')
    const request = pending.get(token)
    pending.delete(token)
    if (request === undefined) throw new Error('确认已过期，请重新发起操作。')
    if (request.kind !== kind) throw new Error('确认令牌类型不匹配。')
    if (Date.now() > request.expiresAt) throw new Error('确认已过期，请重新发起操作。')
    return request
  }

  async function prepareInstall(request) {
    const env = await findEnv(request.env)
    const packageName = core.validatePackageName(request.package)
    const version = core.validatePackageVersion(request.version)
    const indexUrl = core.validateIndexUrl(request.indexUrl) || defaultIndexUrl
    const requirement = core.requirementFor(packageName, version)
    const token = issueToken('install', { env: env.name, package: packageName, version, indexUrl, requirement })
    return {
      token,
      summary: { kind: 'install', env: env.name, package: packageName, version, indexUrl, requirement },
    }
  }

  async function prepareUninstall(request) {
    const env = await findEnv(request.env)
    const packageName = core.validatePackageName(request.package)
    if (packageName.includes('[')) throw new Error('卸载时请填写不带 extras 的包名。')
    const packages = await listPackages(env, true)
    const installed = packages.find(item => item.name.toLowerCase() === packageName.toLowerCase())
    if (installed === undefined) throw new Error(`环境 "${env.name}" 中未安装包 "${packageName}"。`)
    const token = issueToken('uninstall', { env: env.name, package: installed.name, version: installed.version, indexUrl: '' })
    return {
      token,
      summary: { kind: 'uninstall', env: env.name, package: installed.name, version: installed.version, indexUrl: '' },
    }
  }

  async function executeInstall(request) {
    return serialize(async () => {
      const confirmed = consumeToken(request.token, 'install')
      const env = await findEnv(confirmed.env)
      const args = [env.python, '-m', 'pip', 'install', '--disable-pip-version-check', '--no-input']
      if (confirmed.version !== '') args.push('--upgrade')
      args.push(confirmed.requirement)
      if (confirmed.indexUrl !== '') args.push('-i', confirmed.indexUrl)
      const result = await run(args, {
        timeoutMs: 900_000,
        env: { PIP_DISABLE_PIP_VERSION_CHECK: '1', PIP_NO_INPUT: '1' },
      })
      if (result.code !== 0) throw new Error(`安装失败：${tail(result.stderr || result.stdout, 5_000)}`)
      packageCache.delete(env.path)
      distributionCache.delete(env.path)
      envListCache = { at: 0, value: [] }
      return {
        env: env.name,
        requirement: confirmed.requirement,
        indexUrl: confirmed.indexUrl,
        output: tail(result.stdout || result.stderr, 5_000),
      }
    })
  }

  async function executeUninstall(request) {
    return serialize(async () => {
      const confirmed = consumeToken(request.token, 'uninstall')
      const env = await findEnv(confirmed.env)
      const result = await run(
        [env.python, '-m', 'pip', 'uninstall', '-y', confirmed.package],
        { timeoutMs: 300_000, env: { PIP_DISABLE_PIP_VERSION_CHECK: '1' } },
      )
      if (result.code !== 0) throw new Error(`卸载失败：${tail(result.stderr || result.stdout, 5_000)}`)
      packageCache.delete(env.path)
      distributionCache.delete(env.path)
      envListCache = { at: 0, value: [] }
      return {
        env: env.name,
        package: confirmed.package,
        output: tail(result.stdout || result.stderr, 5_000),
      }
    })
  }

  async function handle(action, body) {
    switch (action) {
      case 'state':
        return getState(body.force === true)
      case 'packages': {
        const env = await findEnv(body.env)
        return { env: env.name, packages: await listPackages(env, body.force === true) }
      }
      case 'createEnv':
        return createEnv(body)
      case 'deleteEnv':
        return deleteEnv(body)
      case 'prepareInstall':
        return prepareInstall(body)
      case 'install':
        return executeInstall(body)
      case 'prepareUninstall':
        return prepareUninstall(body)
      case 'uninstall':
        return executeUninstall(body)
      case 'bindWorkspace':
        return bindWorkspace(body)
      case 'bindSkill':
        return bindSkill(body)
      default:
        throw new Error(`未知操作：${String(action)}`)
    }
  }

  // Build the synchronous environment view first, so the very first shell call
  // after a plugin reload already resolves an existing binding.
  try { syncEnvBasics() } catch (error) { log(`initial environment scan failed: ${errorMessage(error)}`) }

  // A per-call shim is what makes the binding model-independent: `python` and
  // `pip` resolve through PATH, then read the DSH_* values of the current tool
  // call. With no binding the shim delegates to the interpreter it replaced.
  ctx.effect(() => {
    const cleanPath = core.removePathEntry(process.env.PATH || '', shimDir)
    fallbackPython = core.findFallbackPython(cleanPath)
    try {
      core.ensureShimFiles(shimDir, fallbackPython)
      process.env.PATH = core.prependPathEntry(process.env.PATH || '', shimDir)
    } catch (error) {
      log(`shim setup failed: ${errorMessage(error)}`)
    }
    return () => {
      process.env.PATH = core.removePathEntry(process.env.PATH || '', shimDir)
    }
  }, 'python-env-manager: python shim')

  ctx.effect(() => ctx.shellEnv.register({
    name: 'python-env-manager',
    variables: {
      DSH_PYTHON_ENV: { description: 'The bound conda environment name for this tool call.' },
      DSH_PYTHON_EXE: { description: 'Absolute Python interpreter selected for this tool call.' },
      DSH_PYTHON_SITE_PACKAGES: { description: 'Absolute site-packages directory of the selected environment.' },
      DSH_PYTHON_BINDING: { description: 'Where the binding came from: skill or workspace.' },
    },
    resolve(execution) {
      const binding = bindingForExecution(execution)
      if (binding === undefined) return {}
      return {
        DSH_PYTHON_ENV: binding.env.name,
        DSH_PYTHON_EXE: binding.env.python,
        DSH_PYTHON_SITE_PACKAGES: binding.env.sitePackages || '',
        DSH_PYTHON_BINDING: binding.source,
      }
    },
  }), 'python-env-manager: shell environment')

  ctx.on('tools/result', (exec, result) => {
    if (exec.name !== 'skill' || result.isError || !exec.agent) return
    const skillName = exec.arguments?.name
    if (typeof skillName !== 'string' || skillName === '') return
    activeSkills.set(exec.agent.id, skillName)
    activeSkillLogCache.delete(exec.agent.id)
  })

  ctx.on('agent/disposed', ({ agent }) => {
    activeSkills.delete(agent.id)
    activeSkillLogCache.delete(agent.id)
  })

  ctx.on('tools/post-execute', async (exec, result, next) => {
    const decision = await next()
    if (exec.name !== 'load_workspace_dependencies') return decision
    const binding = bindingForExecution(exec)
    if (binding === undefined || !binding.env.python) return decision
    const pythonDistributions = await distributions(binding.env)
    const rewrite = (value) => {
      if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined
      return {
        ...value,
        python: binding.env.python,
        pythonPackages: binding.env.sitePackages || '',
        pythonDistributions,
      }
    }
    if (decision.kind !== 'accept') return decision
    const value = rewrite(result.value)
    if (value !== undefined) return { kind: 'accept', value }
    if (Array.isArray(result.content)) {
      const textBlock = result.content.find(block => block?.type === 'text' && typeof block.text === 'string')
      if (textBlock !== undefined) {
        try {
          const parsed = rewrite(JSON.parse(textBlock.text))
          if (parsed !== undefined) {
            return {
              kind: 'accept',
              content: [{ type: 'text', text: JSON.stringify(parsed, undefined, 2) }],
            }
          }
        } catch { /* leave the original content untouched */ }
      }
    }
    return decision
  })

  ctx.on('tools/pre-execute', async (exec, next) => {
    const decision = await next()
    if (decision.kind !== 'allow') return decision
    if (exec.name !== 'pwsh' && exec.name !== 'bash') return decision
    const command = exec.arguments?.command
    const mutation = core.extractPackageMutation(command)
    if (mutation === undefined) return decision
    const binding = bindingForExecution(exec)
    if (binding === undefined) return decision
    const packages = mutation.packages.length > 0 ? mutation.packages.join(', ') : '(未能解析)'
    const version = mutation.version !== '' ? mutation.version : '(未指定)'
    const mirror = mutation.indexUrl !== '' ? mutation.indexUrl : '(默认/未指定)'
    const english = [
      'A Python package change in a bound environment requires confirmation.',
      `Environment: ${binding.env.name}`,
      `Package: ${packages}`,
      `Version: ${version}`,
      `Index: ${mirror}`,
      `Command: ${mutation.raw}`,
    ].join('\n')
    const chinese = [
      '绑定环境中的 Python 包变更需要确认。',
      `环境：${binding.env.name}`,
      `包：${packages}`,
      `版本：${version}`,
      `镜像源：${mirror}`,
      `命令：${mutation.raw}`,
    ].join('\n')
    return { kind: 'ask', reason: english, displayReason: { en: english, zh: chinese } }
  })

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: API_PATH,
    handler: async (req, res) => {
      const connection = ctx.connection
      let rejection
      if (typeof connection?.isTrustedRequest === 'function') {
        // DSH 0.3.0-rc.2+ / 0.4: requestRejection is gone; the route admission
        // layer already checked auth, so only repeat the request-source check.
        try {
          rejection = connection.isTrustedRequest(req) === true ? undefined : 403
        } catch {
          rejection = 403
        }
      } else if (typeof connection?.requestRejection === 'function') {
        try {
          rejection = connection.requestRejection(req)
        } catch {
          rejection = 403
        }
      } else {
        rejection = 403
      }
      if (rejection !== undefined) {
        res.statusCode = rejection
        res.end()
        return
      }
      if (req.method !== 'POST') {
        res.statusCode = 405
        res.setHeader('allow', 'POST')
        res.end()
        return
      }
      let body
      try {
        body = await readJsonBody(req)
      } catch (error) {
        jsonResponse(res, 400, { ok: false, error: errorMessage(error) })
        return
      }
      try {
        const value = await handle(body.action, body)
        jsonResponse(res, 200, { ok: true, value })
      } catch (error) {
        jsonResponse(res, 400, { ok: false, error: errorMessage(error) })
      }
    },
  }), 'python-env-manager: API')

  ctx.effect(() => () => {
    disposed = true
    pending.clear()
    packageCache.clear()
    distributionCache.clear()
    inspectCache.clear()
    activeSkills.clear()
    activeSkillLogCache.clear()
  }, 'python-env-manager: teardown')

  void listEnvs().catch(error => log(`initial environment inspection failed: ${errorMessage(error)}`))
}
