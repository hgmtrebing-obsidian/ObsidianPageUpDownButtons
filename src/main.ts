import { MarkdownView, Plugin } from "obsidian";
import { Direction, pageView } from "./pager";
import { DEFAULT_SETTINGS, EinkPageButtonsSettings, EinkPageButtonsSettingTab } from "./settings";

export default class EinkPageButtonsPlugin extends Plugin {
	settings: EinkPageButtonsSettings = DEFAULT_SETTINGS;

	async onload(): Promise<void> {
		await this.loadSettings();
		this.addSettingTab(new EinkPageButtonsSettingTab(this.app, this));

		this.addPageCommand("page-up", "Page up", -1);
		this.addPageCommand("page-down", "Page down", 1);
	}

	/** Pages the active Markdown view. Returns false if there isn't one. */
	page(dir: Direction, view?: MarkdownView | null): boolean {
		const target = view ?? this.app.workspace.getActiveViewOfType(MarkdownView);
		if (!target) return false;
		return pageView(target, dir, this.settings);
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
