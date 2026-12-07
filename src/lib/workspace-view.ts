export const WORKSPACE_PANES = {
  input: "Input JSON",
  output: "Tabelle",
};

export type WorkspacePane = keyof typeof WORKSPACE_PANES;
const layouts = ["columns", "rows", "output"] as const;
export type WorkspaceLayout = (typeof layouts)[number];
export type WorkspaceSizes = Partial<Record<WorkspaceLayout, number>>;

export type WorkspaceView = {
  layout: WorkspaceLayout;
  panes: Record<WorkspacePane, boolean>;
  showIntro: boolean;
  sizes: WorkspaceSizes;
};

export const DEFAULT_WORKSPACE_VIEW: WorkspaceView = {
  layout: "columns",
  panes: { input: true, output: true },
  showIntro: true,
  sizes: {},
};

const STORAGE_KEY = "json-explorer:view";

export function loadWorkspaceView(): WorkspaceView {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as Partial<WorkspaceView> | null;
    const layout = saved?.layout;
    const sizes: WorkspaceSizes = {};

    for (const preset of layouts) {
      const share = saved?.sizes?.[preset];
      if (typeof share === "number" && share > 0 && share < 1) sizes[preset] = share;
    }

    return {
      layout: layout === "rows" || layout === "output" ? layout : DEFAULT_WORKSPACE_VIEW.layout,
      panes: {
        input: saved?.panes?.input !== false,
        output: saved?.panes?.output !== false,
      },
      showIntro: saved?.showIntro !== false,
      sizes,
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
