# @onewhoknows/scripts


![Coverage](vitest/badge.svg)


Library of helpful build, typecheck, test, reinstall, and git scripts


## Scripts
- **Git Script:**
    - `scripts commit --steps typecheck,build,test:build -- "fix: the bug"`
        - On `git push`, Cloudflare Workers realizes this and deploys our application, but what if we have some scripts to run (e.g., ensure no type errors, run unit tests) before the git push?
        - `scripts commit` does an `npm run` for each of the comma seperated scripts and then if they all pass does a `git add`, `git commit` and `git push`
        - See "Example `package.json` for a Cloudflare Workers Project" below to see the `npm run build` script that runs in the cloud, giving us local insurance (`scripts commit`) and cloud insurance (`npm run build`)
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
        - Create types specific to Cloudflare Workers, create types specific to project and error if there are any type errors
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
    - `scripts test:badge`
        - Use `vitest/coverage.json` to write `vitest/badge.svg` that can be used in a `README.md` w/ `![Coverage](vitest/badge.svg)`
- **Library Scripts:**
    - Helpful when developing libraries to place on [GitHub](https://github.com/) and/or [NPM](http://npmjs.com/)
    - `scripts lib:typecheck`
        - Runs: `tsc --noEmit`
        - Lets us know that there are no type errors in our library
    - `scripts lib:build:types`
        - Runs: `tsc --noEmit false --emitDeclarationOnly --outDir dist --rootDir src`
        - Builds `types` w/ `tsc` 
    - `scripts lib:build:js src/index.ts src/bin.ts`
        - Runs: `esbuild src/index.ts src/bin.ts --bundle --platform=node --format=esm --outdir=dist --packages=external`
        - Builds `js` w/ `esbuild`
        - In the script after `lib:build:js` place each of the files that will be the output files, so in the example above, in the output directory there will be an `index.js` and a `bin.js`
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
        "test:dev": "scripts test:dev",
        "test:build": "scripts test:build",
        "test:badge": "scripts test:badge",
        "typecheck": "scripts lib:typecheck",
        "commit": "scripts commit --steps typecheck,build,test:badge",
        "build": "scripts lib:build src/index.ts && scripts test:build"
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
        "dev": "directives && cf dev",
        "deploy": "scripts cf:deploy",
        "test:dev": "scripts test:dev",
        "test:build": "scripts test:build",
        "test:badge": "scripts test:badge",
        "typecheck": "scripts lib:typecheck",
        "commit": "scripts commit --steps typecheck,build,test:badge",
        "build": "directives && npm run typecheck && scripts test:build && cf build"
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
