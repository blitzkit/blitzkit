set -e

bun x --bun eslint .

cd packages/website
bun x --bun astro check