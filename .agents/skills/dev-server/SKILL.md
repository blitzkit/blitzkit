---
name: dev-server
description: Start the website dev server and expose it at https://dev.blitzkit.app through the named Cloudflare tunnel. Use when the user asks to start, host or share the dev server.
---

# Dev server

Serve the website locally on port 4321 and route https://dev.blitzkit.app to it through the `blitzkit-dev` Cloudflare tunnel. Don't use a quick tunnel (`cloudflared tunnel --url` without a name); the user wants the fixed domain.

## Context

- Running servers: !`ss -ltnp 2>/dev/null | grep -E ':4321\b' || echo none`
- Tunnels: !`cloudflared tunnel list 2>&1 | grep blitzkit-dev || echo "blitzkit-dev tunnel missing"`

## Steps

1. If port 4321 is already in use by a server you started this session, stop it by its task id. If something else holds the port, tell the user and stop; don't kill it.
2. If the `blitzkit-dev` tunnel is missing, or `~/.cloudflared` has no credentials for it, tell the user and stop. Don't create or log in to anything yourself.
3. Make sure `dev.blitzkit.app` is in `server.allowedHosts` in `packages/website/astro.config.ts`. If it's missing, add it and tell the user.
4. Start the server and the tunnel together as one background command, so stopping the task stops both:

   ```sh
   cd packages/website && (bun x --bun astro dev --host --port 4321 & DEV=$!; trap 'kill $DEV 2>/dev/null' EXIT; cloudflared tunnel run --url http://localhost:4321 blitzkit-dev)
   ```

5. Once the output shows Astro's `ready` line and at least one `Registered tunnel connection`, check `curl -s -o /dev/null -w '%{http_code}' https://dev.blitzkit.app/`. Report the URL and the status code. If it isn't 200, show the relevant output lines instead of claiming it works.
