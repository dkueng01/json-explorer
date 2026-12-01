import { useMemo, useRef, useState } from "react";
import { EyeOff, Search, X } from "lucide-react";
import { JsonDataTable } from "@/components/explorer/JsonDataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
  const [query, setQuery] = useState("");
  const searchInput = useRef<HTMLInputElement>(null);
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
          <div className="flex shrink-0 flex-wrap items-center gap-2 border-b px-2.5 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <label htmlFor="array-path" className="text-xs font-medium text-muted-foreground">Array</label>
              <Select value={selected.path} onValueChange={setSelectedPath}>
                <SelectTrigger
                  id="array-path"
                  size="sm"
                  title={selected.path}
                  className="min-w-0 px-2 font-mono text-xs hover:bg-accent [&>[data-slot=select-value]]:min-w-0"
                >
                  <SelectValue><span className="truncate">{selected.path} ({selected.rows.length})</span></SelectValue>
                </SelectTrigger>
                <SelectContent position="popper" align="start" collisionPadding={12} className="max-w-[calc(100vw-1.5rem)]">
                  {arrays.map(({ path, rows }) => (
                    <SelectItem key={path} value={path} title={path} className="font-mono text-xs *:[span]:last:min-w-0">
                      <span className="truncate">{path} ({rows.length})</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="relative min-w-0 flex-[1_0_min(100%,12rem)]">
              <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                ref={searchInput}
                type="search"
                aria-label="Volltextsuche im gewählten Array"
                placeholder="Volltextsuche …"
                className="h-8 pr-8 pl-8 text-base md:text-xs [&::-webkit-search-cancel-button]:hidden"
                value={query}
                onChange={(event) => setQuery(event.currentTarget.value)}
              />
              {query && (
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  className="absolute inset-y-0 right-1 my-auto text-muted-foreground"
                  aria-label="Suche leeren"
                  title="Suche leeren"
                  onClick={() => {
                    setQuery("");
                    searchInput.current?.focus();
                  }}
                >
                  <X aria-hidden="true" />
                </Button>
              )}
            </div>
          </div>
          <JsonDataTable key={JSON.stringify([selected.path, fields])} dataset={selected} fields={fields} query={query} />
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
