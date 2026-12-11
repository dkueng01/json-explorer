import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, PointerEvent, ReactNode } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import { cn } from "@/lib/utils";
import {
  type WorkspaceLayout,
  type WorkspacePane,
  type WorkspaceSizes,
  type WorkspaceView,
} from "@/lib/workspace-view";

const panes = ["input", "output"] as const;
const MIN_WIDTHS = { input: 176, output: 176 };
const MIN_HEIGHTS = { input: 144, output: 208 };
const KEYBOARD_STEP = 24;
const HANDLE_HOVER_DELAY = 200;
const DEFAULT_INPUT_SHARE: Record<WorkspaceLayout, number> = { columns: 0.5, rows: 0.5, output: 0.4 };

type PaneLengths = { input: number; output: number };
type Drag = {
  handle: HTMLDivElement;
  pointerId: number;
  origin: number;
  lengths: PaneLengths;
};
type HandleHover = {
  handle: HTMLDivElement;
  timeout?: number;
};

function gridTemplate(inputShare: number, minimum: PaneLengths) {
  // The larger track needs at least 1fr to fill the space when the other is clamped.
  return `minmax(${minimum.input}px, ${2 * inputShare}fr) minmax(${minimum.output}px, ${2 * (1 - inputShare)}fr)`;
}

function moveSplit(sizes: WorkspaceSizes, layout: WorkspaceLayout, lengths: PaneLengths, offset: number): WorkspaceSizes {
  const minimum = layout === "rows" ? MIN_HEIGHTS : MIN_WIDTHS;
  const total = lengths.input + lengths.output;
  const input = Math.min(total - minimum.output, Math.max(minimum.input, lengths.input + offset));
  return input === lengths.input ? sizes : { ...sizes, [layout]: input / total };
}

function pointerPosition(event: PointerEvent<HTMLDivElement>, layout: WorkspaceLayout) {
  return layout === "rows" ? event.clientY : event.clientX;
}

type ResizableGridProps = {
  view: WorkspaceView;
  onSizesChange: (sizes: WorkspaceSizes) => void;
  content: Record<WorkspacePane, ReactNode>;
};

export function ResizableGrid({ view, onSizesChange, content }: ResizableGridProps) {
  const { common, messages } = useLanguage();
  const paneElements = useRef<Partial<Record<WorkspacePane, HTMLDivElement | null>>>({});
  const drag = useRef<Drag | null>(null);
  const hover = useRef<HandleHover | null>(null);
  const [dragSizes, setDragSizes] = useState<WorkspaceSizes | null>(null);

  const cancelDrag = useCallback(() => {
    const active = drag.current;
    if (!active) return;

    drag.current = null;
    setDragSizes(null);
    if (active.handle.hasPointerCapture(active.pointerId)) active.handle.releasePointerCapture(active.pointerId);
  }, []);

  const clearHandleHover = useCallback(() => {
    const active = hover.current;
    if (!active) return;

    window.clearTimeout(active.timeout);
    delete active.handle.dataset.resizeReady;
    hover.current = null;
  }, []);

  useEffect(() => {
    function cancelInteraction() {
      cancelDrag();
      clearHandleHover();
    }

    window.addEventListener("blur", cancelInteraction);
    window.addEventListener("resize", cancelInteraction);
    return () => {
      window.removeEventListener("blur", cancelInteraction);
      window.removeEventListener("resize", cancelInteraction);
      cancelDrag();
    };
  }, [cancelDrag, clearHandleHover, view]);

  useEffect(() => clearHandleHover, [clearHandleHover, view.layout, view.panes, view.showIntro]);

  function showHandle(event: PointerEvent<HTMLDivElement>, delay = HANDLE_HOVER_DELAY) {
    if (event.pointerType !== "mouse") return;

    clearHandleHover();
    const handle = event.currentTarget;
    if (delay === 0) {
      handle.dataset.resizeReady = "";
      hover.current = { handle };
    } else {
      const timeout = window.setTimeout(() => { handle.dataset.resizeReady = ""; }, delay);
      hover.current = { handle, timeout };
    }
  }

  const { layout } = view;
  const bothVisible = view.panes.input && view.panes.output;
  const anyVisible = view.panes.input || view.panes.output;
  const sideBySide = layout !== "rows";
  const sizes = dragSizes ?? view.sizes;
  const inputShare = (preset: WorkspaceLayout) => sizes[preset] ?? DEFAULT_INPUT_SHARE[preset];
  const singleTrack = "minmax(0, 1fr)";
  const style = {
    "--workspace-rows": bothVisible ? gridTemplate(inputShare("rows"), MIN_HEIGHTS) : singleTrack,
    "--workspace-columns": bothVisible ? gridTemplate(inputShare(layout), MIN_WIDTHS) : singleTrack,
  } as CSSProperties;

  function measureSplit(layout: WorkspaceLayout): PaneLengths | null {
    const dimension = layout === "rows" ? "height" : "width";
    const input = paneElements.current.input?.getBoundingClientRect()[dimension];
    const output = paneElements.current.output?.getBoundingClientRect()[dimension];
    return input && output ? { input, output } : null;
  }

  function startDrag(event: PointerEvent<HTMLDivElement>, layout: WorkspaceLayout) {
    if (event.button !== 0 || drag.current) return;

    const lengths = measureSplit(layout);
    if (!lengths) return;

    const handle = event.currentTarget;
    handle.setPointerCapture(event.pointerId);
    drag.current = { handle, pointerId: event.pointerId, origin: pointerPosition(event, layout), lengths };
    showHandle(event, 0);
  }

  function updateDrag(event: PointerEvent<HTMLDivElement>, layout: WorkspaceLayout, commit: boolean) {
    const active = drag.current;
    if (active?.pointerId !== event.pointerId) return;

    const nextSizes = moveSplit(view.sizes, layout, active.lengths, pointerPosition(event, layout) - active.origin);
    if (commit) {
      cancelDrag();
      if (nextSizes !== view.sizes) onSizesChange(nextSizes);
    } else {
      setDragSizes(nextSizes);
    }
  }

  function resizeWithKeyboard(event: KeyboardEvent<HTMLDivElement>, layout: WorkspaceLayout) {
    if (drag.current) {
      if (event.key === "Escape") cancelDrag();
      return;
    }

    const [backward, forward] = layout === "rows" ? ["ArrowUp", "ArrowDown"] : ["ArrowLeft", "ArrowRight"];
    const offsets: Record<string, number | undefined> = {
      [backward]: -KEYBOARD_STEP,
      [forward]: KEYBOARD_STEP,
      Home: -Infinity,
      End: Infinity,
    };
    const offset = offsets[event.key];
    if (offset === undefined) return;

    const lengths = measureSplit(layout);
    if (!lengths) return;

    event.preventDefault();
    const nextSizes = moveSplit(view.sizes, layout, lengths, offset);
    if (nextSizes !== view.sizes) onSizesChange(nextSizes);
  }

  function renderHandle(preset: WorkspaceLayout, className?: string) {
    const isColumn = preset !== "rows";
    const label = common.resize(isColumn, messages.panes.input, messages.panes.output);

    return (
      <div
        role="separator"
        tabIndex={0}
        title={label}
        aria-label={label}
        aria-orientation={isColumn ? "vertical" : "horizontal"}
        aria-controls="workspace-pane-input workspace-pane-output"
        aria-valuenow={Math.round(100 * inputShare(preset))}
        onPointerEnter={(event) => showHandle(event)}
        onPointerLeave={(event) => { if (hover.current?.handle === event.currentTarget) clearHandleHover(); }}
        onPointerDown={(event) => startDrag(event, preset)}
        onPointerMove={(event) => updateDrag(event, preset, false)}
        onPointerUp={(event) => updateDrag(event, preset, true)}
        onPointerCancel={(event) => { if (drag.current?.pointerId === event.pointerId) cancelDrag(); }}
        onLostPointerCapture={(event) => { if (drag.current?.pointerId === event.pointerId) cancelDrag(); }}
        onKeyDown={(event) => resizeWithKeyboard(event, preset)}
        className={cn(
          "group absolute z-10 grid touch-none place-items-center rounded-sm outline-none select-none",
          isColumn
            ? "inset-y-0 right-full w-3 data-[resize-ready]:cursor-col-resize"
            : "inset-x-0 bottom-full h-3 data-[resize-ready]:cursor-row-resize",
          className,
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none rounded-full bg-muted-foreground/45 opacity-0 group-data-[resize-ready]:opacity-100 group-focus-visible:opacity-100",
            isColumn ? "h-8 w-1" : "h-1 w-8",
          )}
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex-1 grid-cols-1 grid-rows-(--workspace-rows) gap-3",
        anyVisible ? "grid" : "hidden",
        bothVisible ? "min-h-[calc(32rem_+_0.75rem)]" : "min-h-[16rem]",
        sideBySide && "md:min-h-[16rem] md:grid-cols-(--workspace-columns) md:grid-rows-1",
      )}
      style={style}
    >
      {panes.map((pane) => (
        <div
          key={pane}
          id={`workspace-pane-${pane}`}
          ref={(element) => { paneElements.current[pane] = element; }}
          hidden={!view.panes[pane]}
          className="relative min-h-0 min-w-0"
        >
          {content[pane]}
          {pane === "output" && bothVisible && (
            <>
              {renderHandle("rows", sideBySide ? "md:hidden" : undefined)}
              {sideBySide && renderHandle(layout, "max-md:hidden")}
            </>
          )}
        </div>
      ))}
    </div>
  );
}
