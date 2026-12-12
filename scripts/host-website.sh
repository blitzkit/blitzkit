cd packages/website
bun x --bun astro dev --host --port "$@" &
DEV=$!
trap 'kill $DEV 2>/dev/null' EXIT
cloudflared tunnel --url "http://localhost:4321"
