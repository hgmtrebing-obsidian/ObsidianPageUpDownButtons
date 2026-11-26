# E-Ink Page Buttons

Large, high-contrast **Page Up** and **Page Down** buttons for your Obsidian notes, designed for
e-ink tablets such as Supernote and Boox devices, or anywhere you'd rather turn pages than scroll.

Scrolling on e-ink smears and ghosts, and swiping through a long note is slow and imprecise.
This plugin turns scrolling into page turns: each tap jumps exactly one screen, instantly, with
no animation, and keeps a couple of lines from the previous page in view so you don't lose your place.

## Features

- **One-tap page turns** in both editing (Source / Live Preview) and reading mode.
- **Made for editing:** after a page turn the cursor moves to the first visible line, so you can
  start typing straight away, and tapping a button never closes the on-screen keyboard.
- **12 button locations** around the edge of the note. On the left and right edges the buttons
  stack vertically; on the top and bottom edges they sit side by side.
- **Their own space:** optionally shrink the note so the buttons sit in their own row or column
  and never cover text, with an optional divider line.
- **Page counts:** optionally show how many taps it takes to reach the start and end of the note.
- **E-ink-friendly styling:** solid colours, thick borders, no shadows, transparency or animations.
- **Commands:** *Page up* and *Page down* are also available in the command palette, for hotkeys
  or the mobile toolbar.
- Works with split panes and popout windows; each note gets its own buttons.

## Settings

| Setting | What it does | Default |
| --- | --- | --- |
| Show buttons on | Mobile and desktop, mobile only, desktop only, or never (commands only). | Mobile and desktop |
| Location | Where the buttons sit around the edge of the note. | Mid bottom |
| Give buttons their own space | Shrink the note so the buttons never cover text. Off = float over the note. | On |
| Show divider | Draw a thin line between the button area and the note. | Off |
| Show page counts | Show taps remaining to the start / end under each arrow. | Off |
| Button size | Width and height of each button (32–120 px). | 56 px |
| Overlap lines | Lines from the previous page kept visible after a page turn (0–6). | 2 |
| Move cursor with page | In editing mode, put the cursor on the first visible line after a page turn. | On |

## Installation

### From Community plugins (once listed)

1. Open **Settings → Community plugins** and turn off Restricted mode if needed.
2. Select **Browse**, search for **E-Ink Page Buttons** and select **Install**.
3. Enable the plugin.

### Manual

1. Download `main.js`, `manifest.json` and `styles.css` from the latest release.
2. Copy them into `<your vault>/.obsidian/plugins/eink-page-buttons/`.
3. Reload Obsidian and enable **E-Ink Page Buttons** under **Settings → Community plugins**.

On an e-ink tablet, the easiest way to get the files onto the device is usually your existing
vault sync (Obsidian Sync, Syncthing, etc.): copy them into the plugin folder on your computer and let them sync.

## Tips for e-ink devices

- Use a light theme: the buttons use your theme's text colour, which is solid black on light themes.
- If your device has a refresh mode setting for apps, a faster mode with occasional full refreshes
  works well with instant page turns.
- Add the *Page up* / *Page down* commands to the mobile toolbar (**Settings → Mobile → Manage toolbar
  options**) if you'd rather not have on-screen buttons.

## Notes and limitations

- Page counts are approximate in very long notes: Obsidian only draws the part of a note near the
  screen and estimates the height of the rest, so a count can shift by one as you move through the note.
- Obsidian lets you scroll a little past the end of a note, so the last page may be partly blank.
- Only Markdown notes are supported for now (not PDFs or canvases).

## Development

```bash
npm install
npm run dev     # rebuild on change
npm run build   # type-check and production build
```

Copy `main.js`, `manifest.json` and `styles.css` into a test vault's
`.obsidian/plugins/eink-page-buttons/` folder. To try the mobile layout on desktop, open the developer
console (Ctrl+Shift+I) and run `app.emulateMobile(true)`; run `app.emulateMobile(false)` to switch back.

## License

MIT
