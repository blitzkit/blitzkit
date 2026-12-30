cd packages/website
bun x --bun astro dev --host --port "$@" &
DEV=$!
trap 'kill $DEV 2>/dev/null' EXIT

if cloudflared tunnel info blitzkit-dev >/dev/null 2>&1; then
  echo "Hosting at https://dev.blitzkit.app"
  cloudflared tunnel run --url "http://localhost:4321" blitzkit-dev
else
  cloudflared tunnel --url "http://localhost:4321"
fi
