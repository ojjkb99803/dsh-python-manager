# Changelog

## 1.0.1 — 2026-12-31

- Support DSH 0.4 workspaces, which no longer expose `Workspace.path`: read the
  workspace directory from
  `ctx.workspaceRegistry.environments.mainDirectory(workspace.defaultEnvironmentId)`
  and keep the legacy `workspace.path` fallback for older DSH releases.
- Guard path helpers against missing paths (`normalizeKey`, `samePath`,
  `isInside`) so an absent workspace directory can no longer crash shell tool
  resolution with `The "paths[0]" argument must be of type string`.
- Accept `ctx.connection.isTrustedRequest` for route trust checks alongside the
  older `requestRejection` API.
- Write extensionless POSIX shims next to the `.cmd`/`.bat` shims on Windows,
  so `python` and `pip` also resolve to the bound environment in Git Bash and
  other MSYS shells.
- Declare the supported DSH range in `engines.dsh` and add a Node test for the
  path helpers.
