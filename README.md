# Close Window When Empty

This plugin closes the Obsidian window when you close its last tab, in order to match how tabs in browsers work. On macOS, when the window is closed the application will stay running, but on Windows and Linux the application will quit, again kind of how browsers work.

The window only closes when *you* close the last tab: with the tab's close button, a middle-click, Ctrl/Cmd+W, the tab's right-click menu or the command palette. It stays open when tabs close for other reasons, such as deleting the open note, disabling a plugin, moving a note to a new window, or closing a popout window. It also stays open while notes are still open in a popout window, since closing the main window would close those too.

## Usage
Toggle the plugin on in the Community Plugins section of the Obsidian settings.

### Empty tab names
When you close the last tab, Obsidian puts an empty "New tab" in its place, and the window closes as long as that's all that's left. If a plugin replaces it, for example [Home tab](https://github.com/olrenso/obsidian-home-tab), add the name of its tab under **Settings → Close Window When Empty → Empty tab names** (e.g. `Home tab`), otherwise the window will stay open. Separate multiple names with commas. Names are not case-sensitive, and a view type such as `home-tab-view` works too.

## Dev

Install dependencies
```bash
npm install
```

Build for testing, with debug logging in the developer console and a source map
```bash
npm run dev
```

Build for release
```bash
npm run build
```

Both commands type-check `src/` and write `main.js`. Copy it with `manifest.json` into `<vault>/.obsidian/plugins/close-window-when-empty/` to try it out.
