import { useMemo, useState } from "react";
import { ChevronDown, EyeOff } from "lucide-react";
import { JsonDataTable } from "@/components/explorer/JsonDataTable";
import { Button } from "@/components/ui/button";
import { getColumnKeys, type parseInput } from "@/lib/json-table";
import { cn } from "@/lib/utils";
import { WORKSPACE_PANES } from "@/lib/workspace-view";

type ExplorerPaneProps = {
  parsed: ReturnType<typeof parseInput>;
  error: string | null;
  onHide: () => void;
};

export function ExplorerPane({ parsed, error, onHide }: ExplorerPaneProps) {
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const arrays = parsed.status === "valid" ? parsed.arrays : [];
  const selected = arrays.find((array) => array.path === selectedPath)
    ?? arrays.find((array) => array.rows.length > 0)
    ?? arrays[0];
  const fields = useMemo(() => selected ? getColumnKeys(selected.rows) : [], [selected]);
  const label = WORKSPACE_PANES.output;

  return (
    <section aria-label={label} className={cn(
      "flex h-full min-h-0 flex-col overflow-hidden rounded-md border bg-background shadow-sm",
      error && "border-destructive/50"
    )}>
      <div className="flex shrink-0 items-center justify-between gap-2 border-b bg-muted/50 px-2.5 py-1.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</h2>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          className="text-muted-foreground"
          onClick={onHide}
          aria-label="Tabelle ausblenden"
          title="Tabelle ausblenden"
        >
          <EyeOff aria-hidden="true" />
        </Button>
      </div>

      {selected ? (
        <>
          <div className="flex shrink-0 items-center gap-2 border-b px-2.5 py-2">
            <label htmlFor="array-path" className="text-xs font-medium text-muted-foreground">Array</label>
            <div className="relative min-w-0 max-w-full">
              <select
                id="array-path"
                value={selected.path}
                title={selected.path}
                onChange={(event) => setSelectedPath(event.currentTarget.value)}
                className="h-7 w-full appearance-none truncate rounded-md border bg-background py-0.5 pr-7 pl-2 font-mono text-xs shadow-xs outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {arrays.map(({ path, rows }) => (
                  <option key={path} value={path}>{path} ({rows.length})</option>
                ))}
              </select>
              <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-2 size-3 -translate-y-1/2 text-muted-foreground" />
            </div>
          </div>
          <JsonDataTable key={JSON.stringify([selected.path, fields])} dataset={selected} fields={fields} />
        </>
      ) : (
        <div className="grid flex-1 place-content-center gap-1 p-4 text-center">
          <p className={cn("text-sm", error && "text-destructive")} role={error ? "alert" : undefined}>
            {error ?? (parsed.status === "empty" ? "Füge JSON in den Editor ein." : "Kein Array mit JSON-Objekten gefunden.")}
          </p>
          {parsed.status === "valid" && (
            <p className="text-xs text-muted-foreground">Unterstützt werden Objekt-Arrays auf oberster Ebene und in verschachtelten Feldern.</p>
          )}
        </div>
      )}
    </section>
  );
}
