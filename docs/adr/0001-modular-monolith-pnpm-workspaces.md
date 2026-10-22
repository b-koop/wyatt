# 0001 – Modular monolith in pnpm workspaces

Status: Proposed · 2026-10-22

## Context
Wyatt covers 16+ business areas (see `e2e/features/`). We want one deployable for simplicity, but each area must be isolated enough to understand, test and change on its own, and the business logic must be runnable without the web app.

## Decision
- Build an **isolated (modular) monolith**: one deployable app, many domain modules.
- Use **pnpm workspaces** (`pnpm-workspace.yaml`). Each module, the platform kernel, the service composition root and the UI kit is its own package (`@wyatt/*`) with its own `package.json`. Internal dependencies use the `workspace:*` protocol.
- pnpm's isolated `node_modules` means a package can only import what it declares. Combined with `package.json#exports`, this makes both undeclared dependencies and deep imports fail at resolution time.
- Packages are **source-only TypeScript** (no per-package build). `apps/web` compiles them through `transpilePackages`; tests run them directly.
- The pnpm version is pinned in `package.json#packageManager`. pnpm 12 runs dependency install scripts only when listed under `allowBuilds` in `pnpm-workspace.yaml`; review additions there like any other dependency change.
- **Turborepo is deferred.** With one app and source-only packages, its main benefit (cached per-package build/lint/test) is small. Add it when CI time or package count makes it worth it; it needs only a `turbo.json`, and the layout does not change. (`pnpm -r` / `--filter` cover running scripts across packages until then.)

## Consequences
- Boundaries are visible in the file tree and in dependency declarations, and both deep imports and undeclared dependencies fail to resolve.
- Some tools expect hoisted dependencies; if one breaks, prefer declaring the dependency in the package that needs it over `public-hoist-pattern`.
- Slightly more ceremony per module (a `package.json`, `tsconfig.json`). A generator script (`pnpm new:module <name>`) keeps that cheap.
