# `cf:align`
- Cloudflare Workers currently reports `node@24.22.1 npm@10.9.2` in its deployment logs
- To verify the version Cloudflare is using, look for the following line in the deployment logs: `Detected the following tools from environment: npm@10.9.2, nodejs@24.22.1`
- We explicitly use the same versions as Cloudflare to minimize differences in lockfile generation and dependency resolution between local and prod
    - Cloudflare uses `npm ci` during deployment. Unlike `npm install`, `npm ci`:
      - Removes the existing `node_modules` before installing
      - Installs dependencies according to `package-lock.json`
      - Does not update or regenerate `package-lock.json`
- If Cloudflare changes its version(s), update `scripts cf:align` to align
