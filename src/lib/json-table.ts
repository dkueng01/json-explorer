type JsonScalar = string | number | boolean | null;

export type JsonValue = JsonScalar | JsonObject | JsonValue[];
export type JsonObject = { [key: string]: JsonValue };
export type CellValue = JsonValue | undefined;
type FilterOption = JsonScalar | undefined;

export type JsonArray = {
  path: string;
  rows: JsonObject[];
};

type ParsedInput =
  | { status: "empty" }
  | { status: "invalid" }
  | { status: "valid"; arrays: JsonArray[] };

function isObject(value: JsonValue): value is JsonObject {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function propertyPath(path: string, key: string) {
  return /^[A-Za-z_$][\w$]*$/.test(key) ? `${path}.${key}` : `${path}[${JSON.stringify(key)}]`;
}

export function parseInput(input: string): ParsedInput {
  if (!input.trim()) return { status: "empty" };

  let root: JsonValue;
  try {
    root = JSON.parse(input);
  } catch {
    return { status: "invalid" };
  }

  const arrays: JsonArray[] = [];
  const pending = [{ path: "$", value: root }];

  while (pending.length) {
    const { path, value } = pending.pop()!;

    if (Array.isArray(value)) {
      if (value.every(isObject)) arrays.push({ path, rows: value });

      for (let index = value.length - 1; index >= 0; index--) {
        const child = value[index];
        if (child !== null && typeof child === "object") {
          pending.push({ path: `${path}[${index}]`, value: child });
        }
      }
    } else if (isObject(value)) {
      const keys = Object.keys(value);
      for (let index = keys.length - 1; index >= 0; index--) {
        const key = keys[index];
        const child = value[key];
        if (child !== null && typeof child === "object") {
          pending.push({ path: propertyPath(path, key), value: child });
        }
      }
    }
  }

  return { status: "valid", arrays };
}

export function getColumnKeys(rows: JsonObject[]) {
  const keys = new Set<string>();
  for (const row of rows) {
    for (const key of Object.keys(row)) keys.add(key);
  }
  return [...keys];
}

export function getCell(row: JsonObject, key: string): CellValue {
  return Object.hasOwn(row, key) ? row[key] : undefined;
}

export function isStructured(value: CellValue): value is JsonObject | JsonValue[] {
  return value !== null && typeof value === "object";
}

export function stringifyJson(value: JsonValue, indentation?: number) {
  try {
    return JSON.stringify(value, null, indentation);
  } catch {
    return null;
  }
}

const structuredSearchText = new WeakMap<JsonObject | JsonValue[], string>();

export function getCellText(value: CellValue): string {
  if (value === undefined) return "";
  if (isStructured(value)) {
    const cached = structuredSearchText.get(value);
    if (cached !== undefined) return cached;
    const text = stringifyJson(value, 2) ?? "";
    structuredSearchText.set(value, text);
    return text;
  }
  return typeof value === "string" && !value.trim() ? JSON.stringify(value) : String(value);
}

export function createSearchMatcher(query: string) {
  const term = query.trim();
  return term ? new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "iu") : undefined;
}

const collator = new Intl.Collator("de", { numeric: true, sensitivity: "base" });

function compare(left: string | number, right: string | number) {
  return typeof left === "number" && typeof right === "number"
    ? Number(left > right) - Number(left < right)
    : collator.compare(String(left), String(right));
}

function sortableValue(value: CellValue): [number, string | number] {
  if (value === undefined) return [6, 0];
  if (value === null) return [5, 0];
  if (typeof value === "boolean") return [0, Number(value)];
  if (typeof value === "number") return [1, value];
  if (typeof value === "string") return [2, value];
  if (Array.isArray(value)) return [3, value.length];
  return [4, Object.keys(value).length];
}

export function sortCells(left: CellValue, right: CellValue) {
  const [leftType, leftValue] = sortableValue(left);
  const [rightType, rightValue] = sortableValue(right);
  return leftType - rightType || compare(leftValue, rightValue);
}

export const NUMBER_OPERATORS = ["=", ">", "≥", "<", "≤"] as const;
type NumberOperator = (typeof NUMBER_OPERATORS)[number];

export type ColumnFilter = {
  text?: string;
  operator?: NumberOperator;
  number?: string;
  values?: FilterOption[];
};

export function getFilterChoices(rows: JsonObject[], key: string) {
  const options = new Set<FilterOption>();
  let canList = true;
  let hasNumber = false;
  let hasOtherValue = false;

  for (const row of rows) {
    const value = getCell(row, key);
    const structured = isStructured(value);
    if (typeof value === "number") hasNumber = true;
    else if (value !== undefined && value !== null) hasOtherValue = true;

    if (canList) {
      if (structured) canList = false;
      else {
        options.add(value);
        if (options.size > 12) canList = false;
      }
    }
    if (!canList && hasOtherValue) break;
  }

  return {
    numeric: hasNumber && !hasOtherValue,
    options: canList ? [...options].sort(sortCells) : [],
  };
}

export function matchesFilter(value: CellValue, filter: ColumnFilter) {
  if (filter.values && (isStructured(value) || !filter.values.includes(value))) return false;

  if (filter.number) {
    if (typeof value !== "number") return false;
    const target = Number(filter.number);
    switch (filter.operator) {
      case ">": return value > target;
      case "≥": return value >= target;
      case "<": return value < target;
      case "≤": return value <= target;
      default: return value === target;
    }
  }

  if (!filter.text) return true;
  const text = value === undefined ? "" : isStructured(value) ? stringifyJson(value) : String(value);
  return text?.toLowerCase().includes(filter.text.toLowerCase()) ?? false;
}
