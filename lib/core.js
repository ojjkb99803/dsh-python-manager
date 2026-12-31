/**
 * Pure-ish helpers for the Python environment manager bundle.
 *
 * The module deliberately imports only Node builtins: a locally installed DSH
 * bundle cannot resolve Harness packages from the installation's node_modules.
 */
import {
  chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync,
} from 'node:fs'
import { basename, delimiter, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { homedir } from 'node:os'

export const DEFAULT_INDEX_URL = 'https://pypi.org/simple'
export const INDEX_PRESETS = [
  { id: 'pypi', label: 'PyPI 官方', url: 'https://pypi.org/simple' },
  { id: 'tsinghua', label: '清华大学', url: 'https://pypi.tuna.tsinghua.edu.cn/simple' },
  { id: 'aliyun', label: '阿里云', url: 'https://mirrors.aliyun.com/pypi/simple/' },
  { id: 'ustc', label: '中国科学技术大学', url: 'https://pypi.mirrors.ustc.edu.cn/simple/' },
  { id: 'tencent', label: '腾讯云', url: 'https://mirrors.cloud.tencent.com/pypi/simple' },
  { id: 'huawei', label: '华为云', url: 'https://repo.huaweicloud.com/repository/pypi/simple' },
  { id: 'douban', label: '豆瓣', url: 'https://pypi.douban.com/simple' },
]

const ENV_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/u
const PYTHON_VERSION = /^\d+\.\d+(?:\.\d+)?$/u
const PACKAGE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*(?:\[[A-Za-z0-9._,-]+\])?$/u
const PACKAGE_VERSION = /^[A-Za-z0-9][A-Za-z0-9.*+!_-]{0,63}$/u
const INDEX_URL = /^https?:\/\/[^\s"'<>]{1,500}$/u

export function dshHome() {
  return process.env.DSH_HOME || join(homedir(), '.dsh')
}

export function agentsHome() {
  return process.env.DSH_AGENTS_HOME || join(homedir(), '.agents')
}

export function defaultStatePath() {
  return join(dshHome(), 'python-env-manager', 'state.json')
}

export function defaultShimDir() {
  return join(dirname(defaultStatePath()), 'shim')
}

export function emptyState() {
  return { version: 1, workspaceBindings: {}, skillBindings: {} }
}

function plainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function readState(path) {
  try {
    const parsed = JSON.parse(readFileSync(path, 'utf8'))
    if (!plainObject(parsed)) return emptyState()
    return {
      version: 1,
      workspaceBindings: plainObject(parsed.workspaceBindings) ? { ...parsed.workspaceBindings } : {},
      skillBindings: plainObject(parsed.skillBindings) ? { ...parsed.skillBindings } : {},
    }
  } catch {
    return emptyState()
  }
}

export function writeState(path, state) {
  mkdirSync(dirname(path), { recursive: true })
  const temporary = `${path}.${process.pid}.tmp`
  writeFileSync(temporary, `${JSON.stringify(state, null, 2)}\n`, 'utf8')
  try {
    renameSync(temporary, path)
  } catch {
    // Windows cannot always replace an existing file with rename; the copy
    // fallback keeps the destination complete even though it is not atomic.
    writeFileSync(path, `${JSON.stringify(state, null, 2)}\n`, 'utf8')
    try { rmSync(temporary, { force: true }) } catch { /* best effort */ }
  }
}

export function validateEnvName(name) {
  if (typeof name !== 'string' || !ENV_NAME.test(name)) {
    throw new Error('环境名只能包含字母、数字、点、下划线和连字符，且必须以字母或数字开头。')
  }
  if (name === 'base' || name === 'root') throw new Error('base 环境不能作为新建或删除的目标。')
  return name
}

export function validatePythonVersion(version) {
  if (version === undefined || version === null || version === '') return ''
  if (typeof version !== 'string' || !PYTHON_VERSION.test(version)) {
    throw new Error('Python 版本格式应类似 3.11 或 3.11.9。')
  }
  return version
}

export function validatePackageName(name) {
  if (typeof name !== 'string' || !PACKAGE_NAME.test(name)) {
    throw new Error('包名不合法。只允许字母、数字、点、下划线、连字符和可选的 extras。')
  }
  return name
}

export function validatePackageVersion(version) {
  if (version === undefined || version === null || version === '') return ''
  if (typeof version !== 'string' || !PACKAGE_VERSION.test(version)) {
    throw new Error('版本号不合法。')
  }
  return version
}

export function validateIndexUrl(url) {
  if (url === undefined || url === null || url === '') return ''
  if (typeof url !== 'string' || !INDEX_URL.test(url)) {
    throw new Error('镜像源必须是 http(s) URL。')
  }
  return url
}

export function requirementFor(name, version) {
  const packageName = validatePackageName(name)
  const packageVersion = validatePackageVersion(version)
  return packageVersion === '' ? packageName : `${packageName}==${packageVersion}`
}

export function normalizeKey(path) {
  if (typeof path !== 'string' || path === '') return ''
  const normalized = resolve(path)
  return process.platform === 'win32' ? normalized.toLowerCase() : normalized
}

export function samePath(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string') return false
  if (left === '' || right === '') return false
  return normalizeKey(left) === normalizeKey(right)
}

/** Whether `child` is a strict descendant of `parent` (both directories). */
export function isInside(child, parent) {
  if (typeof child !== 'string' || typeof parent !== 'string') return false
  if (child === '' || parent === '') return false
  const relation = relative(resolve(parent), resolve(child))
  return relation !== '' && relation !== '..' && !relation.startsWith(`..${sep}`) && !isAbsolute(relation)
}

export function findPython(envPath) {
  const candidates = process.platform === 'win32'
    ? [join(envPath, 'python.exe'), join(envPath, 'Scripts', 'python.exe')]
    : [join(envPath, 'bin', 'python3'), join(envPath, 'bin', 'python')]
  return candidates.find(candidate => existsSync(candidate))
}

export function guessSitePackages(envPath) {
  if (process.platform === 'win32') return join(envPath, 'Lib', 'site-packages')
  const lib = join(envPath, 'lib')
  try {
    for (const entry of readdirSync(lib, { withFileTypes: true })) {
      if (entry.isDirectory() && /^python\d+\.\d+$/u.test(entry.name)) {
        return join(lib, entry.name, 'site-packages')
      }
    }
  } catch { /* absent lib directory */ }
  return join(lib, 'site-packages')
}

export function envNameFromPath(path, root) {
  if (root !== undefined && samePath(path, root)) return 'base'
  return basename(path)
}

export function condaRootFromPath(condaPath) {
  const lower = condaPath.toLowerCase()
  if (lower.endsWith('\\scripts\\conda.exe') || lower.endsWith('/scripts/conda.exe')) {
    return dirname(dirname(condaPath))
  }
  if (lower.endsWith('\\condabin\\conda.bat') || lower.endsWith('/condabin/conda.bat')) {
    return dirname(dirname(condaPath))
  }
  if (lower.endsWith('\\condabin\\conda.ps1') || lower.endsWith('/condabin/conda.ps1')) {
    return dirname(dirname(condaPath))
  }
  if (lower.endsWith('/bin/conda') || lower.endsWith('\\scripts\\conda.exe')) {
    return dirname(dirname(condaPath))
  }
  return dirname(condaPath)
}

export function candidateCondaPaths(configured) {
  const candidates = []
  const push = (value) => {
    if (typeof value === 'string' && value.length > 0 && !candidates.includes(value)) candidates.push(value)
  }
  push(configured)
  push(process.env.DSH_CONDA_EXE)
  push(process.env.CONDA_EXE)
  if (process.env.CONDA_PREFIX) {
    push(join(process.env.CONDA_PREFIX, 'Scripts', 'conda.exe'))
    push(join(process.env.CONDA_PREFIX, 'condabin', 'conda.bat'))
    push(join(process.env.CONDA_PREFIX, 'bin', 'conda'))
  }
  for (const directory of String(process.env.PATH || '').split(delimiter)) {
    if (directory.length === 0) continue
    push(join(directory, 'conda.exe'))
    push(join(directory, 'conda.bat'))
    push(join(directory, 'conda'))
    push(join(directory, 'Scripts', 'conda.exe'))
    push(join(directory, 'condabin', 'conda.bat'))
    push(join(directory, 'bin', 'conda'))
  }
  const home = homedir()
  const roots = [
    join(home, 'miniconda3'),
    join(home, 'anaconda3'),
    join(home, 'miniforge3'),
    join(home, 'mambaforge'),
    'C:\\ProgramData\\miniconda3',
    'C:\\ProgramData\\anaconda3',
    'C:\\miniconda3',
    'C:\\anaconda3',
    'D:\\miniconda3',
    'D:\\anaconda3',
    'D:\\program\\miniconda3',
    'D:\\program\\anaconda3',
  ]
  for (const root of roots) {
    push(join(root, 'Scripts', 'conda.exe'))
    push(join(root, 'condabin', 'conda.bat'))
    push(join(root, 'bin', 'conda'))
  }
  return candidates
}

export function detectCondaPath(configured) {
  const candidates = candidateCondaPaths(configured)
  const existing = candidates.filter(candidate => existsSync(candidate))
  const exe = existing.find(candidate => candidate.toLowerCase().endsWith('.exe'))
  return exe || existing[0]
}

export function scanEnvPaths(root) {
  const found = []
  if (root && existsSync(root) && findPython(root)) found.push({ name: 'base', path: root, isBase: true })
  if (!root) return found
  const envs = join(root, 'envs')
  let entries = []
  try { entries = readdirSync(envs, { withFileTypes: true }) } catch { return found }
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const path = join(envs, entry.name)
    if (!findPython(path)) continue
    found.push({ name: entry.name, path, isBase: false })
  }
  return found.sort((left, right) => Number(right.isBase) - Number(left.isBase) || left.name.localeCompare(right.name))
}

export function parseCondaEnvList(stdout) {
  try {
    const parsed = JSON.parse(stdout)
    if (!Array.isArray(parsed.envs)) return []
    return parsed.envs.filter(path => typeof path === 'string')
  } catch {
    return []
  }
}

export function parsePipList(stdout) {
  try {
    const parsed = JSON.parse(stdout)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(item => plainObject(item) && typeof item.name === 'string' && typeof item.version === 'string')
      .map(item => ({ name: item.name, version: item.version }))
      .sort((left, right) => left.name.localeCompare(right.name))
  } catch {
    return []
  }
}

function unquote(value) {
  const trimmed = value.trim()
  if (trimmed.length >= 2) {
    const first = trimmed[0]
    const last = trimmed[trimmed.length - 1]
    if ((first === '"' && last === '"') || (first === "'" && last === "'")) return trimmed.slice(1, -1)
  }
  return trimmed
}

export function parseSkillFrontmatter(text) {
  const fields = {}
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/u)
  if (match) {
    for (const line of match[1].split(/\r?\n/u)) {
      const field = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/u)
      if (!field) continue
      fields[field[1]] = unquote(field[2])
    }
  }
  let description = fields.description || ''
  if (description === '') {
    for (const line of text.split(/\r?\n/u)) {
      const trimmed = line.trim()
      if (trimmed === '' || trimmed.startsWith('#') || trimmed.startsWith('---') || trimmed.startsWith('```')) continue
      description = trimmed
      break
    }
  }
  return {
    name: fields.name || '',
    description: description.slice(0, 400),
    whenToUse: fields['when-to-use'] || fields.whenToUse || '',
  }
}

function skillFileFor(directory) {
  const candidate = join(directory, 'SKILL.md')
  return existsSync(candidate) ? candidate : undefined
}

/**
 * Scan explicit skill roots without using a Harness service. Directory bundles
 * and flat Markdown skills are both accepted, mirroring dsh-skill-filesystem.
 */
export function scanSkillRoots(roots) {
  const skills = new Map()
  const add = (entry) => {
    const current = skills.get(entry.name)
    if (current === undefined) {
      skills.set(entry.name, { ...entry, sources: [entry.source] })
      return
    }
    if (!current.sources.includes(entry.source)) current.sources.push(entry.source)
    if (current.path === undefined && entry.path !== undefined) current.path = entry.path
    if (current.description === '' && entry.description !== '') current.description = entry.description
  }
  for (const root of roots) {
    if (!root.path || !existsSync(root.path)) continue
    let entries = []
    try { entries = readdirSync(root.path, { withFileTypes: true }) } catch { continue }
    for (const entry of entries) {
      if (entry.isDirectory()) {
        const file = skillFileFor(join(root.path, entry.name))
        if (file === undefined) continue
        try {
          const parsed = parseSkillFrontmatter(readFileSync(file, 'utf8'))
          add({
            name: parsed.name || entry.name,
            description: parsed.description,
            whenToUse: parsed.whenToUse,
            path: file,
            directory: dirname(file),
            source: root.source,
            provider: 'filesystem',
          })
        } catch { /* unreadable skill is omitted */ }
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md') && entry.name !== 'README.md') {
        try {
          const parsed = parseSkillFrontmatter(readFileSync(join(root.path, entry.name), 'utf8'))
          add({
            name: parsed.name || basename(entry.name, '.md'),
            description: parsed.description,
            whenToUse: parsed.whenToUse,
            path: join(root.path, entry.name),
            directory: root.path,
            source: root.source,
            provider: 'filesystem',
          })
        } catch { /* unreadable skill is omitted */ }
      }
    }
  }
  return [...skills.values()].sort((left, right) => left.name.localeCompare(right.name))
}

const OPTION_WITH_VALUE = new Set([
  '-i', '--index-url', '--extra-index-url', '-c', '--channel', '-r', '--requirement',
  '-e', '--editable', '--target', '--prefix', '--python-version', '--platform',
  '--implementation', '--abi', '--only-binary', '--no-binary', '--upgrade-strategy',
  '--root-user-action', '--report', '--progress-bar', '--timeout', '--retries',
  '--cache-dir', '--log', '--proxy', '--trusted-host', '--constraint', '--find-links',
])

function tokenize(command) {
  const tokens = []
  const pattern = /"[^"]*"|'[^']*'|[^\s"']+/gu
  for (const match of command.matchAll(pattern)) tokens.push(unquote(match[0]))
  return tokens
}

/**
 * Extract a package-mutating shell command. This is intentionally conservative:
 * a false positive asks the human once; a false negative would silently change
 * a bound environment.
 */
export function extractPackageMutation(command) {
  if (typeof command !== 'string' || command.length === 0) return undefined
  const tokens = tokenize(command)
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index].toLowerCase()
    let manager
    let actionIndex
    if (/^(pip3?|pip3?\.exe)$/u.test(token)) {
      manager = 'pip'
      actionIndex = index + 1
    } else if (/^(python3?|python3?\.exe|py)$/u.test(token)) {
      const dashM = tokens[index + 1]?.toLowerCase()
      const pip = tokens[index + 2]?.toLowerCase()
      if (dashM === '-m' && /^(pip3?|pip3?\.exe)$/u.test(pip)) {
        manager = 'pip'
        actionIndex = index + 3
      }
    } else if (/^(conda|conda\.exe|conda\.bat)$/u.test(token)) {
      manager = 'conda'
      actionIndex = index + 1
    }
    if (manager === undefined) continue
    const action = tokens[actionIndex]?.toLowerCase()
    if (action !== 'install' && action !== 'uninstall' && action !== 'remove') continue
    const packages = []
    let indexUrl = ''
    let version = ''
    for (let cursor = actionIndex + 1; cursor < tokens.length; cursor += 1) {
      const value = tokens[cursor]
      if (value.startsWith('-')) {
        const option = value.toLowerCase()
        if (option.startsWith('--index-url=') || option.startsWith('--extra-index-url=')) {
          indexUrl = value.slice(value.indexOf('=') + 1)
        } else if (option.startsWith('-i=')) {
          indexUrl = value.slice(3)
        } else if (option === '-i' || option === '--index-url' || option === '--extra-index-url') {
          indexUrl = tokens[cursor + 1] || ''
          cursor += 1
        } else if (OPTION_WITH_VALUE.has(option)) {
          cursor += 1
        }
        continue
      }
      packages.push(value)
      if (version === '' && value.includes('==')) version = value.split('==').slice(1).join('==')
      if (packages.length >= 20) break
    }
    return {
      manager,
      action: action === 'remove' ? 'uninstall' : action,
      packages,
      version,
      indexUrl,
      raw: command,
    }
  }
  return undefined
}

export function quoteCmdArgument(value) {
  return `"${String(value).replaceAll('"', '""')}"`
}

export function nativeArgv(argv) {
  if (process.platform === 'win32' && /\.(?:bat|cmd)$/iu.test(argv[0])) {
    const command = argv.map(quoteCmdArgument).join(' ')
    return [process.env.ComSpec || 'cmd.exe', '/d', '/s', '/c', `"${command}"`]
  }
  return argv
}

export function shimScripts(fallback) {
  const quotedFallback = fallback ? fallback.replaceAll('%', '%%') : ''
  const batch = (body) => `@echo off\r\nsetlocal\r\n${body}\r\nexit /b %ERRORLEVEL%\r\n`
  const pythonBody = `if not "%DSH_PYTHON_EXE%"=="" (\r\n  "%DSH_PYTHON_EXE%" %*\r\n  exit /b %ERRORLEVEL%\r\n)\r\nif not "%DSH_PYTHON_FALLBACK%"=="" (\r\n  "%DSH_PYTHON_FALLBACK%" %*\r\n  exit /b %ERRORLEVEL%\r\n)\r\nif not "${quotedFallback}"=="" (\r\n  "${quotedFallback}" %*\r\n  exit /b %ERRORLEVEL%\r\n)\r\necho python: no bound Python environment and no fallback interpreter 1>&2\r\nexit /b 9009`
  const pipBody = `if not "%DSH_PYTHON_EXE%"=="" (\r\n  "%DSH_PYTHON_EXE%" -m pip %*\r\n  exit /b %ERRORLEVEL%\r\n)\r\nif not "%DSH_PYTHON_FALLBACK%"=="" (\r\n  "%DSH_PYTHON_FALLBACK%" -m pip %*\r\n  exit /b %ERRORLEVEL%\r\n)\r\nif not "${quotedFallback}"=="" (\r\n  "${quotedFallback}" -m pip %*\r\n  exit /b %ERRORLEVEL%\r\n)\r\necho pip: no bound Python environment and no fallback interpreter 1>&2\r\nexit /b 9009`
  const posixPython = `#!/bin/sh\nif [ -n "$DSH_PYTHON_EXE" ]; then exec "$DSH_PYTHON_EXE" "$@"; fi\nif [ -n "$DSH_PYTHON_FALLBACK" ]; then exec "$DSH_PYTHON_FALLBACK" "$@"; fi\n${fallback ? `exec "${fallback.replaceAll('"', '\\"')}" "$@"\n` : ''}echo "python: no bound Python environment and no fallback interpreter" >&2\nexit 127\n`
  const posixPip = `#!/bin/sh\nif [ -n "$DSH_PYTHON_EXE" ]; then exec "$DSH_PYTHON_EXE" -m pip "$@"; fi\nif [ -n "$DSH_PYTHON_FALLBACK" ]; then exec "$DSH_PYTHON_FALLBACK" -m pip "$@"; fi\n${fallback ? `exec "${fallback.replaceAll('"', '\\"')}" -m pip "$@"\n` : ''}echo "pip: no bound Python environment and no fallback interpreter" >&2\nexit 127\n`
  return { batch, pythonBody, pipBody, posixPython, posixPip }
}

export function ensureShimFiles(shimDir, fallback) {
  mkdirSync(shimDir, { recursive: true })
  const scripts = shimScripts(fallback)
  const files = process.platform === 'win32'
    ? [
        ['python.bat', scripts.batch(scripts.pythonBody)],
        ['python3.bat', scripts.batch(scripts.pythonBody)],
        ['python.cmd', scripts.batch(scripts.pythonBody)],
        ['python3.cmd', scripts.batch(scripts.pythonBody)],
        ['pip.bat', scripts.batch(scripts.pipBody)],
        ['pip3.bat', scripts.batch(scripts.pipBody)],
        ['pip.cmd', scripts.batch(scripts.pipBody)],
        ['pip3.cmd', scripts.batch(scripts.pipBody)],
        // Git Bash / MSYS bash only resolves extensionless executables on
        // PATH; write the POSIX shims beside the batch shims on Windows so
        // bound environments also win in those shells.
        ['python', scripts.posixPython],
        ['python3', scripts.posixPython],
        ['pip', scripts.posixPip],
        ['pip3', scripts.posixPip],
      ]
    : [
        ['python', scripts.posixPython],
        ['python3', scripts.posixPython],
        ['pip', scripts.posixPip],
        ['pip3', scripts.posixPip],
      ]
  for (const [name, content] of files) {
    const path = join(shimDir, name)
    let current = ''
    try { current = readFileSync(path, 'utf8') } catch { /* missing */ }
    if (current !== content) writeFileSync(path, content, 'utf8')
    if (process.platform !== 'win32') {
      try { chmodSync(path, 0o755) } catch { /* best effort */ }
    }
  }
}

export function findFallbackPython(cleanPath) {
  const names = process.platform === 'win32' ? ['python.exe', 'python3.exe'] : ['python3', 'python']
  for (const directory of String(cleanPath || '').split(delimiter)) {
    if (directory.length === 0) continue
    for (const name of names) {
      const candidate = join(directory, name)
      try {
        if (statSync(candidate).isFile()) return candidate
      } catch { /* next */ }
    }
  }
  return ''
}

export function removePathEntry(pathValue, entry) {
  return String(pathValue || '')
    .split(delimiter)
    .filter(part => part.length > 0 && normalizeKey(part) !== normalizeKey(entry))
    .join(delimiter)
}

export function prependPathEntry(pathValue, entry) {
  const without = removePathEntry(pathValue, entry)
  return without.length === 0 ? entry : `${entry}${delimiter}${without}`
}
