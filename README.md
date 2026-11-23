# Python environment manager

Bind a local Miniconda environment to each DSH workspace and skill, then manage
conda environments and pip packages from a dedicated sidebar page.

## What it does

- Lists every conda environment under the detected Miniconda/Anaconda root.
- Lists DSH workspaces and skills discovered from `~/.dsh/skills`,
  `~/.agents/skills`, `~/.agent`, project skill roots, and the bundled skill
  catalog.
- Creates and deletes conda environments.
- Lists, installs, and uninstalls pip packages with a version and an index URL.
- Stores bindings in `$DSH_HOME/python-env-manager/state.json`; no skill or
  workspace file is modified.
- Applies the binding automatically: a skill binding wins over a workspace
  binding, and no binding preserves DSH's default Python behavior.

## How the binding reaches Python

Two host-side mechanisms are used, neither of which asks the model to choose an
interpreter:

1. **Python shims on `PATH`.** The plugin adds a small shim directory containing
   `python`, `python3`, `pip`, and `pip3`. Each tool call receives trusted
   `DSH_PYTHON_*` values through the shell-environment registry. The shim reads
   those values and executes the bound interpreter; without a binding it
   delegates to the interpreter that was previously first on `PATH`.
2. **`load_workspace_dependencies` result rewrite.** When a skill asks DSH for
   its bundled Python, the result is replaced with the bound environment's
   interpreter, site-packages directory, and installed distributions.

The active skill is derived from the session log (the last successful `skill`
tool call), not from a model instruction. Workspace resolution uses the
session's current working directory.

## Package changes need confirmation

The page's install and uninstall flows first create a short-lived confirmation
token and show a dialog containing the environment, package, version, and index
URL. Only a second request with that token executes pip. In addition, a shell
command such as `pip install ...` or `python -m pip install ...` in a bound
session is held by the tool approval gate with the same four facts in the
reason.

## Configuration

The bundle row accepts optional fields:

```yaml
- id: python-env-manager
  name: '@local/dsh-python-env-manager'
  config:
    condaPath: D:\program\miniconda3\Scripts\conda.exe
    defaultIndexUrl: https://pypi.tuna.tsinghua.edu.cn/simple
    statePath: C:\Users\me\.dsh\python-env-manager\state.json
    shimDir: C:\Users\me\.dsh\python-env-manager\shim
    skillRoots:
      - D:\shared-skills
```

Without `condaPath`, the plugin checks `CONDA_EXE`, `CONDA_PREFIX`, `PATH`, and
common Miniconda/Anaconda installation directories.

## Limitations

- conda is managed on the Host machine; a remote or container-only filesystem is
  not supported by this first version.
- Skill bindings follow the last successfully loaded skill in a session. A
  session that has not loaded a skill falls back to its workspace binding.
- The shell-command approval guard recognizes common `pip`/`conda` install and
  uninstall forms. The manager page is the authoritative structured flow.
- The plugin does not create a second Python runtime; it selects an existing
  conda environment.