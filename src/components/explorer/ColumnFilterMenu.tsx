import { useMemo, useState } from "react";
import { ChevronDown, ListFilter } from "lucide-react";
import { Popover } from "radix-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getFilterChoices, NUMBER_OPERATORS, type ColumnFilter, type JsonObject } from "@/lib/json-table";
import { cn } from "@/lib/utils";

type ColumnFilterMenuProps = {
  field: string;
  label: string;
  rows: JsonObject[];
  value: ColumnFilter | undefined;
  onChange: (value: ColumnFilter | undefined) => void;
};

export function ColumnFilterMenu(props: ColumnFilterMenuProps) {
  const { label, value } = props;

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <Button
          type="button"
          size="icon-xs"
          variant="ghost"
          title={`${label} filtern`}
          aria-label={value ? `${label} filtern (aktiv)` : `${label} filtern`}
          className={cn("text-muted-foreground", value && "bg-accent text-accent-foreground")}
        >
          <ListFilter aria-hidden="true" />
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          aria-label={`Filter für ${label}`}
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className="z-30 max-h-[var(--radix-popover-content-available-height)] w-60 max-w-[calc(100vw-1.5rem)] space-y-2 overflow-auto rounded-lg border bg-popover p-2 text-sm text-popover-foreground shadow-lg"
        >
          <FilterFields {...props} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function FilterFields({ field, label, rows, value, onChange }: ColumnFilterMenuProps) {
  const { numeric, options } = useMemo(() => getFilterChoices(rows, field), [rows, field]);
  const filter = value ?? {};
  const selected = filter.values ?? options;
  const supportsValues = options.length > 0;

  function update(changes: ColumnFilter) {
    const next = { ...filter, ...changes };
    onChange(next.text || next.number || next.values ? next : undefined);
  }

  return (
    <>
      <div className="flex min-h-6 items-center justify-between gap-2">
        <p className="truncate font-mono text-xs font-semibold" title={label}>{label}</p>
        {value && (
          <Button type="button" variant="ghost" size="xs" onClick={() => onChange(undefined)}>
            Zurücksetzen
          </Button>
        )}
      </div>

      {numeric ? (
        <div className="flex items-center gap-1.5">
          <NumberFilter filter={filter} update={update} />
        </div>
      ) : (
        <Input
          aria-label="Enthält Text"
          placeholder="Enthält Text …"
          className="h-8"
          type="search"
          value={filter.text ?? ""}
          onChange={(event) => update({ text: event.currentTarget.value })}
        />
      )}

      {supportsValues && (
        <fieldset className="min-w-0 border-t pt-2">
          <legend className="sr-only">Werte auswählen</legend>
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="px-1 text-xs text-muted-foreground">Werte</span>
            <div className="flex gap-1">
              <Button type="button" size="xs" variant="ghost" onClick={() => update({ values: undefined })}>Alle</Button>
              <Button type="button" size="xs" variant="ghost" onClick={() => update({ values: [] })}>Keine</Button>
            </div>
          </div>
          <div className="max-h-44 overflow-y-auto">
            {options.map((option, index) => {
              const checked = selected.includes(option);
              const optionLabel = option === undefined ? "Feld fehlt" : typeof option === "string" ? JSON.stringify(option) : String(option);
              return (
                <label key={index} className="flex cursor-pointer items-center gap-2 rounded-sm px-1.5 py-1 hover:bg-accent">
                  <input
                    type="checkbox"
                    className="size-3.5 shrink-0 accent-current"
                    checked={checked}
                    onChange={() => {
                      const values = checked ? selected.filter((entry) => entry !== option) : [...selected, option];
                      update({ values: options.every((entry) => values.includes(entry)) ? undefined : values });
                    }}
                  />
                  <span title={optionLabel} className="truncate font-mono text-xs">{optionLabel}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}
    </>
  );
}

function NumberFilter({ filter, update }: { filter: ColumnFilter; update: (changes: ColumnFilter) => void }) {
  const [draftOperator, setDraftOperator] = useState(filter.operator ?? NUMBER_OPERATORS[0]);
  const operator = filter.operator ?? draftOperator;
  return (
    <>
      <div className="relative">
        <select
          aria-label="Vergleich"
          className="h-8 appearance-none rounded-md border bg-background pr-6 pl-2 font-mono outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          value={operator}
          onChange={(event) => {
            const nextOperator = NUMBER_OPERATORS.find((entry) => entry === event.currentTarget.value);
            if (!nextOperator) return;
            setDraftOperator(nextOperator);
            if (filter.number) update({ operator: nextOperator });
          }}
        >
          {NUMBER_OPERATORS.map((operator) => <option key={operator} value={operator}>{operator}</option>)}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-1.5 size-3 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      </div>
      <Input
        aria-label="Zahl"
        placeholder="Zahl"
        className="h-8"
        type="number"
        step="any"
        value={filter.number ?? ""}
        onChange={(event) => update({ operator, number: event.currentTarget.value })}
      />
    </>
  );
}
