import { MarkdownView } from "obsidian";
import type { EditorView } from "@codemirror/view";
import { BAR_CLASS, Covers } from "./buttons";

export type Direction = 1 | -1;

export interface PageOptions {
	/** Lines of the previous page kept visible after a jump, so you don't lose your place. */
	overlapLines: number;
	/** In editing mode, move the cursor onto the new page (otherwise typing snaps the view back). */
	moveCursor: boolean;
}

/**
 * Page the given Markdown view one screen up or down, instantly (no smooth scroll,
 * which smears on e-ink). Returns false if the view has no scrollable content.
 */
export function pageView(view: MarkdownView, dir: Direction, opts: PageOptions): boolean {
	return view.getMode() === "source"
		? pageEditor(view, dir, opts)
		: pagePreview(view, dir, opts);
}

/** Obsidian exposes the CodeMirror 6 instance as `editor.cm`, though it isn't in the public typings. */
function getEditorView(view: MarkdownView): EditorView | null {
	return (view.editor as unknown as { cm?: EditorView }).cm ?? null;
}

interface Covered {
	top: number;
	bottom: number;
}

/** Pixels of the scroller hidden behind the button bar at its top and bottom ends. */
function coveredBy(view: MarkdownView, scroller: HTMLElement): Covered {
	const bar = view.contentEl.querySelector<HTMLElement>(`:scope > .${BAR_CLASS}`);
	const covers = bar?.dataset.covers as Covers | undefined;
	if (!bar || !covers || covers === "none") return { top: 0, bottom: 0 };

	const s = scroller.getBoundingClientRect();
	const b = bar.getBoundingClientRect();
	return covers === "top"
		? { top: Math.max(0, b.bottom - s.top), bottom: 0 }
		: { top: 0, bottom: Math.max(0, s.bottom - b.top) };
}

/**
 * How far one page is: the visible height, minus whatever the button bar covers
 * (so lines hidden behind it aren't skipped), minus the overlap.
 */
function pageDistance(scroller: HTMLElement, covered: Covered, lineHeight: number, overlapLines: number): number {
	const visible = scroller.clientHeight - covered.top - covered.bottom;
	return Math.max(lineHeight, visible - overlapLines * lineHeight);
}

function clampScroll(scroller: HTMLElement, top: number): number {
	return Math.max(0, Math.min(top, scroller.scrollHeight - scroller.clientHeight));
}

function jumpTo(scroller: HTMLElement, top: number): void {
	// "instant" overrides any CSS `scroll-behavior: smooth` a theme may set.
	scroller.scrollTo({ top, behavior: "instant" as ScrollBehavior });
}

function pageEditor(view: MarkdownView, dir: Direction, opts: PageOptions): boolean {
	const cm = getEditorView(view);
	if (!cm) return false;

	const scroller = cm.scrollDOM;
	const lineHeight = cm.defaultLineHeight;
	const covered = coveredBy(view, scroller);
	const before = scroller.scrollTop;
	const target = clampScroll(scroller, before + dir * pageDistance(scroller, covered, lineHeight, opts.overlapLines));

	jumpTo(scroller, target);
	if (!opts.moveCursor) return true;

	// Already at the start/end: move the cursor there, like a normal PageUp/PageDown key.
	if (target === before) {
		const pos = dir === 1 ? cm.state.doc.length : 0;
		cm.dispatch({ selection: { anchor: pos } });
		return true;
	}

	// Place the cursor on the first visible line (below a top-edge button bar) once CodeMirror has rendered the new
	// viewport (it virtualizes, so the lines may not exist in the DOM yet).
	cm.requestMeasure({
		key: "eink-page-buttons-cursor",
		read: (v) => {
			const scrollerRect = v.scrollDOM.getBoundingClientRect();
			const contentRect = v.contentDOM.getBoundingClientRect();
			return v.posAtCoords({ x: contentRect.left + 1, y: scrollerRect.top + covered.top + lineHeight }, false);
		},
		// The measure cycle counts as an update in progress, and CodeMirror throws if we
		// dispatch inside it. Defer the cursor move until the cycle has finished.
		write: (pos, v) => {
			queueMicrotask(() => {
				if (pos <= v.state.doc.length) v.dispatch({ selection: { anchor: pos } });
			});
		},
	});
	return true;
}

function pagePreview(view: MarkdownView, dir: Direction, opts: PageOptions): boolean {
	const target = previewScroller(view);
	if (!target) return false;

	const { scroller, lineHeight } = target;
	const distance = pageDistance(scroller, coveredBy(view, scroller), lineHeight, opts.overlapLines);
	jumpTo(scroller, clampScroll(scroller, scroller.scrollTop + dir * distance));
	return true;
}

interface ScrollTarget {
	scroller: HTMLElement;
	lineHeight: number;
}

function previewScroller(view: MarkdownView): ScrollTarget | null {
	const scroller = view.contentEl.querySelector<HTMLElement>(".markdown-preview-view");
	if (!scroller) return null;

	const style = getComputedStyle(scroller);
	let lineHeight = parseFloat(style.lineHeight);
	if (isNaN(lineHeight)) lineHeight = (parseFloat(style.fontSize) || 16) * 1.5;
	return { scroller, lineHeight };
}

/** The element that scrolls in the view's current mode, and its line height. */
function scrollTarget(view: MarkdownView): ScrollTarget | null {
	if (view.getMode() === "source") {
		const cm = getEditorView(view);
		return cm ? { scroller: cm.scrollDOM, lineHeight: cm.defaultLineHeight } : null;
	}
	return previewScroller(view);
}

export interface PageCounts {
	up: number;
	down: number;
}

/**
 * How many Page up / Page down taps it takes to reach the start / end, using the same
 * page distance the buttons use. Approximate for long notes: Obsidian only renders
 * what's near the screen and estimates the rest, so the total height can shift slightly.
 */
export function pagesRemaining(view: MarkdownView, overlapLines: number): PageCounts | null {
	const target = scrollTarget(view);
	if (!target) return null;

	const { scroller, lineHeight } = target;
	const distance = pageDistance(scroller, coveredBy(view, scroller), lineHeight, overlapLines);
	const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
	// Subtract a pixel so sub-pixel scroll positions don't count as an extra page.
	const pages = (px: number) => Math.ceil(Math.max(0, px - 1) / distance);
	return { up: pages(scroller.scrollTop), down: pages(maxScroll - scroller.scrollTop) };
}
