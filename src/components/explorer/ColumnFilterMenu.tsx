import { useId, useMemo, useState } from "react";
import { ListFilter } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import type { toolMessages } from "@/lib/messages";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
  const { messages } = useLanguage();
  const { label, value } = props;
  const summary = value && describeFilter(value, messages);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          size="icon-xs"
          variant="ghost"
          title={summary || messages.filter(label)}
          aria-label={summary ? messages.activeFilter(label, summary) : messages.filter(label)}
          className={cn(
            "text-muted-foreground data-[state=open]:bg-accent",
            value && "bg-violet-100 text-violet-800 hover:bg-violet-200 hover:text-violet-900 data-[state=open]:bg-violet-200 dark:bg-violet-950 dark:text-violet-200 dark:hover:bg-violet-900 dark:hover:text-violet-100 dark:data-[state=open]:bg-violet-900"
          )}
        >
          <ListFilter aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        aria-label={messages.filterFor(label)}
        align="start"
        sideOffset={6}
        collisionPadding={12}
        className="max-h-(--radix-popover-content-available-height) w-60 max-w-[calc(100vw-1.5rem)] space-y-2 overflow-auto p-2 text-sm"
      >
        <FilterFields {...props} />
      </PopoverContent>
    </Popover>
  );
}

export function describeFilter(filter: ColumnFilter, messages: typeof toolMessages.de) {
  const conditions: string[] = [];
  if (filter.text) conditions.push(messages.contains(JSON.stringify(filter.text)));
  if (filter.number) conditions.push(`${filter.operator ?? "="} ${filter.number}`);
  if (filter.values) conditions.push(filter.values.map((option) => formatOption(option, messages.missingField)).join(", ") || messages.noValues);
  return conditions.join(" · ");
}

function formatOption(option: NonNullable<ColumnFilter["values"]>[number], missingField: string) {
  if (option === undefined) return missingField;
  return typeof option === "string" ? JSON.stringify(option) : String(option);
}

function FilterFields({ field, label, rows, value, onChange }: ColumnFilterMenuProps) {
  const { messages } = useLanguage();
  const id = useId();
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
            {messages.reset}
          </Button>
        )}
      </div>

      {numeric ? (
        <div className="flex items-center gap-1.5">
          <NumberFilter filter={filter} update={update} />
        </div>
      ) : (
        <Input
          aria-label={messages.containsText}
          placeholder={messages.containsText}
          className="h-8"
          type="search"
          value={filter.text ?? ""}
          onChange={(event) => update({ text: event.currentTarget.value })}
        />
      )}

      {supportsValues && (
        <fieldset className="min-w-0 border-t pt-2">
          <legend className="sr-only">{messages.chooseValues}</legend>
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="px-1 text-xs text-muted-foreground">{messages.values}</span>
            <div className="flex gap-1">
              <Button type="button" size="xs" variant="ghost" onClick={() => update({ values: undefined })}>{messages.all}</Button>
              <Button type="button" size="xs" variant="ghost" onClick={() => update({ values: [] })}>{messages.none}</Button>
            </div>
          </div>
          <div className="max-h-44 overflow-y-auto">
            {options.map((option, index) => {
              const checked = selected.includes(option);
              const optionLabel = formatOption(option, messages.missingField);
              const optionId = `${id}-${index}`;
              return (
                <label key={index} htmlFor={optionId} className="flex cursor-pointer items-center gap-2 rounded-sm px-1.5 py-1 hover:bg-accent">
                  <Checkbox
                    id={optionId}
                    className="size-3.5"
                    checked={checked}
                    onCheckedChange={() => {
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
  const { messages } = useLanguage();
  const [draftOperator, setDraftOperator] = useState(filter.operator ?? NUMBER_OPERATORS[0]);
  const operator = filter.operator ?? draftOperator;
  return (
    <>
      <Select
        value={operator}
        onValueChange={(value) => {
          const nextOperator = NUMBER_OPERATORS.find((entry) => entry === value);
          if (!nextOperator) return;
          setDraftOperator(nextOperator);
          if (filter.number) update({ operator: nextOperator });
        }}
      >
        <SelectTrigger aria-label={messages.comparison} size="sm" className="shrink-0 gap-1 px-2 font-mono">
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper" align="start" className="min-w-0">
          {NUMBER_OPERATORS.map((operator) => <SelectItem key={operator} value={operator} className="font-mono">{operator}</SelectItem>)}
        </SelectContent>
      </Select>
      <Input
        aria-label={messages.number}
        placeholder={messages.number}
        className="h-8"
        type="number"
        step="any"
        value={filter.number ?? ""}
        onChange={(event) => update({ operator, number: event.currentTarget.value })}
      />
    </>
  );
}
