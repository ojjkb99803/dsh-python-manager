window.__ModuleLoader__.load({
  id: '@local/dsh-python-env-manager',
  factory(require) {
    const React = require('react')
    const { useEffect, useMemo, useRef, useState } = React
    const h = React.createElement
    const NS = 'python.manager'
    const API = '/api/python-env-manager'

    const zh = {
      panel: 'Python 环境管理',
      title: 'Python 环境管理',
      subtitle: '为工作区和技能绑定 Miniconda 环境，并管理环境与 pip 包。',
      refresh: '刷新',
      refreshing: '正在刷新…',
      loading: '正在加载…',
      envs: '环境',
      workspaces: '工作区',
      skills: '技能',
      newEnv: '新建环境',
      envSearch: '搜索环境…',
      noEnvs: '没有找到 conda 环境。',
      base: 'base',
      packages: '包',
      packagesCount: '个包',
      envPath: '路径',
      pythonVersion: 'Python 版本',
      deleteEnv: '删除环境',
      deleteEnvTitle: '删除 conda 环境',
      deleteEnvWarning: '该操作会删除整个 conda 环境，且不可撤销。',
      createEnv: '创建环境',
      envName: '环境名',
      envNamePlaceholder: '例如 my-project',
      pythonVersionPlaceholder: '例如 3.11（留空为最新）',
      cancel: '取消',
      confirm: '确认',
      close: '关闭',
      install: '安装',
      packageName: '包名',
      packageVersion: '版本（可选）',
      indexUrl: '镜像源',
      indexUrlPlaceholder: 'https://pypi.org/simple',
      installTitle: '确认安装 Python 包',
      uninstallTitle: '确认卸载 Python 包',
      confirmInstallIntro: '请确认以下环境、包、版本和镜像源。确认后才会执行 pip。',
      confirmUninstallIntro: '请确认要卸载的包和环境。',
      environment: '环境',
      package: '包',
      version: '版本',
      mirror: '镜像源',
      action: '操作',
      installAction: '安装',
      uninstallAction: '卸载',
      packageSearch: '搜索已安装的包…',
      noPackages: '没有已安装的包。',
      uninstall: '卸载',
      workspaceIntro: '工作区绑定会在该工作区的所有会话中生效。技能绑定优先于工作区绑定。',
      skillIntro: '技能绑定在模型加载该技能后生效，优先于工作区绑定；未绑定时使用 DSH 默认 Python 策略。',
      noWorkspaces: '还没有工作区。',
      noSkills: '没有发现技能。',
      notBound: '未绑定（使用 DSH 默认）',
      clear: '清除',
      boundTo: '已绑定',
      source: '来源',
      priority: '优先级：技能 > 工作区 > DSH 默认',
      condaMissing: '未检测到 conda。请安装 Miniconda 或在插件配置中设置 condaPath。',
      busy: '正在执行…',
      done: '完成',
      refreshPackages: '刷新包列表',
      packageList: '已安装的包',
      searchSkills: '搜索技能…',
      searchWorkspaces: '搜索工作区…',
      bindingCount: '个绑定',
      baseEnv: 'base 环境',
      delete: '删除',
      activeSessions: '当前会话解析',
      activeSessionsEmpty: '当前没有活动会话。',
      noMatch: '没有匹配项。',
      installSucceeded: '安装完成。',
      uninstallSucceeded: '卸载完成。',
      envCreated: '环境已创建。',
      envDeleted: '环境已删除。',
      bindingSaved: '绑定已保存。',
      bindingCleared: '绑定已清除。',
      saving: '正在保存…',
      latestVersion: '最新版（由 pip 解析）',
      notApplicable: '不适用',
      missingEnv: '绑定的环境不存在',
      dismiss: '关闭提示',
      bindingsCleared: '将同时清除以下绑定数量：',
      confirmDeleteEnv: '删除环境',
      sourceSkill: '技能',
      sourceWorkspace: '工作区',
      sourceDefault: 'DSH 默认',
      sourceBundled: '内置技能',
    }

    const en = {
      panel: 'Python environments',
      title: 'Python environments',
      subtitle: 'Bind Miniconda environments to workspaces and skills, and manage environments and pip packages.',
      refresh: 'Refresh',
      refreshing: 'Refreshing…',
      loading: 'Loading…',
      envs: 'Environments',
      workspaces: 'Workspaces',
      skills: 'Skills',
      newEnv: 'New environment',
      envSearch: 'Search environments…',
      noEnvs: 'No conda environments found.',
      base: 'base',
      packages: 'packages',
      packagesCount: 'packages',
      envPath: 'Path',
      pythonVersion: 'Python version',
      deleteEnv: 'Delete environment',
      deleteEnvTitle: 'Delete conda environment',
      deleteEnvWarning: 'This deletes the entire conda environment and cannot be undone.',
      createEnv: 'Create environment',
      envName: 'Environment name',
      envNamePlaceholder: 'e.g. my-project',
      pythonVersionPlaceholder: 'e.g. 3.11 (blank for latest)',
      cancel: 'Cancel',
      confirm: 'Confirm',
      close: 'Close',
      install: 'Install',
      packageName: 'Package',
      packageVersion: 'Version (optional)',
      indexUrl: 'Index URL',
      indexUrlPlaceholder: 'https://pypi.org/simple',
      installTitle: 'Confirm package installation',
      uninstallTitle: 'Confirm package removal',
      confirmInstallIntro: 'Confirm the environment, package, version, and index before pip runs.',
      confirmUninstallIntro: 'Confirm the environment and package to remove.',
      environment: 'Environment',
      package: 'Package',
      version: 'Version',
      mirror: 'Index',
      action: 'Action',
      installAction: 'Install',
      uninstallAction: 'Uninstall',
      packageSearch: 'Search installed packages…',
      noPackages: 'No packages installed.',
      uninstall: 'Uninstall',
      workspaceIntro: 'A workspace binding applies to every session in that workspace. A skill binding takes priority.',
      skillIntro: 'A skill binding applies after the model loads that skill and takes priority over the workspace. Without one, DSH default Python applies.',
      noWorkspaces: 'No workspaces yet.',
      noSkills: 'No skills found.',
      notBound: 'Not bound (DSH default)',
      clear: 'Clear',
      boundTo: 'Bound',
      source: 'Source',
      priority: 'Priority: skill > workspace > DSH default',
      condaMissing: 'conda was not found. Install Miniconda or set condaPath in the plugin config.',
      busy: 'Working…',
      done: 'Done',
      refreshPackages: 'Refresh packages',
      packageList: 'Installed packages',
      searchSkills: 'Search skills…',
      searchWorkspaces: 'Search workspaces…',
      bindingCount: 'bindings',
      baseEnv: 'base environment',
      delete: 'Delete',
      activeSessions: 'Active session resolution',
      activeSessionsEmpty: 'No active sessions.',
      noMatch: 'No matches.',
      installSucceeded: 'Installation complete.',
      uninstallSucceeded: 'Removal complete.',
      envCreated: 'Environment created.',
      envDeleted: 'Environment deleted.',
      bindingSaved: 'Binding saved.',
      bindingCleared: 'Binding cleared.',
      saving: 'Saving…',
      latestVersion: 'Latest (resolved by pip)',
      notApplicable: 'Not applicable',
      missingEnv: 'Bound environment is missing',
      dismiss: 'Dismiss notice',
      bindingsCleared: 'Bindings that will also be cleared:',
      confirmDeleteEnv: 'Delete environment',
      sourceSkill: 'skill',
      sourceWorkspace: 'workspace',
      sourceDefault: 'DSH default',
      sourceBundled: 'bundled',
    }

    async function api(action, payload = {}) {
      const response = await fetch(API, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ action, ...payload }),
      })
      let data
      try { data = await response.json() } catch { throw new Error(`HTTP ${response.status}`) }
      if (!response.ok || data?.ok !== true) throw new Error(data?.error || `HTTP ${response.status}`)
      return data.value
    }

    function shortPath(path) {
      const text = String(path || '')
      const parts = text.split(/[\\/]/u)
      return parts.length > 2 ? `…/${parts.slice(-2).join('/')}` : text
    }

    function sourceLabel(source, t) {
      switch (source) {
        case 'user-dsh': return '~/.dsh/skills'
        case 'user-agents': return '~/.agents/skills'
        case 'user-agent': return '~/.agent'
        case 'project-dsh': return '.dsh/skills'
        case 'project-agents': return '.agents/skills'
        case 'custom': return 'custom'
        case 'bundled': return t('sourceBundled')
        default: return String(source || '')
      }
    }

    function bindingCount(state, envName) {
      if (!state) return 0
      let count = 0
      for (const value of Object.values(state.bindings.workspaceBindings || {})) if (value === envName) count += 1
      for (const value of Object.values(state.bindings.skillBindings || {})) if (value === envName) count += 1
      return count
    }

    function Modal({ title, children, footer, onClose, closeLabel }) {
      useEffect(() => {
        const listener = (event) => { if (event.key === 'Escape') onClose() }
        document.addEventListener('keydown', listener)
        return () => document.removeEventListener('keydown', listener)
      }, [onClose])
      return h('div', {
        className: 'pem-modal-backdrop',
        onMouseDown: (event) => { if (event.target === event.currentTarget) onClose() },
      },
        h('div', { className: 'pem-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
          h('div', { className: 'pem-modal-head' },
            h('h2', null, title),
            h('button', { type: 'button', className: 'pem-icon-btn', onClick: onClose, 'aria-label': closeLabel || 'Close' }, '×'),
          ),
          h('div', { className: 'pem-modal-body' }, children),
          footer !== undefined ? h('div', { className: 'pem-modal-actions' }, footer) : null,
        ),
      )
    }

    function Field({ label, children }) {
      return h('label', { className: 'pem-field' },
        h('span', { className: 'pem-field-label' }, label),
        children,
      )
    }

    function StatusPill({ children, tone }) {
      return h('span', { className: `pem-pill pem-pill-${tone || 'neutral'}` }, children)
    }

    function ManagerPage({ t }) {
      const [state, setState] = useState(null)
      const [loading, setLoading] = useState(true)
      const [error, setError] = useState('')
      const [tab, setTab] = useState('envs')
      const [selectedEnv, setSelectedEnv] = useState('')
      const [packages, setPackages] = useState({ status: 'idle', items: [], error: '' })
      const [envSearch, setEnvSearch] = useState('')
      const [packageSearch, setPackageSearch] = useState('')
      const [workspaceSearch, setWorkspaceSearch] = useState('')
      const [skillSearch, setSkillSearch] = useState('')
      const [installForm, setInstallForm] = useState({ package: '', version: '', indexUrl: '' })
      const [newEnv, setNewEnv] = useState({ name: '', pythonVersion: '' })
      const [modal, setModal] = useState(null)
      const [busy, setBusy] = useState('')
      const [toast, setToast] = useState(null)
      const packageRequest = useRef(0)
      const selectedEnvRef = useRef('')

      const refresh = async (quiet = false) => {
        if (!quiet) setLoading(true)
        try {
          const value = await api('state', { force: !quiet })
          setState(value)
          setError('')
          if (selectedEnv === '' || !value.envs.some(env => env.name === selectedEnv)) {
            setSelectedEnv(value.envs[0]?.name || '')
          }
          setInstallForm(current => ({
            ...current,
            indexUrl: current.indexUrl || value.defaults.indexUrl || '',
          }))
        } catch (failure) {
          setError(failure.message)
        } finally {
          setLoading(false)
        }
      }

      useEffect(() => { void refresh() }, [])

      useEffect(() => {
        if (!toast || toast.tone !== 'ok') return undefined
        const timer = setTimeout(() => setToast(null), 4200)
        return () => clearTimeout(timer)
      }, [toast])

      const loadPackages = async (envName, force = false) => {
        if (!envName) {
          packageRequest.current += 1
          setPackages({ status: 'idle', items: [], error: '' })
          return
        }
        const requestId = ++packageRequest.current
        setPackages({ status: 'loading', items: [], error: '' })
        try {
          const value = await api('packages', { env: envName, force })
          if (requestId !== packageRequest.current || envName !== selectedEnvRef.current) return
          setPackages({ status: 'ready', items: value.packages, error: '' })
        } catch (failure) {
          if (requestId !== packageRequest.current || envName !== selectedEnvRef.current) return
          setPackages({ status: 'error', items: [], error: failure.message })
        }
      }

      useEffect(() => {
        selectedEnvRef.current = selectedEnv
        packageRequest.current += 1
        if (selectedEnv !== '') void loadPackages(selectedEnv)
        else setPackages({ status: 'idle', items: [], error: '' })
      }, [selectedEnv])

      const run = async (label, work, successMessage) => {
        setBusy(label)
        try {
          const result = await work()
          if (successMessage) setToast({ tone: 'ok', text: successMessage })
          return result
        } catch (failure) {
          setToast({ tone: 'error', text: failure.message })
          return undefined
        } finally {
          setBusy('')
        }
      }

      const selected = useMemo(
        () => (state?.envs || []).find(env => env.name === selectedEnv),
        [state, selectedEnv],
      )
      const envExists = (name) => (state?.envs || []).some(env => env.name === name)

      const filteredEnvs = useMemo(() => {
        const query = envSearch.trim().toLowerCase()
        const envs = state?.envs || []
        return query === '' ? envs : envs.filter(env => env.name.toLowerCase().includes(query) || env.path.toLowerCase().includes(query))
      }, [state, envSearch])

      const filteredPackages = useMemo(() => {
        const query = packageSearch.trim().toLowerCase()
        return query === '' ? packages.items : packages.items.filter(item => item.name.toLowerCase().includes(query))
      }, [packages.items, packageSearch])

      const filteredWorkspaces = useMemo(() => {
        const query = workspaceSearch.trim().toLowerCase()
        const items = state?.workspaces || []
        return query === '' ? items : items.filter(item => item.title.toLowerCase().includes(query) || item.path.toLowerCase().includes(query))
      }, [state, workspaceSearch])

      const filteredSkills = useMemo(() => {
        const query = skillSearch.trim().toLowerCase()
        const items = state?.skills || []
        return query === '' ? items : items.filter(item => item.name.toLowerCase().includes(query) || item.description.toLowerCase().includes(query))
      }, [state, skillSearch])

      const confirmCreateEnv = async () => {
        const result = await run(t('createEnv'), () => api('createEnv', newEnv), t('envCreated'))
        if (result !== undefined) {
          setModal(null)
          setNewEnv({ name: '', pythonVersion: '' })
          await refresh(true)
          if (typeof result.name === 'string') setSelectedEnv(result.name)
        }
      }

      const confirmDeleteEnv = async (env) => {
        const result = await run(t('deleteEnv'), () => api('deleteEnv', { name: env.name }), t('envDeleted'))
        if (result !== undefined) {
          setModal(null)
          if (selectedEnv === env.name) setSelectedEnv('')
          await refresh(true)
        }
      }

      const prepareInstall = async () => {
        if (!selected) return
        const result = await run(t('install'), () => api('prepareInstall', {
          env: selected.name,
          package: installForm.package.trim(),
          version: installForm.version.trim(),
          indexUrl: installForm.indexUrl.trim(),
        }))
        if (result !== undefined) setModal({ kind: 'install', ...result })
      }

      const executeInstall = async () => {
        const result = await run(t('install'), () => api('install', { token: modal.token }), t('installSucceeded'))
        setModal(null)
        if (result !== undefined) {
          setInstallForm(current => ({ ...current, package: '', version: '' }))
          await refresh(true)
          await loadPackages(selectedEnv, true)
        }
      }

      const prepareUninstall = async (item) => {
        const result = await run(t('uninstall'), () => api('prepareUninstall', {
          env: selectedEnv,
          package: item.name,
        }))
        if (result !== undefined) setModal({ kind: 'uninstall', ...result })
      }

      const executeUninstall = async () => {
        const result = await run(t('uninstall'), () => api('uninstall', { token: modal.token }), t('uninstallSucceeded'))
        setModal(null)
        if (result !== undefined) {
          await refresh(true)
          await loadPackages(selectedEnv, true)
        }
      }

      const bindWorkspace = async (workspace, envName) => {
        const result = await run(t('saving'), () => api('bindWorkspace', { path: workspace.path, env: envName }))
        if (result !== undefined) {
          setToast({ tone: 'ok', text: envName === '' ? t('bindingCleared') : t('bindingSaved') })
          await refresh(true)
        }
      }

      const bindSkill = async (skill, envName) => {
        const result = await run(t('saving'), () => api('bindSkill', { name: skill.name, env: envName }))
        if (result !== undefined) {
          setToast({ tone: 'ok', text: envName === '' ? t('bindingCleared') : t('bindingSaved') })
          await refresh(true)
        }
      }

      const envOptions = (value, onChange, disabled) => h('select', {
        className: 'pem-select',
        value,
        disabled,
        'aria-label': t('environment'),
        onChange: event => onChange(event.target.value),
      },
        h('option', { value: '' }, t('notBound')),
        ...(state?.envs || []).map(env => h('option', { key: env.name, value: env.name }, env.name)),
      )

      const tabButton = (id, label) => h('button', {
        type: 'button',
        role: 'tab',
        'aria-selected': tab === id,
        className: `pem-tab${tab === id ? ' pem-tab-active' : ''}`,
        onClick: () => setTab(id),
      }, label)

      const renderEnvList = () => h('section', { className: 'pem-card pem-env-list' },
        h('div', { className: 'pem-card-head' },
          h('div', null,
            h('h2', null, t('envs')),
            h('p', { className: 'pem-muted' }, `${state?.envs?.length || 0} ${t('envs')}`),
          ),
          h('button', { type: 'button', className: 'pem-btn pem-btn-primary', onClick: () => setModal({ kind: 'create' }) }, t('newEnv')),
        ),
        h('input', {
          className: 'pem-input',
          value: envSearch,
          placeholder: t('envSearch'),
          'aria-label': t('envSearch'),
          onChange: event => setEnvSearch(event.target.value),
        }),
        h('div', { className: 'pem-env-items' },
          filteredEnvs.length === 0
            ? h('p', { className: 'pem-empty' }, t('noEnvs'))
            : filteredEnvs.map(env => h('button', {
                type: 'button',
                key: env.name,
                className: `pem-env-item${env.name === selectedEnv ? ' pem-env-item-active' : ''}`,
                onClick: () => setSelectedEnv(env.name),
              },
                h('div', { className: 'pem-env-item-top' },
                  h('span', { className: 'pem-env-name' }, env.name),
                  env.isBase ? h(StatusPill, { tone: 'neutral' }, t('base')) : null,
                ),
                h('div', { className: 'pem-env-meta' },
                  h('span', null, env.version ? `Python ${env.version}` : 'Python ?'),
                  h('span', null, `${bindingCount(state, env.name)} ${t('bindingCount')}`),
                ),
                h('div', { className: 'pem-env-path', title: env.path }, shortPath(env.path)),
              )),
        ),
      )

      const renderPackages = () => {
        if (!selected) {
          return h('div', { className: 'pem-empty pem-empty-large' }, t('noEnvs'))
        }
        return h('div', { className: 'pem-package-panel' },
          h('div', { className: 'pem-card-head pem-card-head-wrap' },
            h('div', null,
              h('h2', null, `${selected.name} · ${t('packages')}`),
              h('p', { className: 'pem-muted pem-mono', title: selected.path }, selected.path),
            ),
            h('button', {
              type: 'button',
              className: 'pem-btn',
              disabled: busy !== '',
              onClick: () => void loadPackages(selectedEnv, true),
            }, t('refreshPackages')),
          ),
          selected.error ? h('div', { className: 'pem-alert pem-warn' }, selected.error) : null,
          h('div', { className: 'pem-install-box' },
            h('h3', null, t('install')),
            h('div', { className: 'pem-install-grid' },
              h(Field, { label: t('packageName') },
                h('input', {
                  className: 'pem-input',
                  value: installForm.package,
                  placeholder: 'numpy',
                  onChange: event => setInstallForm(current => ({ ...current, package: event.target.value })),
                }),
              ),
              h(Field, { label: t('packageVersion') },
                h('input', {
                  className: 'pem-input',
                  value: installForm.version,
                  placeholder: '2.1.0',
                  onChange: event => setInstallForm(current => ({ ...current, version: event.target.value })),
                }),
              ),
              h(Field, { label: t('indexUrl') },
                h('input', {
                  className: 'pem-input',
                  list: 'pem-index-presets',
                  value: installForm.indexUrl,
                  placeholder: t('indexUrlPlaceholder'),
                  onChange: event => setInstallForm(current => ({ ...current, indexUrl: event.target.value })),
                }),
                h('datalist', { id: 'pem-index-presets' },
                  ...(state?.defaults?.indexPresets || []).map(preset => h('option', { key: preset.id, value: preset.url }, preset.label)),
                ),
              ),
              h('div', { className: 'pem-install-action' },
                h('button', {
                  type: 'button',
                  className: 'pem-btn pem-btn-primary',
                  disabled: busy !== '' || installForm.package.trim() === '',
                  onClick: () => void prepareInstall(),
                }, t('install')),
              ),
            ),
            h('p', { className: 'pem-hint' }, t('confirmInstallIntro')),
          ),
          h('div', { className: 'pem-package-head' },
            h('h3', null, t('packageList')),
            h('input', {
              className: 'pem-input pem-input-compact',
              value: packageSearch,
              placeholder: t('packageSearch'),
              'aria-label': t('packageSearch'),
              onChange: event => setPackageSearch(event.target.value),
            }),
          ),
          packages.status === 'loading'
            ? h('p', { className: 'pem-empty' }, t('loading'))
            : packages.status === 'error'
              ? h('div', { className: 'pem-alert pem-error' }, packages.error)
              : filteredPackages.length === 0
                ? h('p', { className: 'pem-empty' }, t('noPackages'))
                : h('div', { className: 'pem-package-list' },
                    ...filteredPackages.map(item => h('div', { className: 'pem-package-row', key: item.name },
                      h('span', { className: 'pem-package-name' }, item.name),
                      h('span', { className: 'pem-package-version pem-mono' }, item.version),
                      h('button', {
                        type: 'button',
                        className: 'pem-btn pem-btn-danger pem-btn-small',
                        disabled: busy !== '',
                        onClick: () => void prepareUninstall(item),
                      }, t('uninstall')),
                    )),
                  ),
        )
      }

      const renderEnvs = () => h('div', { className: 'pem-env-layout' },
        renderEnvList(),
        h('section', { className: 'pem-card pem-env-detail' },
          selected
            ? h('div', { className: 'pem-detail-head' },
                h('div', null,
                  h('h2', null, selected.name),
                  h('p', { className: 'pem-muted pem-mono', title: selected.path }, selected.path),
                ),
                h('div', { className: 'pem-detail-actions' },
                  h(StatusPill, { tone: selected.isBase ? 'neutral' : 'ok' }, selected.version ? `Python ${selected.version}` : 'Python ?'),
                  selected.isBase ? null : h('button', {
                    type: 'button',
                    className: 'pem-btn pem-btn-danger',
                    disabled: busy !== '',
                    onClick: () => setModal({ kind: 'delete', env: selected }),
                  }, t('deleteEnv')),
                ),
              )
            : h('div', { className: 'pem-empty pem-empty-large' }, t('noEnvs')),
          selected ? renderPackages() : null,
        ),
      )

      const renderWorkspaces = () => h('section', { className: 'pem-card' },
        h('div', { className: 'pem-card-head' },
          h('div', null,
            h('h2', null, t('workspaces')),
            h('p', { className: 'pem-muted' }, t('workspaceIntro')),
          ),
          h('input', {
            className: 'pem-input pem-input-compact',
            value: workspaceSearch,
            placeholder: t('searchWorkspaces'),
            'aria-label': t('searchWorkspaces'),
            onChange: event => setWorkspaceSearch(event.target.value),
          }),
        ),
        filteredWorkspaces.length === 0
          ? h('p', { className: 'pem-empty' }, t('noWorkspaces'))
          : h('div', { className: 'pem-binding-list' },
              ...filteredWorkspaces.map(workspace => {
                const valid = workspace.binding !== '' && envExists(workspace.binding)
                return h('div', { className: 'pem-binding-row', key: workspace.id },
                h('div', { className: 'pem-binding-main' },
                  h('div', { className: 'pem-binding-title' }, workspace.title),
                  h('div', { className: 'pem-binding-path pem-mono', title: workspace.path }, workspace.path),
                ),
                h('div', { className: 'pem-binding-actions' },
                  workspace.binding
                    ? h(StatusPill, { tone: valid ? 'ok' : 'error' }, valid ? workspace.binding : `${workspace.binding} · ${t('missingEnv')}`)
                    : h(StatusPill, null, t('notBound')),
                  envOptions(valid ? workspace.binding : '', value => void bindWorkspace(workspace, value), busy !== ''),
                  workspace.binding ? h('button', {
                    type: 'button',
                    className: 'pem-btn pem-btn-small',
                    disabled: busy !== '',
                    onClick: () => void bindWorkspace(workspace, ''),
                  }, t('clear')) : null,
                ),
              )}),
            ),
        h('div', { className: 'pem-session-box' },
          h('h3', null, t('activeSessions')),
          (state?.activeSessions || []).length === 0
            ? h('p', { className: 'pem-muted' }, t('activeSessionsEmpty'))
            : h('div', { className: 'pem-session-list' },
                ...(state.activeSessions || []).map(session => h('div', { className: 'pem-session-row', key: session.id },
                  h('span', { className: 'pem-mono' }, shortPath(session.cwd)),
                  h('span', { className: 'pem-muted' }, session.activeSkill || '—'),
                  h(StatusPill, { tone: session.env ? 'ok' : 'neutral' }, session.env ? `${session.env} · ${session.source === 'skill' ? t('sourceSkill') : t('sourceWorkspace')}` : t('sourceDefault')),
                )),
              ),
        ),
      )

      const renderSkills = () => h('section', { className: 'pem-card' },
        h('div', { className: 'pem-card-head' },
          h('div', null,
            h('h2', null, t('skills')),
            h('p', { className: 'pem-muted' }, t('skillIntro')),
          ),
          h('input', {
            className: 'pem-input pem-input-compact',
            value: skillSearch,
            placeholder: t('searchSkills'),
            'aria-label': t('searchSkills'),
            onChange: event => setSkillSearch(event.target.value),
          }),
        ),
        filteredSkills.length === 0
          ? h('p', { className: 'pem-empty' }, t('noSkills'))
          : h('div', { className: 'pem-binding-list' },
              ...filteredSkills.map(skill => {
                const valid = skill.binding !== '' && envExists(skill.binding)
                return h('div', { className: 'pem-binding-row', key: skill.name },
                h('div', { className: 'pem-binding-main' },
                  h('div', { className: 'pem-binding-title' },
                    skill.name,
                    ...(skill.sources || [skill.source]).map(source => h(StatusPill, { key: source, tone: 'neutral' }, sourceLabel(source, t))),
                  ),
                  skill.description ? h('div', { className: 'pem-binding-desc' }, skill.description) : null,
                  skill.path ? h('div', { className: 'pem-binding-path pem-mono', title: skill.path }, shortPath(skill.path)) : null,
                ),
                h('div', { className: 'pem-binding-actions' },
                  skill.binding
                    ? h(StatusPill, { tone: valid ? 'ok' : 'error' }, valid ? skill.binding : `${skill.binding} · ${t('missingEnv')}`)
                    : h(StatusPill, null, t('notBound')),
                  envOptions(valid ? skill.binding : '', value => void bindSkill(skill, value), busy !== ''),
                  skill.binding ? h('button', {
                    type: 'button',
                    className: 'pem-btn pem-btn-small',
                    disabled: busy !== '',
                    onClick: () => void bindSkill(skill, ''),
                  }, t('clear')) : null,
                ),
              )}),
            ),
      )

      const summaryRows = (summary) => {
        const versionText = summary.version || (summary.kind === 'install' ? t('latestVersion') : t('notApplicable'))
        const mirrorText = summary.indexUrl || t('notApplicable')
        return h('div', { className: 'pem-summary' },
          h('div', null, h('span', null, t('environment')), h('strong', null, summary.env)),
          h('div', null, h('span', null, t('package')), h('strong', null, summary.package)),
          h('div', null, h('span', null, t('version')), h('strong', null, versionText)),
          h('div', null, h('span', null, t('mirror')), h('strong', { className: 'pem-break' }, mirrorText)),
        )
      }

      const modalContent = () => {
        if (!modal) return null
        if (modal.kind === 'create') {
          return h(Modal, {
            title: t('createEnv'),
            onClose: () => setModal(null),
            closeLabel: t('close'),
            footer: [
              h('button', { key: 'cancel', type: 'button', className: 'pem-btn', onClick: () => setModal(null) }, t('cancel')),
              h('button', {
                key: 'ok',
                type: 'button',
                className: 'pem-btn pem-btn-primary',
                disabled: busy !== '' || newEnv.name.trim() === '',
                onClick: () => void confirmCreateEnv(),
              }, t('createEnv')),
            ],
          },
            h('div', { className: 'pem-form' },
              h(Field, { label: t('envName') },
                h('input', {
                  className: 'pem-input',
                  autoFocus: true,
                  value: newEnv.name,
                  placeholder: t('envNamePlaceholder'),
                  onChange: event => setNewEnv(current => ({ ...current, name: event.target.value })),
                }),
              ),
              h(Field, { label: t('pythonVersion') },
                h('input', {
                  className: 'pem-input',
                  value: newEnv.pythonVersion,
                  placeholder: t('pythonVersionPlaceholder'),
                  onChange: event => setNewEnv(current => ({ ...current, pythonVersion: event.target.value })),
                }),
              ),
            ),
          )
        }
        if (modal.kind === 'delete') {
          return h(Modal, {
            title: t('deleteEnvTitle'),
            onClose: () => setModal(null),
            closeLabel: t('close'),
            footer: [
              h('button', { key: 'cancel', type: 'button', className: 'pem-btn', onClick: () => setModal(null) }, t('cancel')),
              h('button', {
                key: 'ok',
                type: 'button',
                className: 'pem-btn pem-btn-danger',
                disabled: busy !== '',
                onClick: () => void confirmDeleteEnv(modal.env),
              }, t('confirmDeleteEnv')),
            ],
          },
            h('p', null, t('deleteEnvWarning')),
            h('div', { className: 'pem-summary' },
              h('div', null, h('span', null, t('environment')), h('strong', null, modal.env.name)),
              h('div', null, h('span', null, t('envPath')), h('strong', { className: 'pem-break pem-mono' }, modal.env.path)),
              h('div', null, h('span', null, t('bindingsCleared')), h('strong', null, String(bindingCount(state, modal.env.name)))),
            ),
          )
        }
        if (modal.kind === 'install') {
          return h(Modal, {
            title: t('installTitle'),
            onClose: () => setModal(null),
            closeLabel: t('close'),
            footer: [
              h('button', { key: 'cancel', type: 'button', className: 'pem-btn', onClick: () => setModal(null) }, t('cancel')),
              h('button', {
                key: 'ok',
                type: 'button',
                className: 'pem-btn pem-btn-primary',
                disabled: busy !== '',
                onClick: () => void executeInstall(),
              }, t('confirm')),
            ],
          },
            h('p', null, t('confirmInstallIntro')),
            summaryRows(modal.summary),
          )
        }
        if (modal.kind === 'uninstall') {
          return h(Modal, {
            title: t('uninstallTitle'),
            onClose: () => setModal(null),
            closeLabel: t('close'),
            footer: [
              h('button', { key: 'cancel', type: 'button', className: 'pem-btn', onClick: () => setModal(null) }, t('cancel')),
              h('button', {
                key: 'ok',
                type: 'button',
                className: 'pem-btn pem-btn-danger',
                disabled: busy !== '',
                onClick: () => void executeUninstall(),
              }, t('confirm')),
            ],
          },
            h('p', null, t('confirmUninstallIntro')),
            summaryRows(modal.summary),
          )
        }
        return null
      }

      return h('div', { className: 'pem-root' },
        h('style', null, CSS),
        h('header', { className: 'pem-header' },
          h('div', null,
            h('h1', null, t('title')),
            h('p', { className: 'pem-subtitle' }, t('subtitle')),
          ),
          h('div', { className: 'pem-header-actions' },
            state === null
              ? null
              : state.conda?.found
                ? h('span', { className: 'pem-conda', title: state.conda.path },
                    h('span', { className: 'pem-dot pem-dot-ok' }),
                    state.conda.version || 'conda',
                  )
                : null,
            h('button', {
              type: 'button',
              className: 'pem-btn',
              disabled: loading || busy !== '',
              onClick: () => void refresh(),
            }, loading ? t('refreshing') : t('refresh')),
          ),
        ),
        error ? h('div', { className: 'pem-alert pem-error' },
          h('span', null, error),
          h('button', { type: 'button', className: 'pem-icon-btn', onClick: () => setError(''), 'aria-label': t('close') }, '×'),
        ) : null,
        !state?.conda?.found && state !== null ? h('div', { className: 'pem-alert pem-warn' }, t('condaMissing')) : null,
        h('div', { className: 'pem-tabs', role: 'tablist', 'aria-label': t('title') },
          tabButton('envs', `${t('envs')} (${state?.envs?.length || 0})`),
          tabButton('workspaces', `${t('workspaces')} (${state?.workspaces?.length || 0})`),
          tabButton('skills', `${t('skills')} (${state?.skills?.length || 0})`),
          h('span', { className: 'pem-priority' }, t('priority')),
        ),
        loading && state === null
          ? h('div', { className: 'pem-empty pem-empty-large' }, t('loading'))
          : tab === 'envs'
            ? renderEnvs()
            : tab === 'workspaces'
              ? renderWorkspaces()
              : renderSkills(),
        busy !== '' ? h('div', { className: 'pem-busy' }, h('span', { className: 'pem-spinner' }), `${t('busy')} ${busy}`) : null,
        toast ? h('div', { className: `pem-toast pem-toast-${toast.tone}`, role: 'status' },
          h('span', { className: 'pem-toast-text' }, toast.text),
          h('button', {
            type: 'button',
            className: 'pem-toast-close',
            'aria-label': t('dismiss'),
            onClick: () => setToast(null),
          }, '×'),
        ) : null,
        modalContent(),
      )
    }

    const CSS = `
      .pem-root { box-sizing: border-box; height: 100%; overflow: auto; padding: 24px 28px 56px; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-base); font: inherit; }
      .pem-root *, .pem-root *::before, .pem-root *::after { box-sizing: border-box; }
      .pem-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 20px; margin-bottom: 18px; }
      .pem-header h1 { margin: 0 0 6px; font-size: 22px; line-height: 1.25; font-weight: 650; letter-spacing: -.01em; }
      .pem-subtitle { margin: 0; max-width: 720px; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 1.6; }
      .pem-header-actions { display: flex; align-items: center; gap: 10px; flex: none; }
      .pem-conda { display: inline-flex; align-items: center; gap: 7px; max-width: 360px; padding: 6px 10px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .pem-conda-missing { max-width: 420px; color: var(--dsw-alias-state-warn-primary); }
      .pem-dot { width: 7px; height: 7px; border-radius: 50%; flex: none; }
      .pem-dot-ok { background: var(--dsw-alias-state-success-primary); }
      .pem-dot-error { background: var(--dsw-alias-state-error-primary); }
      .pem-tabs { display: flex; align-items: center; gap: 4px; margin: 8px 0 16px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
      .pem-tab { appearance: none; border: 0; background: transparent; color: var(--dsw-alias-label-secondary); padding: 9px 12px; font: inherit; font-size: 13px; cursor: pointer; border-bottom: 2px solid transparent; margin-bottom: -1px; }
      .pem-tab:hover { color: var(--dsw-alias-label-primary); }
      .pem-tab-active { color: var(--dsw-alias-label-primary); border-bottom-color: var(--dsw-alias-brand-primary); font-weight: 600; }
      .pem-priority { margin-left: auto; color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .pem-card { border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); padding: 16px; min-width: 0; }
      .pem-card h2 { margin: 0; font-size: 15px; line-height: 1.35; font-weight: 650; }
      .pem-card h3 { margin: 0 0 10px; font-size: 13px; line-height: 1.4; font-weight: 600; }
      .pem-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
      .pem-card-head-wrap { flex-wrap: wrap; }
      .pem-muted { margin: 4px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.5; }
      .pem-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; }
      .pem-env-layout { display: grid; grid-template-columns: minmax(260px, 340px) minmax(0, 1fr); gap: 16px; align-items: start; }
      .pem-env-list { display: flex; flex-direction: column; gap: 10px; }
      .pem-env-items { display: flex; flex-direction: column; gap: 6px; max-height: 420px; overflow: auto; }
      .pem-env-item { appearance: none; text-align: left; width: 100%; border: 1px solid transparent; border-radius: 9px; background: transparent; color: inherit; padding: 10px; font: inherit; cursor: pointer; }
      .pem-env-item:hover { background: var(--dsw-alias-bg-layer-2); }
      .pem-env-item-active { border-color: var(--dsw-alias-brand-primary); background: var(--dsw-alias-bg-layer-2); }
      .pem-env-item-top { display: flex; align-items: center; gap: 8px; }
      .pem-env-name { font-size: 13px; font-weight: 650; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .pem-env-meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 5px; color: var(--dsw-alias-label-secondary); font-size: 11px; }
      .pem-env-path { margin-top: 4px; color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .pem-env-detail { min-height: 360px; }
      .pem-detail-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding-bottom: 12px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
      .pem-detail-actions { display: flex; align-items: center; gap: 8px; flex: none; }
      .pem-package-panel { display: flex; flex-direction: column; gap: 14px; padding-top: 14px; }
      .pem-install-box { padding: 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-layer-2); }
      .pem-install-grid { display: grid; grid-template-columns: minmax(140px, 1.2fr) minmax(110px, .8fr) minmax(180px, 1.4fr) auto; gap: 10px; align-items: end; }
      .pem-install-action { display: flex; align-items: end; }
      .pem-hint { margin: 10px 0 0; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.5; }
      .pem-package-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
      .pem-package-list { display: flex; flex-direction: column; border: 1px solid var(--dsw-alias-border-l1); border-radius: 9px; overflow: hidden; max-height: 380px; overflow-y: auto; }
      .pem-package-row { display: grid; grid-template-columns: minmax(0, 1fr) 130px auto; align-items: center; gap: 10px; padding: 8px 10px; border-bottom: 1px solid var(--dsw-alias-border-l1); font-size: 12px; }
      .pem-package-row:last-child { border-bottom: 0; }
      .pem-package-row:hover { background: var(--dsw-alias-bg-layer-2); }
      .pem-package-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .pem-package-version { color: var(--dsw-alias-label-secondary); }
      .pem-binding-list { display: flex; flex-direction: column; gap: 8px; }
      .pem-binding-row { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; }
      .pem-binding-row:hover { background: var(--dsw-alias-bg-layer-2); }
      .pem-binding-main { min-width: 0; display: flex; flex-direction: column; gap: 4px; }
      .pem-binding-title { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; font-size: 13px; font-weight: 650; }
      .pem-binding-desc { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.45; max-width: 720px; }
      .pem-binding-path { color: var(--dsw-alias-label-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .pem-binding-actions { display: flex; align-items: center; gap: 8px; flex: none; }
      .pem-session-box { margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--dsw-alias-border-l1); }
      .pem-session-list { display: flex; flex-direction: column; gap: 6px; }
      .pem-session-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(100px, .6fr) auto; align-items: center; gap: 10px; font-size: 12px; padding: 6px 0; }
      .pem-select, .pem-input { width: 100%; min-width: 0; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); padding: 7px 9px; font: inherit; font-size: 12px; outline: none; }
      .pem-select:focus, .pem-input:focus { border-color: var(--dsw-alias-brand-primary); box-shadow: 0 0 0 2px color-mix(in srgb, var(--dsw-alias-brand-primary) 18%, transparent); }
      .pem-select { width: auto; max-width: 180px; }
      .pem-input-compact { width: 200px; max-width: 40vw; }
      .pem-field { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
      .pem-field-label { color: var(--dsw-alias-label-secondary); font-size: 11px; }
      .pem-form { display: flex; flex-direction: column; gap: 14px; }
      .pem-btn { appearance: none; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); padding: 7px 11px; font: inherit; font-size: 12px; cursor: pointer; white-space: nowrap; }
      .pem-btn:hover:not(:disabled) { border-color: var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); }
      .pem-btn:disabled { opacity: .55; cursor: default; }
      .pem-btn-primary { border-color: var(--dsw-alias-brand-primary); background: var(--dsw-alias-brand-primary); color: #fff; }
      .pem-btn-primary:hover:not(:disabled) { border-color: var(--dsw-alias-brand-primary); background: var(--dsw-alias-brand-primary); filter: brightness(1.06); }
      .pem-btn-danger { color: var(--dsw-alias-state-error-primary); }
      .pem-btn-small { padding: 4px 8px; font-size: 11px; }
      .pem-icon-btn { appearance: none; border: 0; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 20px; line-height: 1; padding: 2px 6px; border-radius: 6px; cursor: pointer; }
      .pem-icon-btn:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); }
      .pem-pill { display: inline-flex; align-items: center; max-width: 220px; padding: 2px 7px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-base); font-size: 10px; line-height: 1.5; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .pem-pill-ok { color: var(--dsw-alias-state-success-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 35%, var(--dsw-alias-border-l1)); }
      .pem-pill-neutral { color: var(--dsw-alias-label-secondary); }
      .pem-alert { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; margin: 0 0 12px; padding: 9px 11px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 9px; font-size: 12px; line-height: 1.5; }
      .pem-error { color: var(--dsw-alias-state-error-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 35%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 7%, transparent); }
      .pem-warn { color: var(--dsw-alias-state-warn-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 35%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 7%, transparent); }
      .pem-empty { margin: 10px 0; color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .pem-empty-large { display: flex; align-items: center; justify-content: center; min-height: 240px; border: 1px dashed var(--dsw-alias-border-l1); border-radius: 12px; }
      .pem-busy { position: fixed; right: 24px; bottom: 24px; z-index: 1090; display: flex; align-items: center; gap: 8px; padding: 8px 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; background: var(--dsw-alias-bg-overlay); color: var(--dsw-alias-label-secondary); font-size: 12px; box-shadow: 0 6px 24px rgb(0 0 0 / 14%); }
      .pem-spinner { width: 12px; height: 12px; border: 2px solid var(--dsw-alias-border-l2); border-top-color: var(--dsw-alias-brand-primary); border-radius: 50%; animation: pem-spin .8s linear infinite; }
      @keyframes pem-spin { to { transform: rotate(360deg); } }
      .pem-toast { position: fixed; left: 50%; bottom: 28px; transform: translateX(-50%); z-index: 1100; display: flex; align-items: flex-start; gap: 10px; width: max-content; max-width: min(680px, 82vw); max-height: 34vh; padding: 9px 10px 9px 14px; border-radius: 9px; background: var(--dsw-alias-bg-overlay); border: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-primary); font-size: 12px; line-height: 1.5; box-shadow: 0 8px 30px rgb(0 0 0 / 18%); }
      .pem-toast-text { min-width: 0; overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere; }
      .pem-toast-close { appearance: none; border: 0; background: transparent; color: inherit; font-size: 17px; line-height: 1; padding: 0 2px; cursor: pointer; opacity: .7; flex: none; }
      .pem-toast-close:hover { opacity: 1; }
      .pem-toast-ok { border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 45%, var(--dsw-alias-border-l1)); }
      .pem-toast-error { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, var(--dsw-alias-border-l1)); color: var(--dsw-alias-state-error-primary); }
      .pem-modal-backdrop { position: fixed; inset: 0; z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 24px; background: rgb(0 0 0 / 38%); }
      .pem-modal { width: min(560px, 100%); max-height: 86vh; overflow: auto; border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px; background: var(--dsw-alias-bg-overlay); box-shadow: 0 24px 80px rgb(0 0 0 / 28%); }
      .pem-modal-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 16px 18px 10px; }
      .pem-modal-head h2 { margin: 0; font-size: 15px; font-weight: 650; }
      .pem-modal-body { padding: 0 18px 16px; color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.55; }
      .pem-modal-body p { margin: 0 0 12px; color: var(--dsw-alias-label-secondary); }
      .pem-modal-actions { display: flex; justify-content: flex-end; gap: 8px; padding: 12px 18px 16px; border-top: 1px solid var(--dsw-alias-border-l1); }
      .pem-summary { display: grid; gap: 7px; padding: 11px 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 9px; background: var(--dsw-alias-bg-layer-1); }
      .pem-summary > div { display: grid; grid-template-columns: 86px minmax(0, 1fr); gap: 10px; font-size: 12px; }
      .pem-summary span { color: var(--dsw-alias-label-secondary); }
      .pem-summary strong { font-weight: 550; min-width: 0; }
      .pem-break { overflow-wrap: anywhere; }
      @media (max-width: 980px) { .pem-env-layout { grid-template-columns: 1fr; } .pem-install-grid { grid-template-columns: 1fr 1fr; } .pem-install-action { grid-column: 1 / -1; } .pem-binding-row { align-items: flex-start; flex-direction: column; } .pem-binding-actions { width: 100%; flex-wrap: wrap; } }
      @media (max-width: 640px) { .pem-root { padding: 16px 14px 44px; } .pem-header { flex-direction: column; } .pem-header-actions { width: 100%; justify-content: space-between; } .pem-priority { display: none; } .pem-install-grid { grid-template-columns: 1fr; } .pem-package-row { grid-template-columns: minmax(0, 1fr) auto auto; } }
    `

    function PythonIcon({ size }) {
      const edge = typeof size === 'number' && Number.isFinite(size) ? size : 16
      return h('svg', {
        width: edge,
        height: edge,
        viewBox: '0 0 24 24',
        fill: 'none',
        'aria-hidden': 'true',
        style: { display: 'block' },
      },
        h('path', {
          d: 'M12 2.6c-2.1 0-3.5.7-3.5 2.6v2.1h5.1v1.1H7.2c-1.9 0-3.2 1.3-3.2 3.5v2.3c0 2.1 1.2 3.4 3.2 3.4h1.5v-2.2c0-1.9 1.2-3.1 3.1-3.1h3.4c1.8 0 3-1.2 3-3V5.2c0-1.9-1.4-2.6-3.5-2.6H12Zm-2 1.4a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8Z',
          fill: 'currentColor',
          opacity: '.92',
        }),
        h('path', {
          d: 'M12 21.4c2.1 0 3.5-.7 3.5-2.6v-2.1h-5.1v-1.1h6.4c1.9 0 3.2-1.3 3.2-3.5v-2.3c0-2.1-1.2-3.4-3.2-3.4h-1.5v2.2c0 1.9-1.2 3.1-3.1 3.1H8.8c-1.8 0-3 1.2-3 3v2.1c0 1.9 1.4 2.6 3.5 2.6H12Zm2-1.4a.9.9 0 1 1 0-1.8.9.9 0 0 1 0 1.8Z',
          fill: 'currentColor',
          opacity: '.52',
        }),
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'python-env-manager: client dictionaries')
        const t = ctx.locale.bind(NS)
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: 'python-env-manager',
          locale: NS,
        }, () => h(ManagerPage, { t })))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: 'python-env-manager',
          order: 20,
          label: () => t('panel'),
          locale: NS,
        }, PythonIcon))
      },
    }
  },
})