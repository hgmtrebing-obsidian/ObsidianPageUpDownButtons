import { MarkdownView, setIcon } from "obsidian";
import type { Direction, PageCounts } from "./pager";

/** CSS class of the button bar element; also used by the pager to find it. */
export const BAR_CLASS = "eink-page-buttons";
/** CSS class added to a view's content element while it hosts a button bar. */
const HOST_CLASS = "eink-page-buttons-host";

/** The edge of the note the button bar sits against. */
export type Edge = "left" | "right" | "top" | "bottom";
/** Where along its edge the bar sits; start is the top or left end. */
export type Align = "start" | "middle" | "end";
/** A bar location, written `<edge>-<position along that edge>`, e.g. `bottom-middle`. */
export type ButtonLocation = `${Edge}-${Align}`;

/** Settings-menu labels for each location, clockwise around the screen, as "<position> <edge>". */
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

/**
 * Works out which end of the page a bar at this location covers. Stored on the bar so
 * the pager can shorten page jumps to avoid skipping hidden lines.
 */
function coversFor(edge: Edge, align: Align): Covers {
	if (edge === "top") return "top";
	if (edge === "bottom") return "bottom";
	// Vertical stacks on the side edges: only the corner ones sit over the first/last lines.
	if (align === "start") return "top";
	if (align === "end") return "bottom";
	return "none";
}

/** How {@link attachButtons} should build and place a button bar. */
export interface ButtonOptions {
	/** Width and height of each button, in pixels. */
	sizePx: number;
	/** Where the bar sits; the edge also decides whether the buttons stack or sit side by side. */
	location: ButtonLocation;
	/** Shrink the note area so the buttons get their own strip instead of covering text. */
	reserveSpace: boolean;
	/** Draw a line between the reserved strip and the note. Only applies with reserveSpace. */
	showDivider: boolean;
	/** When set, each button shows how many taps it takes to reach the start / end. */
	getCounts: (() => PageCounts | null) | null;
}

/** Every layout class a bar can add to its host, so detaching can remove them all. */
const RESERVE_CLASSES = [
	"mod-reserve-left",
	"mod-reserve-right",
	"mod-reserve-top",
	"mod-reserve-bottom",
	"mod-reserve-divider",
];

/** Live state for a bar that shows page counts. */
interface BarState {
	/** Schedule a page-count refresh (at most once per frame). */
	update: () => void;
	/** Remove the scroll listener and cancel any pending refresh. */
	cleanup: () => void;
}

/** Keyed by the view's content element; lets main.ts refresh counts and detach cleanly. */
const bars = new WeakMap<HTMLElement, BarState>();

/** Refresh the page counts on this view's buttons, if it has any. */
export function updateCounts(view: MarkdownView): void {
	bars.get(view.contentEl)?.update();
}

/**
 * Adds a Page Up / Page Down bar to a Markdown view. Buttons on the left/right edges
 * stack vertically; on the top/bottom edges they sit side by side.
 * The bar lives inside the view's content element, so split panes each get their own
 * and it sits above Obsidian's mobile navbar without extra positioning.
 * Does nothing if the view already has a bar.
 * @param view The Markdown view to add the bar to.
 * @param opts Size, location and display options.
 * @param onPage Called with -1 (up) or 1 (down) when a button is tapped.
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

	const withCounts = opts.getCounts !== null;
	const up = makeButton(bar, "chevron-up", "Page up", withCounts, () => onPage(-1));
	const down = makeButton(bar, "chevron-down", "Page down", withCounts, () => onPage(1));

	const getCounts = opts.getCounts;
	if (!getCounts) return;

	const render = () => {
		const counts = getCounts();
		up.setCount(counts?.up ?? null);
		down.setCount(counts?.down ?? null);
	};

	// Scroll events don't bubble, but a capturing listener on the host sees them from
	// both the editor and the reading view. Throttle to one refresh per frame.
	let frame = 0;
	const update = () => {
		if (frame) return;
		frame = host.win.requestAnimationFrame(() => {
			frame = 0;
			render();
		});
	};
	host.addEventListener("scroll", update, { capture: true, passive: true });
	bars.set(host, {
		update,
		cleanup: () => {
			host.removeEventListener("scroll", update, { capture: true });
			if (frame) host.win.cancelAnimationFrame(frame);
		},
	});
	update();
}

/**
 * Removes a view's button bar and undoes everything {@link attachButtons} changed:
 * listeners, reserved space, divider and the size variable. Safe if there's no bar.
 */
export function detachButtons(view: MarkdownView): void {
	const host = view.contentEl;
	bars.get(host)?.cleanup();
	bars.delete(host);
	host.querySelector(`:scope > .${BAR_CLASS}`)?.remove();
	host.removeClasses([HOST_CLASS, ...RESERVE_CLASSES]);
	host.style.removeProperty("--eink-page-button-size");
}

/** Handle to one page button, returned by {@link makeButton}. */
interface PageButton {
	/** Show a page count under the arrow, or clear it with null. */
	setCount: (count: number | null) => void;
}

/**
 * Creates one page button in the bar. It never takes focus, so tapping it doesn't close
 * the on-screen keyboard or move the editor's cursor.
 * @param icon Obsidian (Lucide) icon name for the arrow.
 * @param label Accessible name, e.g. "Page up".
 * @param withCount Whether to add a slot for the page count under the arrow.
 * @param action Called when the button is tapped.
 */
function makeButton(
	bar: HTMLElement,
	icon: string,
	label: string,
	withCount: boolean,
	action: () => void,
): PageButton {
	const button = bar.createEl("button", { cls: "eink-page-button", attr: { "aria-label": label, type: "button" } });
	setIcon(button, icon);

	let countEl: HTMLElement | null = null;
	if (withCount) {
		button.addClass("mod-has-count");
		countEl = button.createSpan({ cls: "eink-page-button-count" });
	}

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

	return {
		setCount: (count) => {
			if (!countEl) return;
			const text = count === null ? "" : String(count);
			// Skip no-op writes: on e-ink every DOM change can trigger a partial refresh.
			if (countEl.textContent !== text) countEl.setText(text);
			button.setAttribute("aria-label", count === null ? label : `${label} (${count} left)`);
		},
	};
}
