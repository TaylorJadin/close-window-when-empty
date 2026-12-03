import { App, Plugin, PluginSettingTab, Setting, WorkspaceLeaf } from 'obsidian';

/** Set by esbuild.config.mjs: true for `npm run dev`, false for `npm run build`. */
declare const DEV: boolean;

function log(...args: unknown[]) {
    if (DEV) console.log('[close-window-when-empty]', ...args);
}

interface Settings {
    /** Comma-separated tab names that count as empty, in addition to Obsidian's own "New tab". */
    emptyTabNames: string;
}

const DEFAULT_SETTINGS: Settings = {
    emptyTabNames: '',
};

export default class CloseWindowWhenEmptyPlugin extends Plugin {
    settings: Settings = { ...DEFAULT_SETTINGS };

    /** Set when the user closes the last tab in the main window; checked once the workspace has updated. */
    private userClosedLastTab = false;

    async onload() {
        this.settings = { ...DEFAULT_SETTINGS, ...(await this.loadData()) };
        this.addSettingTab(new SettingsTab(this.app, this));
        this.watchTabCloses();
        this.registerEvent(this.app.workspace.on('layout-change', this.onLayoutChange));
    }

    async saveSettings() {
        await this.saveData(this.settings);
    }

    /**
     * Obsidian closes a tab by calling WorkspaceLeaf.detach(), so wrap it to see each close.
     * Only main-window tabs matter: closing the last tab of a popout already closes that popout.
     */
    private watchTabCloses() {
        const plugin = this;
        const { workspace } = this.app;
        const proto = WorkspaceLeaf.prototype;
        const originalDetach = proto.detach;
        let active = true;

        const detach = function (this: WorkspaceLeaf) {
            if (active && this.getRoot() === workspace.rootSplit && isUserAction() && plugin.countMainTabs() === 1) {
                log('User closed the last tab:', this.getDisplayText());
                plugin.userClosedLastTab = true;
            }
            return originalDetach.call(this);
        };
        proto.detach = detach;

        this.register(() => {
            active = false;
            // If another plugin has wrapped detach() since, restoring would drop its wrapper.
            if (proto.detach === detach) proto.detach = originalDetach;
        });
    }

    /** How many tabs are open in the main window, not counting the sidebars. */
    private countMainTabs(): number {
        let count = 0;
        this.app.workspace.iterateRootLeaves(() => { count++; });
        return count;
    }

    // Once the layout settles, Obsidian has replaced the closed tab with a new empty one
    // (or a plugin such as Home tab has taken that over).
    private onLayoutChange = () => {
        if (!this.userClosedLastTab) return;
        this.userClosedLastTab = false;

        if (this.hasOpenNotes()) return;
        log('No notes left open, closing window');
        window.close();
    };

    /**
     * Whether any tab outside the sidebars, in any window, is showing something other than an empty tab.
     * Closing the main window would also close popout windows, so their notes count too.
     */
    private hasOpenNotes(): boolean {
        const { workspace } = this.app;
        const emptyTabNames = this.settings.emptyTabNames
            .split(',')
            .map(name => name.trim().toLowerCase())
            .filter(Boolean);

        const isEmptyTab = (leaf: WorkspaceLeaf) => {
            const type = leaf.view.getViewType();
            const title = leaf.getDisplayText().trim().toLowerCase();
            return type === 'empty' || emptyTabNames.includes(type.toLowerCase()) || emptyTabNames.includes(title);
        };

        let hasNotes = false;
        workspace.iterateAllLeaves(leaf => {
            const root = leaf.getRoot();
            if (root !== workspace.leftSplit && root !== workspace.rightSplit && !isEmptyTab(leaf)) {
                hasNotes = true;
            }
        });
        return hasNotes;
    }
}

/**
 * Whether the main window is handling a keypress or click right now, meaning the user closed the tab.
 * Obsidian and other plugins also close tabs on their own (when a plugin is disabled, when an open
 * file is deleted, while restoring tabs at startup), and those must not close the window.
 *
 * Disabling a plugin in Settings closes its tabs from inside the click, so Settings must not count.
 * Newer Obsidian opens Settings in its own window, whose events fail the instanceof checks below;
 * older versions show it as a dialog, hence the .modal check (the command palette is a dialog too,
 * but its commands are deliberate).
 */
function isUserAction(): boolean {
    // window.event is deprecated, but it is the only way to see the event currently being handled.
    const event = window.event;
    if (!(event instanceof KeyboardEvent || event instanceof MouseEvent)) return false;
    const target = event.target;
    return !(target instanceof Element && target.closest('.modal:not(.prompt)'));
}

class SettingsTab extends PluginSettingTab {
    constructor(app: App, private plugin: CloseWindowWhenEmptyPlugin) {
        super(app, plugin);
    }

    display() {
        this.containerEl.empty();
        new Setting(this.containerEl)
            .setName('Empty tab names')
            .setDesc(
                'Tabs with these names count as empty, just like Obsidian\'s own "New tab". ' +
                'Use this when a plugin such as Home tab replaces new tabs. ' +
                'Separate multiple names with commas.'
            )
            .addText(text => text
                .setPlaceholder('Home tab')
                .setValue(this.plugin.settings.emptyTabNames)
                .onChange(async value => {
                    this.plugin.settings.emptyTabNames = value;
                    await this.plugin.saveSettings();
                }));
    }
}
