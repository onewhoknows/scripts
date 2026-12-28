# @onewhoknows/scripts


![Coverage](vitest/badge.svg)


Collection of helpful Git, TypeScript, Cloudflare, Vitest, build and reinstall scripts


## Scripts
- **Important:**
    - To run `scripts` in the terminal, the prefix `npx` is needed, so npm knows to look inside node_modules/.bin, example:
        - `npx scripts test:build`
    - To run scripts in the package.json, the `npx` prefix is not needed b/c here, npm automatically adds node_modules/.bin to the PATH, example:
        ```json
        {
            "scripts": {
                "git:push": "npm run build && scripts git:push",
            }
        }
        ```
- **Git Script:**
    - `scripts git:push -- "feat: the sauce"`
        - Does a `git add -A`, `git commit -m` and `git push`
        - Example `package.json` > `scripts`:
            - `"git:push": "npm run build && scripts git:push"`
- **Cloudflare Scripts:**
    - Helpful when developing code that will run on [Cloudflare Workers](https://www.cloudflare.com/products/workers/)
    - `scripts cf:align`
        - Runs: `volta install node@24.22.1 && volta install npm@10.9.2`
        - Cloudflare Workers currently reports `node@24.22.1 npm@10.9.2` in its deployment logs
        - We explicitly use the same versions as Cloudflare to minimize differences in lockfile generation and dependency resolution between local and prod
        - Cloudflare uses `npm ci` during deployment. Unlike `npm install`, `npm ci`:
            - Removes the existing `node_modules` before installing
            - Installs dependencies according to `package-lock.json`
            - Does not update or regenerate `package-lock.json`
            - If our local npm version is higher than the Cloudflare Workers version, then there is a chance that the `package-lock.json` we generated locally, won't work in prod
    - `scripts cf:deploy`
        - Runs: `cf deploy --prebuilt`
        - Deploy command to run within Cloudflare Worker
        - A build has already been done at this point so the `--prebuilt` flag avoids doing a build again
    - `scripts cf:typecheck`
        - Runs: `cf workers types && tsc`
        - `cf workers types` generates the Cloudflare Workers types (`worker-configuration.d.ts` / `.cloudflare/types`) so `env` and other Workers globals are typed
        - `tsc` then typechecks the project using its own `tsconfig.json` (which has `noEmit: true`) — plain `--noEmit` semantics, no declaration emit
- **Reinstall Script:**
    - `scripts reinstall`
        - Runs `cf:align + remove node_modules + package-lock.json + npm cache clean install`
        - Align node and npm version w/ Cloudflare Workers, Removes node modules, Remove package-lock.json, clears npm cache and then does an npm install
- **Testing Scripts:**
    - `scripts test:dev`
        - Runs: `vitest run --config vitest/vitest.config.ts`
        - Run unit tests once
        - Provides coverage info in terminal but does not write coverage reports to a file
    - `scripts test:build`
        - Runs: `vitest run --coverage --config vitest/vitest.config.ts`
        - Run unit tests once
        - Provides coverage info in terminal and write coverage reports to `vitest/coverage.json`
        - Uses `vitest/coverage.json` to write `vitest/badge.svg` that can be used in a `README.md` w/ `![Coverage](vitest/badge.svg)`
- **Library Scripts:**
    - Helpful when developing libraries to place on [GitHub](https://github.com/) and/or [NPM](http://npmjs.com/)
    - `scripts lib:build:types`
        - Runs: `tsc --noEmit false --emitDeclarationOnly --outDir dist --rootDir src`
        - Builds `types` w/ `tsc` 
    - `scripts lib:typecheck`
        - Runs: `tsc --noEmit false --declaration --emitDeclarationOnly --outDir <tmpdir> --rootDir src`
        - esbuild parses TypeScript and strips out type annotations to produce runnable `.js`, without doing type checking. tsc runs with `--emitDeclarationOnly`, which tells it not to emit .js files and instead generate `.d.ts` files describing your library's external API.
        - Writes declarations to a temp dir (`os.tmpdir()`), then deletes it in a `finally` block — no artifacts left in the repo, so it's still a "no emit" check from the project's perspective
        - This is the authoritative typecheck for a library: if `scripts lib:build:types` would fail, this fails too
    - `scripts lib:build:js src/index.ts src/bin.ts`
        - Runs: `esbuild src/index.ts src/bin.ts --bundle --platform=node --format=esm --outdir=dist --packages=external`
        - Builds `js` w/ `esbuild`
        - esbuild parses TypeScript and strips out type annotations to produce runnable `.js`, without doing type checking. tsc runs with `--emitDeclarationOnly`, which tells it not to emit .js files and instead generate .d.ts files describing your library's external API.
        - In the script after `lib:build:js`, provide each of the files that will be the output files, so in the example above, in the output directory there will be an `index.js` and a `bin.js`
        - `--packages=external`
            - When esbuild builds a file, it walks every import statement it finds and decides one of two things for each:
                1. Bundle it — pull the imported code into the output file. Now the output has no import line; it has the imported code inlined.
                1. Externalize it — leave the import line in the output untouched. The consumer's runtime (or bundler) will resolve it later from their own node_modules.
            - `--packages=external` tells esbuild:
                - For any import whose specifier is a package name, always pick option 2 (externalize)
                - Only bundle relative-path imports
    - `scripts lib:build src/index.ts src/bin.ts`
        - Runs: `scripts lib:build:js && scripts lib:build:types`
        - Builds `js` w/ `esbuild` and then builds `types` w/ `tsc` 
        - In the script after `lib:build` place each of the files that will be the output files, so in the example above, in the output directory there will be an `index.js` and a `bin.js`
    - `scripts lib:pack`
        - Runs: `npm pack --dry-run` (plus any forwarded flags) to preview the files that'd be sent to npm during an `npm publish`


## Peer dependencies
- All **optional**
- The scripts look for these in the project's `node_modules`
- Install only what you use
    | Peer | Used by |
    |---|---|
    | `esbuild` | `lib:build`, `lib:build:js` |
    | `typescript` | `lib:build:types`, `lib:typecheck`, `cf:typecheck` |
    | `vitest` | `test:dev`, `test:build` |
    | `@vitest/coverage-v8` | `test:build` |


## Example `package.json` for a:
- **Library Project:**
    ```json
    {
      "scripts": {
        "prepublishOnly": "npm run build",
        "lib:pack": "npm run build && scripts lib:pack",
        "git:push": "npm run build && scripts git:push",
        "build": "npm run lib:build && scripts test:build",
        "lib:build": "scripts lib:build src/index.ts src/plugin.ts src/bin.ts"
      },
      "devDependencies": {
        "@onewhoknows/scripts": "^1.0.0",
        "@vitest/coverage-v8": "^5.0.0",
        "esbuild": "^0.28.0",
        "typescript": "^7.0.0",
        "vitest": "^5.0.0"
      }
    }
    ```
- **Cloudflare Workers Project:**
    ```json
    {
      "scripts": {
        "deploy": "scripts cf:deploy",
        "dev": "build-directives && cf dev",
        "git:push": "npm run build && scripts git:push",
        "build": "build-directives && scripts cf:typecheck && scripts test:build && cf build"
      },
      "devDependencies": {
        "@cloudflare/vite-plugin": "^2.0.0",
        "@onewhoknows/directives": "^1.0.0",
        "@onewhoknows/dom": "^1.0.0",
        "@onewhoknows/scripts": "^1.0.0",
        "@vitest/coverage-v8": "^5.0.0",
        "cf": "^1.0.0",
        "hono": "^5.0.0",
        "jsdom": "^31.0.0",
        "typescript": "^7.0.0",
        "vite": "^8.0.0",
        "vite-ssr-components": "^0.9.0",
        "vitest": "^5.0.0"
      }
    }
    ```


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


## Install
- npm: `npm install @onewhoknows/scripts`
- pnpm: `pnpm add @onewhoknows/scripts`
- yarn: `yarn add @onewhoknows/scripts`
- bun: `bun add @onewhoknows/scripts`
- deno: `deno add npm:@onewhoknows/scripts`


## License
- MIT
