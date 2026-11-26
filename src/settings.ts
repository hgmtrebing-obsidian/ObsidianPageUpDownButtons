import { App, PluginSettingTab, Setting } from "obsidian";
import type EinkPageButtonsPlugin from "./main";
import { ButtonLocation, LOCATIONS } from "./buttons";

/** Which platforms show the on-screen buttons. The commands work on all of them regardless. */
export type ShowOn = "both" | "mobile" | "desktop" | "never";

/** Everything the plugin saves to data.json. */
export interface EinkPageButtonsSettings {
	/** Lines of the previous page kept visible after a page turn. */
	overlapLines: number;
	/** In editing mode, move the cursor onto the new page after a page turn. */
	moveCursor: boolean;
	/** Which platforms show the buttons. */
	showOn: ShowOn;
	/** Width and height of each button, in pixels. */
	buttonSize: number;
	/** Where the buttons sit around the edge of the note. */
	location: ButtonLocation;
	/** Give the buttons their own strip instead of floating over the text. */
	reserveSpace: boolean;
	/** Draw a line between the button strip and the note (only with reserveSpace). */
	showDivider: boolean;
	/** Show how many taps it takes to reach each end of the note. */
	showPageCounts: boolean;
}

/** Settings for a fresh install, and for any setting missing from older saved data. */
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

/**
 * The plugin's page in Obsidian's settings. Each change is saved immediately and
 * applied to open notes, so there's nothing to confirm or reload.
 */
export class EinkPageButtonsSettingTab extends PluginSettingTab {
	/** @param plugin The plugin whose settings this tab edits. */
	constructor(app: App, private plugin: EinkPageButtonsPlugin) {
		super(app, plugin);
	}

	/** Builds the settings page; Obsidian calls it each time the tab opens. */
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
