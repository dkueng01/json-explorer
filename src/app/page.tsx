"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { OnMount } from "@monaco-editor/react";
import { CodeEditor } from "@/components/editor/CodeEditor";
import { ViewControls } from "@/components/editor/ViewControls";
import { JsonToolsMenu } from "@/components/JsonToolsMenu";
import { ExplorerPane } from "@/components/explorer/ExplorerPane";
import { Button } from "@/components/ui/button";
import { parseInput } from "@/lib/json-table";
import { cn } from "@/lib/utils";
import {
  DEFAULT_WORKSPACE_VIEW,
  WORKSPACE_PANES,
  loadWorkspaceView,
  saveWorkspaceView,
  type WorkspaceLayout,
  type WorkspacePane,
  type WorkspaceView,
} from "@/lib/workspace-view";

const EXAMPLE = JSON.stringify({
  data: {
    users: [
      { id: 101, name: "Mia Weber", role: "admin", loginCount: 24, active: true, profile: { city: "Wien" } },
      { id: 102, name: "Noah Frei", role: "user", loginCount: 2, active: true, profile: { city: "Zürich" } },
      { id: 103, name: "Lina Berger", role: "user", loginCount: 13, active: false, profile: null },
      { id: 104, name: "Elias Beck", role: "admin", loginCount: 8, active: true },
      { id: 105, name: "Sara Wolf", role: "guest", loginCount: 0, active: false },
      { id: 106, name: "Luca Meier", role: "user", loginCount: 31, active: true, profile: { city: "Vaduz" } },
    ],
    roles: [
      { name: "admin", permissions: ["read", "write"] },
      { name: "user", permissions: ["read"] },
      { name: "guest", permissions: [] },
    ],
  },
}, null, 2);

const LAYOUT_CLASSES: Record<WorkspaceLayout, string> = {
  columns: "md:grid-flow-col md:auto-cols-fr md:grid-cols-none",
  rows: "",
  output: "md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]",
};

export default function JsonExplorerPage() {
  const [input, setInput] = useState(EXAMPLE);
  const [inputEditor, setInputEditor] = useState<Parameters<OnMount>[0] | null>(null);
  const [view, setView] = useState(DEFAULT_WORKSPACE_VIEW);
  const viewTrigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setView(loadWorkspaceView());
  }, []);

  const parsed = useMemo(() => parseInput(input), [input]);
  const inputSize = useMemo(() => new TextEncoder().encode(input).length, [input]);
  const error = parsed.status === "invalid" ? "Ungültiges JSON. Prüfe die Eingabe." : null;

  function updateView(nextView: WorkspaceView) {
    setView(nextView);
    saveWorkspaceView(nextView);
  }

  function setPaneVisibility(pane: WorkspacePane, visible: boolean) {
    updateView({ ...view, panes: { ...view.panes, [pane]: visible } });
  }

  function hidePane(pane: WorkspacePane) {
    viewTrigger.current?.focus();
    setPaneVisibility(pane, false);
  }

  const { panes } = view;
  const paneCount = Number(panes.input) + Number(panes.output);
  const layout = view.layout === "output" && paneCount < 2 ? "columns" : view.layout;

  return (
    <main aria-label="JSON-Arbeitsbereich" className="flex h-dvh w-full flex-col gap-3 bg-background p-3 text-foreground md:p-4">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div hidden={!view.showIntro}>
          <h1 className="text-lg font-semibold tracking-tight">JSON Explorer</h1>
          <p className="text-xs text-muted-foreground">Erkunde JSON-Arrays als Tabelle. Filtere und sortiere Spalten direkt im Browser.</p>
        </div>

        <div className="relative z-20 ml-auto flex flex-wrap items-center justify-end gap-2 sm:gap-3">
          <div role="status" className="flex items-center gap-2 text-xs font-medium">
            <span className={cn(
              "flex items-center gap-1.5",
              error ? "text-destructive" : parsed.status === "valid" ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground"
            )}>
              <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
              {error ? "Fehler" : parsed.status === "valid" ? "Gültig" : "Bereit"}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <ViewControls
              view={view}
              onLayoutChange={(layout) => updateView({ ...view, layout })}
              onPaneChange={setPaneVisibility}
              onIntroChange={(showIntro) => updateView({ ...view, showIntro })}
              triggerRef={viewTrigger}
            />
            <JsonToolsMenu currentTool="explorer" />
          </div>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {paneCount === 0 && (
          <div className="grid flex-1 place-content-center justify-items-center gap-3 rounded-md border border-dashed p-6 text-center">
            <p className="text-sm text-muted-foreground">Alle Fenster sind ausgeblendet.</p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                viewTrigger.current?.focus();
                updateView({ ...view, panes: DEFAULT_WORKSPACE_VIEW.panes });
              }}
            >
              Alle Fenster einblenden
            </Button>
          </div>
        )}

        <div className={cn(
          "min-h-0 flex-1 auto-rows-[minmax(16rem,1fr)] grid-cols-1 gap-3",
          paneCount > 0 ? "grid" : "hidden",
          LAYOUT_CLASSES[layout]
        )}>
          <div className="min-h-0 min-w-0" hidden={!panes.input}>
            <CodeEditor
              label={WORKSPACE_PANES.input}
              value={input}
              onChange={setInput}
              onMount={setInputEditor}
              onHide={() => hidePane("input")}
              error={panes.output ? null : error}
              metaInfo={<span>{(inputSize / 1000).toFixed(2)} KB</span>}
              actions={(
                <>
                  <Button type="button" size="xs" variant="outline" onClick={() => setInput(EXAMPLE)} disabled={input === EXAMPLE}>
                    Beispiel
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => void inputEditor?.getAction("editor.action.formatDocument")?.run()}
                    disabled={!inputEditor || parsed.status !== "valid"}
                  >
                    Formatieren
                  </Button>
                </>
              )}
            />
          </div>

          <div className="min-h-0 min-w-0" hidden={!panes.output}>
            <ExplorerPane parsed={parsed} error={error} onHide={() => hidePane("output")} />
          </div>
        </div>
      </div>
    </main>
  );
}
