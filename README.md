# @onewhoknows/scripts

![Coverage](vitest/badge.svg)

Library of helpful build, typecheck, test, and commit scripts

## Commands

### Library

```bash
scripts lib:build src/index.ts        # lib:build:js + lib:build:types
scripts lib:build:js src/index.ts     # esbuild → dist/ (bundle, esm, node, external: vite)
scripts lib:build:types               # tsc → dist/ (declarations only, outDir: dist, rootDir: src)
scripts lib:typecheck                 # tsc --noEmit
```

### Cloudflare

```bash
scripts cf:deploy                     # cf deploy --prebuilt
scripts cf:typecheck                  # cf workers types && tsc
```

### Tests

```bash
scripts test:dev                      # vitest run — fast, no coverage
scripts test:build                    # vitest run --coverage — enforces thresholds, writes vitest/coverage.json
scripts test:badge                    # writes vitest/badge.svg from vitest/coverage.json
```

### Commit

```bash
scripts commit --steps typecheck,build -- "fix: handle empty directives"
```

Runs each step via `npm run <step>`, then `git add -A && git commit && git push`. Prints the commit hash at the end — paste it into a consumer's `package.json`:

```json
"@onewhoknows/dom": "github:onewhoknows/dom#<hash>"
```

`--steps` is **required**. Order varies per package — libraries usually do `typecheck,build`, websites do `build,typecheck`.

## Example — library package

```json
{
  "scripts": {
    "test:dev": "scripts test:dev",
    "test:build": "scripts test:build",
    "test:badge": "scripts test:badge",
    "typecheck": "scripts lib:typecheck",
    "commit": "scripts commit --steps typecheck,build,test:badge",
    "build": "scripts lib:build src/index.ts && scripts test:build"
  },
  "devDependencies": {
    "@onewhoknows/scripts": "github:onewhoknows/scripts#<hash>",
    "@vitest/coverage-v8": "^5.0.0",
    "esbuild": "^0.28.0",
    "jsdom": "^31.0.0",
    "typescript": "^7.0.0",
    "vitest": "^5.0.0"
  }
}
```

`build` includes `test:build`, so the coverage summary exists before `test:badge` runs at the end of `commit`.

## Peer dependencies

All **optional**. The commands look for these in your project's `node_modules` — install only what you use.

| Peer | Used by |
|---|---|
| `esbuild` | `lib:build`, `lib:build:js` |
| `typescript` | `lib:build:types`, `lib:typecheck`, `cf:typecheck` |
| `vitest` | `test:dev`, `test:build` |
| `@vitest/coverage-v8` | `test:build` |

A package that only uses `cf:*` doesn't need any of them.

## Testing

```bash
npm run test:dev      # vitest run (fast, no coverage)
npm run test:build    # vitest run --coverage (enforces 100%)
npm run test:badge    # regenerate vitest/badge.svg
```

Coverage is enforced at 100% for lines, functions, branches, and statements.

## License

MIT
