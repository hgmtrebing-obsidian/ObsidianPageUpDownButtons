import { MarkdownView, Platform, Plugin } from "obsidian";
import { attachButtons, detachButtons, updateCounts } from "./buttons";
import { Direction, pageView, pagesRemaining } from "./pager";
import { DEFAULT_SETTINGS, EinkPageButtonsSettings, EinkPageButtonsSettingTab } from "./settings";

export default class EinkPageButtonsPlugin extends Plugin {
	settings: EinkPageButtonsSettings = DEFAULT_SETTINGS;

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

	onunload(): void {
		this.forEachMarkdownView(detachButtons);
	}

	/** Pages the given (or active) Markdown view. Returns false if there isn't one. */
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

	private forEachMarkdownView(fn: (view: MarkdownView) => void): void {
		for (const leaf of this.app.workspace.getLeavesOfType("markdown")) {
			if (leaf.view instanceof MarkdownView) fn(leaf.view);
		}
	}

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

	async loadSettings(): Promise<void> {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
	}
}
