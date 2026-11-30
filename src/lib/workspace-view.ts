export const WORKSPACE_PANES = {
  input: "Input JSON",
  output: "Tabelle",
};

export type WorkspacePane = keyof typeof WORKSPACE_PANES;
export type WorkspaceLayout = "columns" | "rows" | "output";

export type WorkspaceView = {
  layout: WorkspaceLayout;
  panes: Record<WorkspacePane, boolean>;
  showIntro: boolean;
};

export const DEFAULT_WORKSPACE_VIEW: WorkspaceView = {
  layout: "columns",
  panes: { input: true, output: true },
  showIntro: true,
};

const STORAGE_KEY = "json-explorer:view";

export function loadWorkspaceView(): WorkspaceView {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as Partial<WorkspaceView> | null;
    const layout = saved?.layout;

    return {
      layout: layout === "rows" || layout === "output" ? layout : DEFAULT_WORKSPACE_VIEW.layout,
      panes: {
        input: saved?.panes?.input !== false,
        output: saved?.panes?.output !== false,
      },
      showIntro: saved?.showIntro !== false,
    };
  } catch {
    return DEFAULT_WORKSPACE_VIEW;
  }
}

export function saveWorkspaceView(view: WorkspaceView) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(view));
  } catch {
    // The current view still works when browser storage is unavailable.
  }
}
