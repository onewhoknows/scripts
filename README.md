# @onewhoknows/scripts

![Coverage](vitest/badge.svg)

Library of helpful build, typecheck, test, reinstall, and commit scripts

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
scripts cf:align                      # align the node and npm version w/ Cloudflare Workers w/ volta
```


### Tests

```bash
scripts test:dev                      # vitest run — fast, no coverage
scripts test:build                    # vitest run --coverage — enforces thresholds, writes vitest/coverage.json
scripts test:badge                    # writes vitest/badge.svg from vitest/coverage.json
```


### Reinstall

```bash
scripts reinstall                     # cf:align + remove node_modules + package-lock.json + npm cache clean install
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


## If `volta` is not installed locally (required for `scripts cf:align`) then:
- `curl https://get.volta.sh | bash`
- `open ~/.bashrc`
- Add to the `~/.bashrc` and `~/.zshrc` file:
    ```txt
    export VOLTA_HOME="$HOME/.volta"
    export PATH="$VOLTA_HOME/bin:$PATH"
    ```
- Save `~/.bashrc` file
- Try again in new bash terminal


## Fix `Error: Command failed: git push`
1. `ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519_new -C "<your first name>-laptop"`
1. Leave the passphrase empty
1. `cat ~/.ssh/id_ed25519_new.pub`
1. Copy the key
1. https://github.com/settings/keys
1. New SSH key
1. Title: `<your first name>-laptop`
1. Key Type: `Authentication key`
1. Key: `<paste the key here>`
1. Download VsCode Plugin `Remote SSH`
1. `codium ~/.ssh/config` (VsCodium) or `code ~/.ssh/config` (VsCode)
1. Append this to the file:
  ```txt
  Host github.com
    IdentityFile ~/.ssh/id_ed25519_new
    IdentitiesOnly yes
  ```
1. Save file
1. Test it
    - `ssh -T git@github.com`
    - `Hi <github_username>! You've successfully authenticated, but GitHub does not provide shell access.`
1. On first deploy an additional flow may happen w/ a pass code, on subsequent deploy's this won't happen


## Testing

```bash
npm run test:dev      # vitest run (fast, no coverage)
npm run test:build    # vitest run --coverage (enforces 100%)
npm run test:badge    # regenerate vitest/badge.svg
```

Coverage is enforced at 100% for lines, functions, branches, and statements.

## License

MIT
