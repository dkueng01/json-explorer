"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { OnMount } from "@monaco-editor/react";
import { CodeEditor } from "@/components/editor/CodeEditor";
import { ResizableGrid } from "@/components/editor/ResizableGrid";
import { ViewControls } from "@/components/editor/ViewControls";
import { useLanguage } from "@/components/LanguageProvider";
import { JsonToolsMenu } from "@/components/JsonToolsMenu";
import { ExplorerPane } from "@/components/explorer/ExplorerPane";
import { Button } from "@/components/ui/button";
import { parseInput } from "@/lib/json-table";
import { cn } from "@/lib/utils";
import {
  DEFAULT_WORKSPACE_VIEW,
  loadWorkspaceView,
  saveWorkspaceView,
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

export default function JsonExplorerPage() {
  const { common, messages } = useLanguage();
  const [input, setInput] = useState(EXAMPLE);
  const [inputEditor, setInputEditor] = useState<Parameters<OnMount>[0] | null>(null);
  const [view, setView] = useState(DEFAULT_WORKSPACE_VIEW);
  const viewTrigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setView(loadWorkspaceView());
  }, []);

  const parsed = useMemo(() => parseInput(input), [input]);
  const inputSize = useMemo(() => new TextEncoder().encode(input).length, [input]);
  const error = parsed.status === "invalid" ? messages.invalidInput : null;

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
  const anyPaneVisible = panes.input || panes.output;

  return (
    <main aria-label={common.workspace} className="flex h-dvh w-full flex-col gap-3 bg-background p-3 text-foreground md:p-4">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div hidden={!view.showIntro}>
          <h1 className="text-lg font-semibold tracking-tight">JSON Explorer</h1>
          <p className="text-xs text-muted-foreground">{messages.description}</p>
        </div>

        <div className="relative z-20 ml-auto flex flex-wrap items-center justify-end gap-2 sm:gap-3">
          <div role="status" className="flex items-center gap-2 text-xs font-medium">
            <span className={cn(
              "flex items-center gap-1.5",
              error ? "text-destructive" : parsed.status === "valid" ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground"
            )}>
              <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
              {error ? common.error : parsed.status === "valid" ? common.valid : messages.ready}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <ViewControls
              view={view}
              onLayoutChange={(layout) => updateView({ ...view, layout, sizes: {} })}
              onPaneChange={setPaneVisibility}
              onIntroChange={(showIntro) => updateView({ ...view, showIntro })}
              triggerRef={viewTrigger}
            />
            <JsonToolsMenu currentTool="explorer" />
          </div>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {!anyPaneVisible && (
          <div className="grid flex-1 place-content-center justify-items-center gap-3 rounded-md border border-dashed p-6 text-center">
            <p className="text-sm text-muted-foreground">{messages.allPanesHidden}</p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                viewTrigger.current?.focus();
                updateView({ ...view, panes: DEFAULT_WORKSPACE_VIEW.panes });
              }}
            >
              {common.showAllPanes}
            </Button>
          </div>
        )}

        <ResizableGrid
          view={view}
          onSizesChange={(sizes) => updateView({ ...view, sizes })}
          content={{
            input: (
              <CodeEditor
                label={messages.panes.input}
                value={input}
                onChange={setInput}
                onMount={setInputEditor}
                onHide={() => hidePane("input")}
                error={panes.output ? null : error}
                metaInfo={<span>{(inputSize / 1000).toFixed(2)} KB</span>}
                actions={(
                  <>
                    <Button type="button" size="xs" variant="outline" onClick={() => setInput(EXAMPLE)} disabled={input === EXAMPLE}>
                      {messages.example}
                    </Button>
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={() => void inputEditor?.getAction("editor.action.formatDocument")?.run()}
                      disabled={!inputEditor || parsed.status !== "valid"}
                    >
                      {messages.format}
                    </Button>
                  </>
                )}
              />
            ),
            output: <ExplorerPane parsed={parsed} error={error} onHide={() => hidePane("output")} />,
          }}
        />
      </div>
    </main>
  );
}
