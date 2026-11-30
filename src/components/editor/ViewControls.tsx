import { Columns2, PanelRight, Rows2, SlidersHorizontal } from "lucide-react";
import type { Ref } from "react";
import { WorkspaceMenu } from "@/components/editor/WorkspaceMenu";
import {
  WORKSPACE_PANES,
  type WorkspaceLayout,
  type WorkspacePane,
  type WorkspaceView,
} from "@/lib/workspace-view";

const layouts = [
  { value: "columns", label: "Nebeneinander", icon: Columns2 },
  { value: "rows", label: "Untereinander", icon: Rows2 },
  { value: "output", label: "Tabelle im Fokus", icon: PanelRight },
] as const;

const paneIds = Object.keys(WORKSPACE_PANES) as WorkspacePane[];

type ViewControlsProps = {
  view: WorkspaceView;
  onLayoutChange: (layout: WorkspaceLayout) => void;
  onPaneChange: (pane: WorkspacePane, visible: boolean) => void;
  onIntroChange: (visible: boolean) => void;
  triggerRef: Ref<HTMLElement>;
};

export function ViewControls({ view, onLayoutChange, onPaneChange, onIntroChange, triggerRef }: ViewControlsProps) {
  return (
    <WorkspaceMenu label="Ansicht" icon={SlidersHorizontal} triggerRef={triggerRef}>
      <fieldset>
        <legend className="px-2 pb-1 text-xs font-medium text-muted-foreground">Layout</legend>
        {layouts.map(({ value, label, icon: Icon }) => (
          <label key={value} className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent has-checked:bg-accent">
            <input
              type="radio"
              name="workspace-layout"
              checked={view.layout === value}
              onChange={() => onLayoutChange(value)}
              className="size-3.5 accent-current"
            />
            <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
            {label}
          </label>
        ))}
      </fieldset>

      <fieldset className="border-t pt-2">
        <legend className="sr-only">Sichtbarkeit</legend>
        {paneIds.map((pane) => (
          <label key={pane} className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent">
            <input
              type="checkbox"
              checked={view.panes[pane]}
              onChange={(event) => onPaneChange(pane, event.currentTarget.checked)}
              className="size-3.5 accent-current"
            />
            {WORKSPACE_PANES[pane]}
          </label>
        ))}
        <label className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent">
          <input
            type="checkbox"
            checked={view.showIntro}
            onChange={(event) => onIntroChange(event.currentTarget.checked)}
            className="size-3.5 accent-current"
          />
          Titel und Beschreibung
        </label>
      </fieldset>
    </WorkspaceMenu>
  );
}
