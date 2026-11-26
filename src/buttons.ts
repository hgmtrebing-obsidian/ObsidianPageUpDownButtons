import { MarkdownView, setIcon } from "obsidian";
import type { Direction } from "./pager";

export const BAR_CLASS = "eink-page-buttons";
const HOST_CLASS = "eink-page-buttons-host";

export type Edge = "left" | "right" | "top" | "bottom";
export type Align = "start" | "middle" | "end";
/** `<edge>-<position along that edge>`; start = top or left end of the edge. */
export type ButtonLocation = `${Edge}-${Align}`;

/** Clockwise around the screen, labelled "<position> <edge>". */
export const LOCATIONS: Record<ButtonLocation, string> = {
	"left-start": "Top left",
	"left-middle": "Mid left",
	"left-end": "Bottom left",
	"bottom-start": "Left bottom",
	"bottom-middle": "Mid bottom",
	"bottom-end": "Right bottom",
	"right-end": "Bottom right",
	"right-middle": "Mid right",
	"right-start": "Top right",
	"top-end": "Right top",
	"top-middle": "Mid top",
	"top-start": "Left top",
};

/** Which end of the page the bar hides text at, so paging can allow for it. */
export type Covers = "top" | "bottom" | "none";

function coversFor(edge: Edge, align: Align): Covers {
	if (edge === "top") return "top";
	if (edge === "bottom") return "bottom";
	// Vertical stacks on the side edges: only the corner ones sit over the first/last lines.
	if (align === "start") return "top";
	if (align === "end") return "bottom";
	return "none";
}

export interface ButtonOptions {
	sizePx: number;
	location: ButtonLocation;
	/** Shrink the note area so the buttons get their own strip instead of covering text. */
	reserveSpace: boolean;
	/** Draw a line between the reserved strip and the note. Only applies with reserveSpace. */
	showDivider: boolean;
}

const RESERVE_CLASSES = [
	"mod-reserve-left",
	"mod-reserve-right",
	"mod-reserve-top",
	"mod-reserve-bottom",
	"mod-reserve-divider",
];

/**
 * Adds a Page Up / Page Down bar to a Markdown view. Buttons on the left/right edges
 * stack vertically; on the top/bottom edges they sit side by side.
 * The bar lives inside the view's content element, so split panes each get their own
 * and it sits above Obsidian's mobile navbar without extra positioning.
 */
export function attachButtons(view: MarkdownView, opts: ButtonOptions, onPage: (dir: Direction) => void): void {
	const host = view.contentEl;
	if (host.querySelector(`:scope > .${BAR_CLASS}`)) return;

	const [edge, align] = opts.location.split("-") as [Edge, Align];

	host.addClass(HOST_CLASS);
	if (opts.reserveSpace) {
		host.addClass(`mod-reserve-${edge}`);
		if (opts.showDivider) host.addClass("mod-reserve-divider");
	}
	host.setCssProps({ "--eink-page-button-size": `${opts.sizePx}px` });

	// With space reserved the bar never overlaps the scroller, so the pager's overlap
	// measurement comes out as zero on its own.
	const bar = host.createDiv({
		cls: [BAR_CLASS, `mod-edge-${edge}`, `mod-align-${align}`],
		attr: { "data-covers": coversFor(edge, align) },
	});

	makeButton(bar, "chevron-up", "Page up", () => onPage(-1));
	makeButton(bar, "chevron-down", "Page down", () => onPage(1));
}

export function detachButtons(view: MarkdownView): void {
	const host = view.contentEl;
	host.querySelector(`:scope > .${BAR_CLASS}`)?.remove();
	host.removeClasses([HOST_CLASS, ...RESERVE_CLASSES]);
	host.style.removeProperty("--eink-page-button-size");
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
