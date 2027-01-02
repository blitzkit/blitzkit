# BlitzKit

Read `README.md` for setup and running: the dev server starts with `scripts/dev-website.sh`. `scripts/host-website.sh` also exposes it through a Cloudflare quick tunnel (needs `cloudflared`).

## Tooling

- Use Bun only: `bun`, `bun x`, `bun run`. Never `npm`, `npx`, `node`, `yarn` or `pnpm`.
- Format with `bun x prettier --write <files>`.
- Before implementing something standardized (a hash, a codec, a file format, a well-known algorithm), check npm for an existing library and use it instead of writing it by hand. Check Bun's built-ins too, but make sure they implement the exact variant needed (Bun's `sha3-512` is not the original Keccak-512).

## Workflows

- Never use `continue-on-error` in a GitHub workflow: a real error must stop the run. When a failure is expected and survivable, handle it gracefully in the script or code the step runs, and let everything else throw.

## Manglers

- When an edit changes a mangler's output, bump its `version` in the same change. This includes edits to code it shares with others (helpers in `packages/core`, protos, a library update): bump every mangler whose output changes.

## Git

- Always run `scripts/setup.sh` right after switching branches.
- Never commit or push, unless the maintainer explicitly asks you to push. Then commit the current changes and push them.
- Never stage (`git add`, `git mv`, ...) unless the maintainer asks for it. The exceptions, which must always be staged: deletions (`git rm`, `git add` on a removed path) right after deleting a file, and `bun.lock`, `AGENTS.md`, `.claude/` and `.agents/` whenever they change.
- Move files with plain `mv`, not `git mv`, then always stage the removal of the old path (`git add <old path>`). Leave the new path unstaged.

## Migration

The `data-driven` branch is migrating off the old system (Radix Themes, the `Duel` store, `PageWrapper`, ...) onto the new components and stores (`Tankopedia`, `Soapstone` stores, `components/Button`, ...). Leftover references to the old system are expected bugs: when something is undefined or a module is missing, look for its replacement in neighboring migrated code rather than restoring the old one.

Pages that are not migrated yet are named `_index.astro` so Astro skips them. Migrating one renames it to `index.astro`.

## Layout

- Components live flat at `src/components/Name/index.tsx` with `index.module.css` beside it. No flat `Name.tsx` files and no nested `components/Parent/components/Child` folders: a sub-component becomes its own top-level folder prefixed with its feature, e.g. `MixerScene/components/Model.tsx` becomes `components/MixerModel/index.tsx`.
- Since `components/` is flat, related components share a name prefix so they sort together: a variant of an existing kind takes that kind as its prefix (`TankCardSkeleton` next to `TankCard`), a part of a feature takes the feature (`TankopediaSimilarTankCard`).
- A component made for one tool, page or feature is always prefixed with it, however generic it sounds: a battle count only the tech tree uses is `TechTreeBattleCount`, not `BattleCount`. Unprefixed names are only for components that really are shared across features.
- Pages keep their styles in `_index.module.css` next to `_index.tsx`.
- Constant configuration (tables, presets, tuning values) lives in `src/config/name.ts`, and every value exported from it is named in `SCREAMING_SNAKE_CASE` (`TOOLS`, `DEFAULT_EQUALIZER`). Config files hold only data: helper functions that read or derive from it go elsewhere (`src/core`), importing the config.
- When something is configured by constants (distances, intensities, counts, colors, durations, prop presets), put them in `src/config` from the start, even if only one file reads them. Don't leave a block of tuning `const`s at the top of a component, hook or `src/core` module; that file imports them and keeps only the logic and the values it derives.
- Hooks live in `src/hooks/useName.ts` (`.tsx` if they render JSX), one hook per file named after it, never inside a component's folder.

## Removing things

- When you remove a usage of anything (a component, function, hook, type, config constant, CSS class, string in `en.json`, asset, dependency, ...), search the whole repository for other usages. If that was the last one, delete the source too, in the same change.
- Repeat for whatever the deleted source itself used, until nothing newly orphaned is left.
- Usages in pages that are not migrated yet (`_index.astro`, `_index.tsx`) still count, and so do names built at runtime (`strings[key]`, `styles[name]`). Fields and enum values that model an outside source (see "Recreating things") stay even when nothing reads them.

## Recreating things

When recreating anything that exists elsewhere (a game system or screen, a file format, a protocol, an algorithm, another site's or app's feature), write a partial implementation of the real thing, not the smallest code that produces today's output. We will get close to the original eventually, so build toward it.

- Model the source fully, implement partially. Types and enums cover every field and value we know about, even ones nothing reads yet. Only the behavior is partial.
- Parse into general structures, then derive. Read the source into a faithful model in `packages/core` and build the feature from that model. Don't pick out the one field a page needs at the point of use.
- Mirror the original's structure and names. If it has a resolver, a registry or a pipeline stage, so does the recreation, named after the original's concept, so the next feature extends it instead of being bolted on beside it.
- Leave gaps visible. Unhandled cases are explicit: a `switch` over the known values whose unported ones throw or are marked `// TODO: port <what>`. Never silently collapse them into a default that looks right.
- No function soup. A set of narrowly scoped functions that only make sense for one caller (`getAvatarCategoryForGalleryPage`) means the model is missing. Add the model.
- Before writing code for a new system, write down the original's full shape (inputs, states, outputs) and say which parts this change implements and which it leaves out.

## TypeScript

- When an `if`/`else if` chain checks one value against several candidates (`x === "a"`, `x === b`, ...), use a `switch` on that value instead. Inside a loop, end each case with `continue`, and put the checks a `switch` can't express (`startsWith`, ranges, ...) as an `if` after it, not in `default`.
- Before writing a type for a game file, search the repository for the file's path (like `Data/regions_publish.yaml`) to find a type that already describes it, and extend that one instead. Game file types live in `packages/core/src/types`, named after the file (`regionsPublishYaml.ts`), with the file's path in a comment on top.
- No return type annotations. Put `satisfies Type` on the returned expression instead.
- Types flow from declarations into code, never back out of it. Don't recover a type from our own function (`ReturnType<typeof f>`, `Parameters<typeof f>`); declare it, and have the function and its callers both name it. A shape that recurs across functions gets one generic type (`Lookup<Key, Value>`). Outside APIs are exempt (`ReturnType<typeof setTimeout>`).
- Don't alias a type that is already a short expression (`type ParticleEffect = ComponentOf<"ParticleEffectComponent">`). Write the expression where it is used.
- Wrap functions defined inside React components in `useCallback`.
- Never return a hook call directly (`return useMemo(...)`, `return useCallback(...)`, `return useFullscreenElement() !== null`). Hooks are sacred: assign the result to a named `const` first, then return that.
- Never inline a complex type (a union of object shapes, etc.) in a signature; name it as an interface or type.
- An object that only maps keys to values is a `Map`, not an object literal, especially when some keys can miss. Check a possible miss with `has()` before `get()!`, never by comparing `get()` to `undefined`. A `Partial<Record<...>>` type on a constant usually means it should be a `Map`.
- Composed string keys (React `key`s, cache keys, `Map` keys, ...) are kebab-case, in React and everywhere else: words and parts are both joined with `-` (``key={`${region}-${id}`}``, `` `camouflage-color-${path}` ``), never camelCase and never `:`, `,` or another separator.
- Never use `useId` or any other arbitrary ID generator (`uniqueId`, `nanoid`, `crypto.randomUUID()`, a counter, ...). Derive IDs and keys from the data they identify, or restructure so no ID is needed.
- Check for `null` or `undefined` explicitly with `=== null` / `=== undefined` (or `!==`), never by truthiness (`!value`, `if (value)`).
- "Optional" and "no value" are different things. `undefined` means optional, something the caller may leave out, and is written `name?: Type`. `null` means there is deliberately no value (nothing selected, nothing loaded), and is written `name: Type | null`, so it always has to be passed. Never write `name: Type | undefined` or pass `undefined` to mean "none".
- To check whether a key exists in an object, test it with `in` before reading it (`if (!(key in object)) throw ...; const value = object[key];`). Never read the value first and then check it for `undefined`.
- Use an `enum` instead of a union of string literals (`"page" | "dialog"`) whenever the values can be enumerated. Leave its members bare (`BaseStuff,`), numbered by default, even when they are stored or passed around as strings. Give them string values (`Page = "page"`) only when a value is used as a key to look something up by name, like a data attribute CSS selects on or a key into `en.json` strings, and explicit numbers only when they mirror a fixed outside value (a wire format, a client enum).
- In object literals, `...spread` entries come first, each on its own line, followed by a blank line, then the custom entries. A single-line object with a spread becomes multi-line.
- Don't copy an object's fields into separate variables one by one (`let address = baseApp.address; let port = baseApp.port;`). Keep the object and read (or update) its fields where they are used. Destructuring an existing value is the same copy and isn't allowed either (`const { tank, gun } = mounted;`): read `mounted.tank`. Destructure only what the right-hand side produces, like a function call (`const { cells, rows } = layoutModuleTree(tank);`). `Astro.props` is exempt.
- When an object literal's values are long expressions, compute them first into `const`s named after their keys, then build the object with shorthand (`{ name, color, tanks: [] }`). Short values stay inline.
- Always hoist values that take work to compute (a function call, math, a lookup, like `"A".charCodeAt(0)` or `1 - SCROLL_ZONE`) and don't change between iterations or calls out of loops and repeatedly called functions into a `const` above them. No exceptions. Plain literals (strings, numbers, selectors like `"[data-row]"`) cost nothing and stay inline.
- Avoid IIFEs (`(() => { ... })()`, `(async () => { ... })()`). Give the body a named function and call it instead, even if it has only one caller.
- Write object methods with method shorthand (`name() {}`), not as arrow-function properties (`name: () => {}`), unless the arrow is needed to keep the enclosing `this`.
- Avoid large ternaries. When a ternary spans several lines or its branches are long expressions (calls with arguments, nested conditions), declare the value with its default and assign it in an `if`/`else` instead. Short ternaries that fit on one line or two stay.
- When branches end in the same call or `return` and differ only in a value, don't repeat it per branch. Declare the value with `let` and its default, change it in the `if`, and write the call once after it (`let path = dense; if (missing) path = standard; return await read(path);`).
- Use `lodash-es` helpers over hand-rolled equivalents: `times(n, fn)` instead of `Array.from({ length: n }, (_, i) => ...)`, `range`, `sum`, `chunk` and so on.
- Write infinite loops as `while (true)`, never `for (;;)`.
- Write powers of 2 as `2 ** x` (`2 ** 12`, not `4096`).
- Write bit flags in binary (`0b0001000`), never hex (`0x0008`). Pad the members of one flags enum to the same width.
- Load data that doesn't depend on a function's arguments once, at module scope with top-level `await` (`const tanks = await api.tanks();`), not inside the handler, component or `getStaticPaths` that reads it. Only `getStaticPaths` in `.astro` frontmatter keeps its own calls, since it can't see module scope.
- Don't redeclare a value under another name (`const season = CURRENT_SEASON;`). Use the original where it's needed.
- Use relative path strings as they are (`"../../temp/x.dat"`). File APIs already resolve them against the working directory, so don't wrap them in `resolve(process.cwd(), ...)`.
- Don't put a keyword expression (`await`, `new`, `typeof`, `yield`, ...) inside a function call's arguments (`f(await g())`, `f(new X())`). Compute it into a `const` first, then pass that.
- Avoid `try`/`catch`. Let errors propagate so they stay visible to the user and fail the build when they happen there. Catch only a failure that is expected and survivable, and handle it specifically; never catch just to log and move on.
- Assert data that is known to be present with `!` instead of `?.` or `?? 0`; crashing beats silently showing a plausible wrong value. Keep `?.` only where absence is real logic: `optional` proto fields (check the `.proto`), optional script effect fields, and lookups that can legitimately miss.
- When a `switch` throws on values none of its `case`s handle, put the `throw` in its `default` case, never after the `switch`.
- In a `switch`, if one `case` body is wrapped in `{ }`, wrap every `case` body of that `switch` in `{ }`.
- Separate groups of statements with a blank line: a run of variable declarations, a run of function calls and a run of assignments are each their own block. Split a long run of declarations further into groups of related values (inputs, derived flags, lookups, ...) with a blank line between them. Keywords (`if`, `for`, `while`, `switch`, `return`, `continue`, `break`, `throw`) get a blank line before them unless they open their block.
- An `if` whose body ends up on its own line (including when the formatter wraps the condition) gets curly braces. Only a body on the same line as the `if` stays brace-less.
- Default to no comments. Comment only what is really not obvious, where a reader would otherwise get it wrong: a reverse-engineered quirk, a mapping to a client enum, a surprising ordering. No comments that describe a field, restate a name or a type, or paraphrase the code. If unsure, leave it out and explain in chat instead. This applies to every file type (TS, CSS, Astro, protos).
- Single-line comments use `//`, never `/** */`. Keep `/** */` for multi-line doc comments.

## JSX

- Always destructure props (`function X({ a, b }: Props)`, `const { a, b } = Astro.props`) instead of reading `props.a` or `Astro.props.a`. Keep the whole `props` object only where destructuring loses type narrowing, as with union-based props narrowed by a discriminant.
- Destructure props only one level deep in the signature, never a prop's own fields (`{ mounted: { tank, gun } }: Props`). Take the prop whole and read its fields where they are used (`mounted.tank`). Pass such an object as one prop rather than having the props interface extend its type and spreading it in.
- A value in a component that is used once, isn't memoized and is short to write goes straight into the JSX instead of a `const` declared above it.
- An icon and its text go on separate lines, never `<Icon /> {label}` on one line. Spacing comes from the parent's flex `gap`, not a literal space:

  ```tsx
  <Icon />;
  {
    label;
  }
  ```

- In menu-like items (ContextMenu, DropdownMenu, Select and similar), the icon goes after the text. `ItemIndicator` stays in the left gutter.
- Don't add `aria-label` (or replacements like `aria-labelledby`) for now.
- Don't fake accessibility. Placeholder attributes that only satisfy a linter (`alt=""`, a `role` or `aria-*` picked without knowing it is right) are worse than none. If you don't know how to make something accessible properly, leave it out.
- In React Three Fiber, set vector props (`position`, `rotation`, `scale`, ...) as a whole array with zeros on the other axes (`rotation={[0, angle, 0]}`), not through dash-case sub-props (`rotation-y={angle}`).

## CSS

- Constant CSS goes in the CSS module, never in `style={{ }}`. Only runtime values (measured sizes, user settings) go inline; split an element's constant and dynamic styles between the two. Presentational props like `width="1em"` on icons are CSS too.
- Lengths come from the `--space-N` scale (`--space-1` is 2px, each step doubles), combined with `calc()` for in-between sizes, never raw values (`2px`, `0.5rem`). Raw lengths are for the rare case the scale can't express, like a large fixed size.
- Toggle state and variants with data attributes (`data-split={bool}` with `.x[data-split="true"]`), never conditional modifier classes.
- CSS module classes are kebab-case, accessed as `styles["tank-image"]`. PascalCase is only for Radix part names in composed components.
- Containers own the padding and space their children with a flex `gap`. Children like `Header`, `Body` and `Actions` don't carry padding to fake spacing; fix the container instead.
- Select elements by their own class, never by structure or tag (`> *`, `> div`, `:first-child`, bare `svg`, `[data-x] > *`). If an element needs styling, give it a class and nest that class under its parent. The exception is content a component renders internally that has no `className` to pass, like the icon inside an `IconButton` (`.swatch svg`).
- Nest CSS to mirror the markup: a child's rules go inside its parent's block (`.marker { .bar { } }`), so the stylesheet reads like the HTML tree.
- No specificity hacks: no `:where()` to zero out a rule and no doubled or extra selectors to raise one. Write plain selectors and resolve conflicts by changing the rules themselves.
- Don't use the `-block` and `-inline` shorthands (`padding-block`, `margin-inline`, ...). Write the full property with a zero on the other axis instead (`padding: var(--space-4) 0`, `margin: 0 auto`). When a rule overrides only one axis of an earlier one, repeat the other axis's value.
- Radix color variables (`var(--orange-9)`, `data-accent="amber"`) only exist on a page that loads their scale. `BaseLayout` loads a few (mauve, black, white, red, green, pink, cyan and the page's `accent`); every other scale is loaded per page with `<ColorScale color="name" />` in the page's `.astro`. When a component uses a color, add its `ColorScale` to every page that renders the component, including pages that reach it through another component (a dialog, a control).
- Avoid `line-height`. It belongs only in text components (`Text`, `Heading` and similar); anywhere else, look for another way first, and ask the maintainer before adding it if there is none.
- Never use tabular numbers (`font-variant-numeric: tabular-nums`, `font-feature-settings: "tnum"`). Where digits really have to line up or hold their width, render them in `Code` or `CodeBlock`, whose font is monospaced; everywhere else, let them be proportional.
- Fully rounded corners use `var(--radius-max)`, never `var(--max-size)`.
- Zero takes no unit (`0`, not `0px`), except where it ends up inside `calc()`, which needs a length (`calc(100dvh - var(--x, 0px))`).
- `z-index` is only ever `0` or `1`: never negative, never `2` or above, no exceptions. Resolve overlaps by DOM order (a later sibling at the same `z-index` paints on top, so put overlays and curtains before what must sit above them) or by leveling the field (give competing siblings the same `position: relative`/`z-index: 1`, or `isolation: isolate` a container so its children's layers stay inside it).

## Components

- A `<script>` in an Astro page or component that takes no `define:vars` and stands on its own moves into its own Astro component (`components/Name.astro`, holding just the script), which the page renders in its place.

- Don't copy the same markup or styles across files. As soon as a block repeats, extract it into a component and use that everywhere it appeared.
- Don't gate markup on mount or hydration (`useMounted`, a `hydrated` state flipped in `useEffect`) to render one DOM on the server and swap it for another on the client. The static HTML should already be the final layout: fix layout shifts with CSS or deterministic sizes instead. If a gate is truly unavoidable, explain why in chat before adding it.

- Dialog-like surfaces (`Dialog`, `AlertDialog`, `Popover`) share their extra parts, which live as their own top-level components: `DialogHeader`, `DialogBody`, `DialogActions` and `DialogField` (a labeled control, taking a `label` prop). Each surface attaches them as `X.Header`, `X.Body`, `X.Actions` and `X.Field`; none defines its own copy. Fix their spacing in the part's own CSS module.
- A styling variant added to a composed Radix part is a typed prop on a local wrapper of that part, which maps it to the data attribute. Mutually exclusive looks are one `variant` prop over a string enum with a default, styled per value in CSS rather than reset from the default. Looks shared across components live once in `ui/` and are composed in, like `backgroundVariant` for buttons and badges and `PanelVariant` (`withPanelVariant`) for `Card`, `Dialog`, `AlertDialog` and `Popover`. Callers never pass the raw `data-*` attribute themselves.
- Other extra non-Radix parts of a composed component are local functions in that component's `index.tsx`, `function Name({ className, ...props }: ComponentProps<"div">)` using `classNames(styles["kebab-class"], className)`, spread in with `{ ...composeRadixComponents(_, styles), Name }`. Once a part is shared by several components, it moves out into its own top-level component instead, like the `Dialog*` parts. A part shared across menus (`Discriminator` in DropdownMenu) is styled through a data attribute, since CSS modules re-hash classes per importing file.

## Strings and naming

- Only edit `packages/i18n/strings/en.json`. Other locales are managed by Crowdin; never touch them, even for key renames.
- Name strings and keys after what the game UI calls things (its English strings), not code or XML names. Tier 11 upgrade progression is "augments" everywhere in BlitzKit; "upgrade" stays only where it names a game file, folder or XML tag, and for the modules panel.
- Characteristic group keys follow the UI title (`nitro`, `combat_stabilization`), and item keys are prefixed with their group key (`steady_aim_system_duration`). Item labels stay short and drop what the group title already says.
- Never alias a string into a constant (`const name = strings.common.name`). Read it from `strings` right where it's used.
- Never check whether a game string exists before reading it (`if (!(name in this.stringsI18n[locales.default])) return;`), and never hide or drop one that is missing. Always call `getString(name)` and let it return the string's path itself when it's broken, so the gap stays visible.

## Endpoints

- The site is built statically, so Astro endpoint handlers return `new Response(body)` with no `headers`. The file extension decides the type.
