import { App, PluginSettingTab, Setting } from "obsidian";
import type EinkPageButtonsPlugin from "./main";

export interface EinkPageButtonsSettings {
	overlapLines: number;
	moveCursor: boolean;
}

export const DEFAULT_SETTINGS: EinkPageButtonsSettings = {
	overlapLines: 2,
	moveCursor: true,
};

export class EinkPageButtonsSettingTab extends PluginSettingTab {
	constructor(app: App, private plugin: EinkPageButtonsPlugin) {
		super(app, plugin);
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		new Setting(containerEl)
			.setName("Overlap lines")
			.setDesc("Lines from the previous page that stay visible after a page turn, so you keep your place.")
			.addSlider((slider) =>
				slider
					.setLimits(0, 6, 1)
					.setValue(this.plugin.settings.overlapLines)
					.setDynamicTooltip()
					.onChange(async (value) => {
						this.plugin.settings.overlapLines = value;
						await this.plugin.saveSettings();
					}),
			);

		new Setting(containerEl)
			.setName("Move cursor with page")
			.setDesc("In editing mode, put the cursor on the first visible line after a page turn. Without this, typing jumps back to the old cursor position.")
			.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings.moveCursor).onChange(async (value) => {
					this.plugin.settings.moveCursor = value;
					await this.plugin.saveSettings();
				}),
			);
	}
}
