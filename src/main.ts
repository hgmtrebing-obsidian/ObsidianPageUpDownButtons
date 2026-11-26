import { MarkdownView, Platform, Plugin } from "obsidian";
import { attachButtons, detachButtons, updateCounts } from "./buttons";
import { Direction, pageView, pagesRemaining } from "./pager";
import { DEFAULT_SETTINGS, EinkPageButtonsSettings, EinkPageButtonsSettingTab } from "./settings";

/**
 * Plugin entry point. Registers the Page up / Page down commands and settings tab, and
 * keeps a button bar attached to every open Markdown view as panes are opened, split or
 * rearranged.
 */
export default class EinkPageButtonsPlugin extends Plugin {
	/** Current settings, loaded from disk in {@link loadSettings}. */
	settings: EinkPageButtonsSettings = DEFAULT_SETTINGS;

	/** Obsidian lifecycle hook: sets up commands, settings and the workspace listeners. */
	async onload(): Promise<void> {
		await this.loadSettings();
		this.addSettingTab(new EinkPageButtonsSettingTab(this.app, this));

		this.addPageCommand("page-up", "Page up", -1);
		this.addPageCommand("page-down", "Page down", 1);

		// New panes, split panes and popout windows all fire layout-change.
		this.app.workspace.onLayoutReady(() => this.syncButtons());
		this.registerEvent(this.app.workspace.on("layout-change", () => this.syncButtons()));

		// Page counts also change when the note's length or the window size changes, or
		// a different file opens in the same pane. Scrolling is handled per bar.
		const recount = () => this.updateAllCounts();
		this.registerEvent(this.app.workspace.on("editor-change", recount));
		this.registerEvent(this.app.workspace.on("resize", recount));
		this.registerEvent(this.app.workspace.on("file-open", recount));
	}

	/** Obsidian lifecycle hook: removes every button bar and the layout changes it made. */
	onunload(): void {
		this.forEachMarkdownView(detachButtons);
	}

	/**
	 * Pages a Markdown view one screen up or down.
	 * @param dir -1 for up, 1 for down.
	 * @param view The view to page; defaults to the active Markdown view.
	 * @returns false if there is no Markdown view to page.
	 */
	page(dir: Direction, view?: MarkdownView | null): boolean {
		const target = view ?? this.app.workspace.getActiveViewOfType(MarkdownView);
		if (!target) return false;
		return pageView(target, dir, this.settings);
	}

	/** Re-create every button bar, e.g. after a setting changes. */
	refreshButtons(): void {
		this.forEachMarkdownView(detachButtons);
		this.syncButtons();
	}

	/** Refresh the page counts on every view, e.g. after the overlap setting changes. */
	updateAllCounts(): void {
		this.forEachMarkdownView(updateCounts);
	}

	/**
	 * Attaches a button bar to every Markdown view that doesn't have one yet, using the
	 * current settings. Safe to call repeatedly; views that already have a bar are skipped.
	 */
	private syncButtons(): void {
		if (!this.shouldShowButtons()) return;
		this.forEachMarkdownView((view) =>
			attachButtons(
				view,
				{
					sizePx: this.settings.buttonSize,
					location: this.settings.location,
					reserveSpace: this.settings.reserveSpace,
					showDivider: this.settings.showDivider,
					getCounts: this.settings.showPageCounts
						? () => pagesRemaining(view, this.settings.overlapLines)
						: null,
				},
				(dir) => this.page(dir, view),
			),
		);
		// Layout changes (including switching between reading and editing) can change counts.
		this.updateAllCounts();
	}

	/** Whether the "Show buttons on" setting allows buttons on this platform. */
	private shouldShowButtons(): boolean {
		switch (this.settings.showOn) {
			case "both":
				return true;
			case "mobile":
				return Platform.isMobile;
			case "desktop":
				return !Platform.isMobile;
			case "never":
				return false;
		}
	}

	/** Runs `fn` on every open Markdown view, across all panes and popout windows. */
	private forEachMarkdownView(fn: (view: MarkdownView) => void): void {
		for (const leaf of this.app.workspace.getLeavesOfType("markdown")) {
			if (leaf.view instanceof MarkdownView) fn(leaf.view);
		}
	}

	/**
	 * Registers a paging command for the command palette, hotkeys and the mobile toolbar.
	 * It's only offered while a Markdown view is active.
	 */
	private addPageCommand(id: string, name: string, dir: Direction): void {
		this.addCommand({
			id,
			name,
			icon: dir === 1 ? "chevron-down" : "chevron-up",
			checkCallback: (checking) => {
				const view = this.app.workspace.getActiveViewOfType(MarkdownView);
				if (!view) return false;
				if (!checking) this.page(dir, view);
				return true;
			},
		});
	}

	/** Loads saved settings, filling in defaults for any added since they were saved. */
	async loadSettings(): Promise<void> {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
	}

	/** Writes the current settings to the plugin's data.json. */
	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
	}
}
