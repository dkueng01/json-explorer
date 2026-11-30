import { useMemo, useRef, useState } from "react";
import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import { ArrowDown, ArrowDownUp, ArrowUp, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { ColumnFilterMenu } from "@/components/explorer/ColumnFilterMenu";
import { Button } from "@/components/ui/button";
import {
  getCell,
  isStructured,
  matchesFilter,
  propertyPath,
  sortCells,
  stringifyJson,
  type CellValue,
  type ColumnFilter,
  type JsonArray,
  type JsonObject,
  type JsonValue,
} from "@/lib/json-table";
import { cn } from "@/lib/utils";

const FIELD_PREFIX = "field:";
const PAGE_SIZE = 50;
const formatCount = new Intl.NumberFormat("de");

type Detail = {
  title: string;
  path: string;
  value: JsonValue;
};

export function JsonDataTable({ dataset, fields }: { dataset: JsonArray; fields: string[] }) {
  const { path, rows } = dataset;
  const [detail, setDetail] = useState<Detail | null>(null);
  const detailTrigger = useRef<HTMLButtonElement>(null);

  const columns = useMemo<ColumnDef<JsonObject, CellValue>[]>(() => fields.map((field) => ({
    id: FIELD_PREFIX + field,
    accessorFn: (row) => getCell(row, field),
    filterFn: (row, id, value: ColumnFilter) => matchesFilter(row.getValue(id), value),
    sortingFn: (left, right, id) => sortCells(left.getValue(id), right.getValue(id)),
    sortDescFirst: false,
    sortUndefined: false,
  })), [fields]);

  const table = useReactTable({
    data: rows,
    columns,
    initialState: { pagination: { pageIndex: 0, pageSize: PAGE_SIZE } },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const visibleCount = table.getFilteredRowModel().rows.length;
  const filtered = table.getAllLeafColumns().some((column) => column.getIsFiltered());
  const { pageIndex } = table.getState().pagination;
  const pageCount = table.getPageCount();

  function openDetail(trigger: HTMLButtonElement, nextDetail: Detail) {
    detailTrigger.current = trigger;
    setDetail(nextDetail);
  }

  return (
    <>
      {rows.length === 0 ? (
        <p className="grid flex-1 place-content-center p-4 text-center text-sm text-muted-foreground">Dieses Array ist leer.</p>
      ) : (
        <div role="region" aria-label="Tabellenbereich" tabIndex={0} className="min-h-0 flex-1 overflow-auto outline-none focus-visible:ring-2 focus-visible:ring-inset">
          <table aria-label="JSON-Objekte" className="w-full border-separate border-spacing-0 text-left text-sm">
            <thead className="sticky top-0 z-10 bg-muted">
              <tr>
                <th scope="col" className="w-1 border-b px-2.5 font-mono text-xs font-normal text-muted-foreground">
                  <span aria-hidden="true">#</span>
                  <span className="sr-only">Zeile</span>
                </th>
                {table.getAllLeafColumns().map((column) => {
                  const field = column.id.slice(FIELD_PREFIX.length);
                  const label = field.trim() ? field : JSON.stringify(field);
                  const sort = column.getIsSorted();
                  const SortIcon = sort === "asc" ? ArrowUp : sort === "desc" ? ArrowDown : ArrowDownUp;

                  return (
                    <th
                      key={column.id}
                      scope="col"
                      aria-sort={sort === "asc" ? "ascending" : sort === "desc" ? "descending" : undefined}
                      className="border-b py-1.5 pr-1.5 pl-1"
                    >
                      <div className="flex items-center justify-between gap-0.5">
                        <Button
                          type="button"
                          size="xs"
                          variant="ghost"
                          className="min-w-0 justify-start font-mono"
                          title={`Nach ${label} sortieren`}
                          aria-label={`Nach ${label} sortieren`}
                          onClick={() => column.toggleSorting()}
                        >
                          <span className="max-w-40 truncate">{label}</span>
                          <SortIcon aria-hidden="true" className={cn(!sort && "text-muted-foreground")} />
                        </Button>
                        <ColumnFilterMenu
                          field={field}
                          label={label}
                          rows={rows}
                          value={column.getFilterValue() as ColumnFilter | undefined}
                          onChange={(value) => column.setFilterValue(value)}
                        />
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row) => {
                const rowPath = `${path}[${row.index}]`;
                const rowLabel = `Zeile ${row.index + 1}`;
                return (
                  <tr key={row.id} className="hover:bg-muted/50">
                    <td className="border-b py-1 pl-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        className="font-mono text-muted-foreground tabular-nums"
                        title={`${rowLabel} ansehen`}
                        aria-label={`${rowLabel} ansehen`}
                        onClick={(event) => openDetail(event.currentTarget, { title: rowLabel, path: rowPath, value: row.original })}
                      >
                        {row.index + 1}
                      </Button>
                    </td>
                    {row.getVisibleCells().map((cell) => {
                      const field = cell.column.id.slice(FIELD_PREFIX.length);
                      const value = getCell(row.original, field);
                      return (
                        <td key={cell.id} className="border-b px-2.5 py-1.5">
                          {isStructured(value) ? (
                            <Button
                              type="button"
                              size="xs"
                              variant="outline"
                              className="font-mono font-normal"
                              aria-label={`${field} in ${rowLabel} ansehen`}
                              onClick={(event) => openDetail(event.currentTarget, { title: field || '""', path: propertyPath(rowPath, field), value })}
                            >
                              {Array.isArray(value) ? `Array (${value.length})` : `Objekt (${Object.keys(value).length})`}
                            </Button>
                          ) : (
                            <ScalarCell value={value} />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
              {visibleCount === 0 && (
                <tr>
                  <td colSpan={columns.length + 1} className="px-3 py-6 text-center text-sm text-muted-foreground">
                    Keine Zeilen entsprechen den Filtern.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t bg-muted/50 px-2.5 py-1.5 text-xs text-muted-foreground">
        <span role="status" className="tabular-nums">
          {formatCount.format(visibleCount)}{filtered ? ` von ${formatCount.format(rows.length)}` : ""} {rows.length === 1 && !filtered ? "Zeile" : "Zeilen"}
        </span>
        <div className="flex items-center gap-2">
          {filtered && (
            <Button type="button" size="xs" variant="outline" onClick={() => table.resetColumnFilters()}>Filter zurücksetzen</Button>
          )}
          {pageCount > 1 && (
            <div className="flex items-center gap-1">
              <Button type="button" size="icon-xs" variant="outline" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()} aria-label="Vorherige Seite">
                <ChevronLeft aria-hidden="true" />
              </Button>
              <span className="tabular-nums">Seite {pageIndex + 1} / {pageCount}</span>
              <Button type="button" size="icon-xs" variant="outline" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} aria-label="Nächste Seite">
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>
          )}
        </div>
      </div>

      <Dialog.Root open={detail !== null} onOpenChange={(open) => { if (!open) setDetail(null); }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/35" />
          <Dialog.Content
            className="fixed top-1/2 left-1/2 z-50 flex max-h-[85dvh] w-[calc(100%-1.5rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-md border bg-background shadow-xl"
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              detailTrigger.current?.focus();
            }}
          >
            {detail && (
              <>
                <div className="flex shrink-0 items-start justify-between gap-2 border-b bg-muted/50 px-3 py-2">
                  <div className="min-w-0">
                    <Dialog.Title className="truncate text-sm font-semibold">{detail.title}</Dialog.Title>
                    <Dialog.Description className="truncate font-mono text-xs text-muted-foreground" title={detail.path}>
                      {detail.path}
                    </Dialog.Description>
                  </div>
                  <Dialog.Close asChild>
                    <Button type="button" size="icon-xs" variant="ghost" aria-label="Details schließen"><X aria-hidden="true" /></Button>
                  </Dialog.Close>
                </div>
                <pre tabIndex={0} className="min-h-0 overflow-auto bg-[#1e1e1e] p-3 font-mono text-sm text-[#d4d4d4] outline-none focus-visible:ring-2 focus-visible:ring-inset">
                  {stringifyJson(detail.value, 2) ?? "Dieser Wert ist zu tief verschachtelt für die Detailansicht."}
                </pre>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

function ScalarCell({ value }: { value: CellValue }) {
  if (value === undefined) {
    return <span className="text-muted-foreground" title="Feld fehlt">—<span className="sr-only"> Feld fehlt</span></span>;
  }
  if (value === null) {
    return <span className="font-mono text-xs italic text-muted-foreground">null</span>;
  }

  const text = typeof value === "string" && !value.trim() ? JSON.stringify(value) : String(value);
  return (
    <span title={text} className={cn(
      "block max-w-60 truncate",
      typeof value === "number" && "text-right font-mono text-xs text-blue-700 dark:text-blue-300",
      typeof value === "boolean" && "font-mono text-xs text-violet-700 dark:text-violet-300"
    )}>
      {text}
    </span>
  );
}
