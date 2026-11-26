import { MarkdownView } from "obsidian";
import type { EditorView } from "@codemirror/view";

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

function pageDistance(scroller: HTMLElement, lineHeight: number, overlapLines: number): number {
	return Math.max(lineHeight, scroller.clientHeight - overlapLines * lineHeight);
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
	const before = scroller.scrollTop;
	const target = clampScroll(scroller, before + dir * pageDistance(scroller, lineHeight, opts.overlapLines));

	jumpTo(scroller, target);
	if (!opts.moveCursor) return true;

	// Already at the start/end: move the cursor there, like a normal PageUp/PageDown key.
	if (target === before) {
		const pos = dir === 1 ? cm.state.doc.length : 0;
		cm.dispatch({ selection: { anchor: pos } });
		return true;
	}

	// Place the cursor on the first visible line once CodeMirror has rendered the new
	// viewport (it virtualizes, so the lines may not exist in the DOM yet).
	cm.requestMeasure({
		key: "eink-page-buttons-cursor",
		read: (v) => {
			const scrollerRect = v.scrollDOM.getBoundingClientRect();
			const contentRect = v.contentDOM.getBoundingClientRect();
			return v.posAtCoords({ x: contentRect.left + 1, y: scrollerRect.top + lineHeight }, false);
		},
		write: (pos, v) => {
			v.dispatch({ selection: { anchor: pos } });
		},
	});
	return true;
}

function pagePreview(view: MarkdownView, dir: Direction, opts: PageOptions): boolean {
	const scroller = view.contentEl.querySelector<HTMLElement>(".markdown-preview-view");
	if (!scroller) return false;

	const style = getComputedStyle(scroller);
	let lineHeight = parseFloat(style.lineHeight);
	if (isNaN(lineHeight)) lineHeight = (parseFloat(style.fontSize) || 16) * 1.5;

	jumpTo(scroller, clampScroll(scroller, scroller.scrollTop + dir * pageDistance(scroller, lineHeight, opts.overlapLines)));
	return true;
}
