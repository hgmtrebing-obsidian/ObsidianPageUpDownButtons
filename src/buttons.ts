import { MarkdownView, setIcon } from "obsidian";
import type { Direction } from "./pager";

export const BAR_CLASS = "eink-page-buttons";
const HOST_CLASS = "eink-page-buttons-host";

/**
 * Adds a bottom-centre Page Up / Page Down bar to a Markdown view.
 * The bar lives inside the view's content element, so split panes each get their own
 * and it sits above Obsidian's mobile navbar without extra positioning.
 */
export function attachButtons(view: MarkdownView, sizePx: number, onPage: (dir: Direction) => void): void {
	const host = view.contentEl;
	if (host.querySelector(`:scope > .${BAR_CLASS}`)) return;

	host.addClass(HOST_CLASS);
	const bar = host.createDiv({ cls: BAR_CLASS });
	bar.setCssProps({ "--eink-page-button-size": `${sizePx}px` });

	makeButton(bar, "chevron-up", "Page up", () => onPage(-1));
	makeButton(bar, "chevron-down", "Page down", () => onPage(1));
}

export function detachButtons(view: MarkdownView): void {
	view.contentEl.querySelector(`:scope > .${BAR_CLASS}`)?.remove();
	view.contentEl.removeClass(HOST_CLASS);
}

function makeButton(bar: HTMLElement, icon: string, label: string, action: () => void): void {
	const button = bar.createEl("button", { cls: "eink-page-button", attr: { "aria-label": label, type: "button" } });
	setIcon(button, icon);

	// Don't let the tap take focus from the editor: that would close the on-screen keyboard
	// and lose the cursor. preventDefault on pointerdown/mousedown blocks the focus change
	// but still lets the click through.
	const keepFocus = (e: Event) => e.preventDefault();
	button.addEventListener("pointerdown", keepFocus);
	button.addEventListener("mousedown", keepFocus);
	button.addEventListener("click", (e) => {
		e.preventDefault();
		action();
	});
}
