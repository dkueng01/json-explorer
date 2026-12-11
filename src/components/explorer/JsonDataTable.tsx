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
import { ColumnFilterMenu, describeFilter } from "@/components/explorer/ColumnFilterMenu";
import { useLanguage } from "@/components/LanguageProvider";
import { Button } from "@/components/ui/button";
import {
  createSearchMatcher,
  getCell,
  getCellText,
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

type Detail = {
  title: string;
  path: string;
  value: JsonValue;
};

export function JsonDataTable({ dataset, fields, query }: { dataset: JsonArray; fields: string[]; query: string }) {
  const { locale, messages } = useLanguage();
  const formatCount = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const { path, rows } = dataset;
  const [detail, setDetail] = useState<Detail | null>(null);
  const detailTrigger = useRef<HTMLButtonElement>(null);
  const search = useMemo(() => createSearchMatcher(query), [query]);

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
    state: { globalFilter: search },
    initialState: { pagination: { pageIndex: 0, pageSize: PAGE_SIZE } },
    getColumnCanGlobalFilter: () => true,
    globalFilterFn: (row, columnId, matcher: RegExp) => matcher.test(getCellText(row.getValue(columnId))),
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const visibleCount = table.getFilteredRowModel().rows.length;
  const filtered = table.getState().columnFilters.length > 0;
  const limited = filtered || Boolean(search);
  const { pageIndex } = table.getState().pagination;
  const pageCount = table.getPageCount();

  function openDetail(trigger: HTMLButtonElement, nextDetail: Detail) {
    detailTrigger.current = trigger;
    setDetail(nextDetail);
  }

  return (
    <>
      {rows.length === 0 ? (
        <p className="grid flex-1 place-content-center p-4 text-center text-sm text-muted-foreground">{messages.emptyArray}</p>
      ) : (
        // Keep absolutely positioned screen-reader text inside the table scroller.
        <div role="region" aria-label={messages.tableRegion} tabIndex={0} className="relative min-h-0 flex-1 overflow-auto outline-none focus-visible:ring-2 focus-visible:ring-inset">
          <table aria-label={messages.jsonObjects} className="w-full border-separate border-spacing-0 text-left text-sm">
            <thead className="sticky top-0 z-10 bg-muted">
              <tr>
                <th scope="col" className="w-1 border-b px-2.5 pt-2.5 align-top font-mono text-xs font-normal text-muted-foreground">
                  <span aria-hidden="true">#</span>
                  <span className="sr-only">{messages.row}</span>
                </th>
                {table.getAllLeafColumns().map((column) => {
                  const field = column.id.slice(FIELD_PREFIX.length);
                  const label = field.trim() ? field : JSON.stringify(field);
                  const sort = column.getIsSorted();
                  const SortIcon = sort === "asc" ? ArrowUp : sort === "desc" ? ArrowDown : ArrowDownUp;
                  const sortDirection = sort === "asc" ? messages.ascending : sort === "desc" ? messages.descending : null;
                  const sortLabel = messages.sortBy(label) + (sortDirection ? ` (${sortDirection.toLocaleLowerCase(locale)})` : "");
                  const filter = column.getFilterValue() as ColumnFilter | undefined;
                  const filterSummary = filter && describeFilter(filter, messages);

                  return (
                    <th
                      key={column.id}
                      scope="col"
                      aria-sort={sort === "asc" ? "ascending" : sort === "desc" ? "descending" : undefined}
                      className="border-b py-1.5 pr-1.5 pl-1 align-top"
                    >
                      <div className="flex items-center justify-between gap-0.5">
                        <Button
                          type="button"
                          size="xs"
                          variant="ghost"
                          className={cn(
                            "min-w-0 justify-start font-mono",
                            sort && "bg-sky-100 text-sky-800 hover:bg-sky-200 hover:text-sky-900 dark:bg-sky-950 dark:text-sky-200 dark:hover:bg-sky-900 dark:hover:text-sky-100"
                          )}
                          title={sortLabel}
                          aria-label={sortLabel}
                          onClick={() => column.toggleSorting()}
                        >
                          <span className="max-w-40 truncate">{label}</span>
                          <SortIcon aria-hidden="true" className={cn(!sort && "text-muted-foreground")} />
                        </Button>
                        <ColumnFilterMenu
                          field={field}
                          label={label}
                          rows={rows}
                          value={filter}
                          onChange={(value) => column.setFilterValue(value)}
                        />
                      </div>
                      {sortDirection && (
                        <span aria-hidden="true" className="mt-1 block px-1.5 text-xs font-medium text-sky-800 dark:text-sky-200">
                          {sortDirection}
                        </span>
                      )}
                      {filterSummary && (
                        <span title={filterSummary} className="mt-1 block max-w-48 truncate px-1.5 text-xs font-medium text-violet-800 dark:text-violet-200">
                          {filterSummary}
                        </span>
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row) => {
                const rowPath = `${path}[${row.index}]`;
                const rowNumber = row.index + 1;
                const rowLabel = `${messages.row} ${rowNumber}`;
                return (
                  <tr key={row.id} className="hover:bg-muted/50">
                    <td className="border-b py-1 pl-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        className="font-mono text-muted-foreground tabular-nums"
                        title={messages.viewRow(rowNumber)}
                        aria-label={messages.viewRow(rowNumber)}
                        onClick={(event) => openDetail(event.currentTarget, { title: rowLabel, path: rowPath, value: row.original })}
                      >
                        {row.index + 1}
                      </Button>
                    </td>
                    {row.getVisibleCells().map((cell) => {
                      const field = cell.column.id.slice(FIELD_PREFIX.length);
                      const value = cell.getValue<CellValue>();
                      const preview = search && searchPreview(getCellText(value), search);
                      return (
                        <td key={cell.id} className="border-b px-2.5 py-1.5">
                          {isStructured(value) ? (
                            <Button
                              type="button"
                              size="xs"
                              variant="outline"
                              className={cn(
                                "font-mono font-normal",
                                preview && "h-auto max-w-60 justify-start py-1 text-left whitespace-normal"
                              )}
                              aria-label={messages.viewField(field, rowNumber)}
                              onClick={(event) => openDetail(event.currentTarget, { title: field || '""', path: propertyPath(rowPath, field), value })}
                            >
                              {preview
                                ? <span className="min-w-0 wrap-anywhere">{preview}</span>
                                : Array.isArray(value) ? `Array (${value.length})` : `${messages.object} (${Object.keys(value).length})`}
                            </Button>
                          ) : (
                            <ScalarCell value={value} preview={preview} />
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
                    {search ? messages.noSearchMatches : messages.noFilterMatches}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t bg-muted/50 px-2.5 py-1.5 text-xs text-muted-foreground">
        <span role="status" className="tabular-nums">
          {limited
            ? messages.matchedRowCount(formatCount.format(visibleCount), formatCount.format(rows.length))
            : messages.rowCount(formatCount.format(visibleCount), visibleCount === 1)}
        </span>
        <div className="flex items-center gap-2">
          {filtered && (
            <Button type="button" size="xs" variant="outline" onClick={() => table.resetColumnFilters()}>{messages.resetFilters}</Button>
          )}
          {pageCount > 1 && (
            <div className="flex items-center gap-1">
              <Button type="button" size="icon-xs" variant="outline" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()} aria-label={messages.previousPage}>
                <ChevronLeft aria-hidden="true" />
              </Button>
              <span className="tabular-nums">{messages.page} {pageIndex + 1} / {pageCount}</span>
              <Button type="button" size="icon-xs" variant="outline" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} aria-label={messages.nextPage}>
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
                    <Button type="button" size="icon-xs" variant="ghost" aria-label={messages.closeDetails}><X aria-hidden="true" /></Button>
                  </Dialog.Close>
                </div>
                <pre tabIndex={0} className="min-h-0 overflow-auto bg-[#1e1e1e] p-3 font-mono text-sm text-[#d4d4d4] outline-none focus-visible:ring-2 focus-visible:ring-inset">
                  <HighlightedText
                    text={stringifyJson(detail.value, 2) ?? messages.tooDeep}
                    search={search}
                  />
                </pre>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

function ScalarCell({ value, preview }: { value: CellValue; preview?: ReturnType<typeof searchPreview> }) {
  const { messages } = useLanguage();
  if (value === undefined) {
    return <span className="text-muted-foreground" title={messages.missingField}>—<span className="sr-only"> {messages.missingField}</span></span>;
  }
  const text = getCellText(value);
  return (
    <span title={text} className={cn(
      "block max-w-60",
      preview ? "wrap-anywhere whitespace-pre-wrap" : "truncate",
      value === null && "font-mono text-xs italic text-muted-foreground",
      typeof value === "number" && "text-right font-mono text-xs text-blue-700 dark:text-blue-300",
      typeof value === "boolean" && "font-mono text-xs text-violet-700 dark:text-violet-300"
    )}>
      {preview ?? text}
    </span>
  );
}

function searchPreview(text: string, search: RegExp) {
  const match = search.exec(text);
  if (!match) return null;

  const start = Math.max(0, match.index - 24);
  const end = Math.max(start + 64, match.index + match[0].length + 16);
  return (
    <>
      {start > 0 && "…"}
      <HighlightedText text={text.slice(start, end)} search={search} />
      {end < text.length && "…"}
    </>
  );
}

function HighlightedText({ text, search }: { text: string; search?: RegExp }) {
  if (!search) return text;
  const parts = text.split(new RegExp(`(${search.source})`, search.flags));
  return parts.map((part, index) => index % 2 === 0 ? part : (
    <mark key={index} className="rounded-sm bg-amber-200 text-amber-950 dark:bg-amber-300">{part}</mark>
  ));
}
