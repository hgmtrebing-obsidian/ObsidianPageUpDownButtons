import { App, PluginSettingTab, Setting } from "obsidian";
import type EinkPageButtonsPlugin from "./main";
import { ButtonLocation, LOCATIONS } from "./buttons";

export type ShowOn = "both" | "mobile" | "desktop" | "never";

export interface EinkPageButtonsSettings {
	overlapLines: number;
	moveCursor: boolean;
	showOn: ShowOn;
	buttonSize: number;
	location: ButtonLocation;
	reserveSpace: boolean;
	showDivider: boolean;
	showPageCounts: boolean;
}

export const DEFAULT_SETTINGS: EinkPageButtonsSettings = {
	overlapLines: 2,
	moveCursor: true,
	showOn: "both",
	buttonSize: 56,
	location: "bottom-middle",
	reserveSpace: true,
	showDivider: false,
	showPageCounts: false,
};

export class EinkPageButtonsSettingTab extends PluginSettingTab {
	constructor(app: App, private plugin: EinkPageButtonsPlugin) {
		super(app, plugin);
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		new Setting(containerEl).setName("Buttons").setHeading();

		new Setting(containerEl)
			.setName("Show buttons on")
			.setDesc("The Page up / Page down commands work everywhere regardless of this setting.")
			.addDropdown((dropdown) =>
				dropdown
					.addOptions({
						both: "Mobile and desktop",
						mobile: "Mobile only",
						desktop: "Desktop only",
						never: "Never (commands only)",
					})
					.setValue(this.plugin.settings.showOn)
					.onChange(async (value) => {
						this.plugin.settings.showOn = value as ShowOn;
						await this.plugin.saveSettings();
						this.plugin.refreshButtons();
					}),
			);

		new Setting(containerEl)
			.setName("Location")
			.setDesc("Where the buttons sit. On the left and right edges they stack vertically; on the top and bottom edges they sit side by side.")
			.addDropdown((dropdown) =>
				dropdown
					.addOptions(LOCATIONS)
					.setValue(this.plugin.settings.location)
					.onChange(async (value) => {
						this.plugin.settings.location = value as ButtonLocation;
						await this.plugin.saveSettings();
						this.plugin.refreshButtons();
					}),
			);

		new Setting(containerEl)
			.setName("Give buttons their own space")
			.setDesc("Shrink the note so the buttons sit in their own row or column and never cover text. Turn off to float the buttons over the note instead.")
			.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings.reserveSpace).onChange(async (value) => {
					this.plugin.settings.reserveSpace = value;
					await this.plugin.saveSettings();
					this.plugin.refreshButtons();
					this.display(); // show/hide the divider option
				}),
			);

		if (this.plugin.settings.reserveSpace) {
			new Setting(containerEl)
				.setName("Show divider")
				.setDesc("Draw a thin line between the button area and the note.")
				.addToggle((toggle) =>
					toggle.setValue(this.plugin.settings.showDivider).onChange(async (value) => {
						this.plugin.settings.showDivider = value;
						await this.plugin.saveSettings();
						this.plugin.refreshButtons();
					}),
				);
		}

		new Setting(containerEl)
			.setName("Show page counts")
			.setDesc("Show how many taps it takes to reach the start and end of the note under each arrow. Approximate in very long notes.")
			.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings.showPageCounts).onChange(async (value) => {
					this.plugin.settings.showPageCounts = value;
					await this.plugin.saveSettings();
					this.plugin.refreshButtons();
				}),
			);

		new Setting(containerEl)
			.setName("Button size")
			.setDesc("Width and height of each button, in pixels.")
			.addSlider((slider) =>
				slider
					.setLimits(32, 120, 4)
					.setValue(this.plugin.settings.buttonSize)
					.onChange(async (value) => {
						this.plugin.settings.buttonSize = value;
						await this.plugin.saveSettings();
						this.plugin.refreshButtons();
					}),
			);

		new Setting(containerEl).setName("Paging").setHeading();

		new Setting(containerEl)
			.setName("Overlap lines")
			.setDesc("Lines from the previous page that stay visible after a page turn, so you keep your place.")
			.addSlider((slider) =>
				slider
					.setLimits(0, 6, 1)
					.setValue(this.plugin.settings.overlapLines)
					.onChange(async (value) => {
						this.plugin.settings.overlapLines = value;
						await this.plugin.saveSettings();
						this.plugin.updateAllCounts();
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
