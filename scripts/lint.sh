cd packages/website
bun x --bun astro sync
# TODO: @astrojs/ts-content-mapper is experimental; revisit once Astro stabilizes it. It replaces `astro check`, which doesn't support TypeScript 7 and is being deprecated
bun x tsc --noEmit --runExternalCode
