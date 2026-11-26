# E-Ink Page Buttons — Obsidian plugin

Adds large Page Up / Page Down buttons to Obsidian notes. Built for e-ink tablets
(primary target: Supernote Manta, Android), but works on any platform. Intended for
release on the Obsidian community plugin list.

## Commands

- `npm run build` — type-check (`tsc -noEmit`) then bundle to `main.js`. Run after every change.
- `npm run dev` — esbuild watch mode.
- `npm version <patch|minor|major>` — bumps `manifest.json` + `versions.json` via `version-bump.mjs`.

No test suite. Verify in Obsidian: copy `main.js`, `manifest.json`, `styles.css` to
`<vault>/.obsidian/plugins/eink-page-buttons/`, then toggle the plugin off/on (CSS is only
re-read on load). Mobile layout on desktop: dev console → `app.emulateMobile(true)` / `(false)`.
Touch, the on-screen keyboard and e-ink refresh can only be checked on a real device.

## Layout

- `src/main.ts` — plugin class: commands, settings tab, attaches a bar to every Markdown view
  on `layout-change`; refreshes page counts on `editor-change` / `resize` / `file-open`.
- `src/pager.ts` — scroll maths: page distance, editing vs reading mode, cursor placement, page counts.
- `src/buttons.ts` — builds/removes the button bar inside `view.contentEl`; per-bar state in a `WeakMap`.
- `src/settings.ts` — settings type, defaults, settings tab.
- `styles.css` — all styling (no inline styles except CSS variables via `setCssProps`).

## Design decisions (keep these)

- **Editing mode is the priority.** The user mostly edits; reading mode is secondary.
- **E-ink first:** instant jumps (`behavior: "instant"`), no transitions/shadows/hover changes/transparency,
  solid high-contrast colours, and no redundant DOM writes (each can trigger a partial refresh).
- **Buttons never take focus:** `preventDefault` on `pointerdown`/`mousedown`, or the on-screen
  keyboard closes and the cursor is lost.
- **Cursor moves with the page** in editing mode (otherwise CodeMirror scrolls back to the cursor on the next keystroke).
- **12 locations, edge decides orientation:** left/right edges stack vertically, top/bottom sit side by side.
  IDs are `<edge>-<start|middle|end>`; labels read "<position> <edge>" (e.g. `left-end` = "Bottom left").
  There is deliberately no separate orientation setting.
- **Page distance** = visible height − area hidden by the bar − overlap lines. The hidden area is
  measured from real rects, so it's zero automatically when space is reserved.
- **Page counts use the same distance as the buttons**, so the number is real taps. Approximate in long
  notes (CodeMirror and reading mode virtualise and estimate heights).

## Gotchas we've already hit

- **Obsidian resets note padding** with `.workspace-leaf-content[data-type=markdown] .view-content { padding: 0 }`
  (specificity 0,3,0). Reserve-space rules use `.workspace-leaf-content .view-content.<host>.<mod>` (0,4,0)
  to win. Don't use `!important` (it overrides themes and snippets).
- **Don't `dispatch` inside a CodeMirror measure cycle** (`requestMeasure` write) — it throws
  "Calls to EditorView.update are not allowed while an update is in progress". Defer with `queueMicrotask`.
- **`editor.cm`** (the CodeMirror 6 `EditorView`) isn't in Obsidian's public typings; accessed via a cast in `pager.ts`.
  `@codemirror/*` are devDependencies for types only and are externalised by esbuild.
- Obsidian sets `* { box-sizing: border-box }` and `.markdown-source-view.mod-cm6 { height: 100% }`,
  which the reserve-space padding relies on.
- Use `el.win` (not `window`) for `requestAnimationFrame` etc. so popout windows work.
- Obsidian's CSS can be inspected from the installed app: `~/.config/obsidian/obsidian-<version>.asar`
  (CSS is stored uncompressed; search it with Python, `grep` here is ugrep and chokes on it).

## Community plugin rules to follow

- No "Obsidian" in the plugin id or name; id `eink-page-buttons` must never change once published.
- No default hotkeys; command names don't include the plugin name.
- No `innerHTML`; use Obsidian's `createEl` / `setText` / `setIcon` helpers.
- All styles in `styles.css`; CSS classes are prefixed `eink-page-` (or scoped under the bar/host class).
- Everything a bar adds must be removed in `detachButtons` / `onunload`.
- Sentence case in UI text; settings headings via `setHeading()`.

## Code style

- TypeScript, tabs, double quotes. JSDoc on every function, class, interface and type
  (brief: intention and purpose; `@param`/`@returns` only where not obvious).

## Still to do before release

- Screenshots in README, GitHub release workflow
  (attach `main.js`, `manifest.json`, `styles.css`), submit to obsidianmd/obsidian-releases.
- Possible features discussed: tap zones, PDF view support, line-aligned page breaks,
  optional e-ink full-refresh flash, divider thickness setting, PageCount refresh on mode switch if needed.
