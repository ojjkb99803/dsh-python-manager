# Python environment manager

This bundle adds **Python environments** to the sidebar. It manages local
Miniconda environments and binds them to DSH workspaces and skills.

## Page

The page has three tabs:

- **Environments** — every conda environment, its Python version, and its pip
  packages. Create or delete an environment; install a package with an optional
  version and index URL; uninstall a package.
- **Workspaces** — one environment per workspace. The binding applies to every
  session whose working directory is that workspace.
- **Skills** — one environment per skill. A skill binding wins over the
  workspace binding. Skills are discovered from `~/.dsh/skills`,
  `~/.agents/skills`, `~/.agent`, each workspace's project skill roots, and the
  bundled skill catalog.

## Binding priority

1. The environment bound to the skill most recently loaded in the session.
2. The environment bound to the session's workspace.
3. DSH's default Python strategy (unchanged).

Bindings are stored in `$DSH_HOME/python-env-manager/state.json`; no skill file
or workspace file is edited.

## Confirmation

Installing or uninstalling a package opens a confirmation dialog that names the
environment, package, version, and index URL. The server only executes the
operation after receiving the short-lived token created by that dialog. A shell
`pip install`/`pip uninstall` in a bound session also passes through the tool
approval gate with the same facts.

## Notes

- The plugin detects conda from `CONDA_EXE`, `CONDA_PREFIX`, `PATH`, and common
  Miniconda/Anaconda directories. Set `condaPath` in the bundle row config when
  detection needs help.
- The shim delegates to the interpreter previously first on `PATH` when no
  binding applies, so unbound sessions keep their existing behavior.
- The manager page and the host API are owner-only; every API request passes the
  composition's connection trust check.