import type {
  CvCustomEntryView,
  CvCustomFieldView,
  CvCustomSectionView,
} from "@/lib/portfolio-types";

export type CvFieldRole = "date" | "title" | "body";
export type CvSectionColumn = "left" | "right";
export type CvSectionLayout = "dated" | "stack" | "inline";

export function parseFieldRole(value: unknown): CvFieldRole {
  if (value === "date" || value === "title" || value === "body") return value;
  return "body";
}

export function parseSectionColumn(value: unknown): CvSectionColumn {
  return value === "right" ? "right" : "left";
}

export function parseSectionLayout(value: unknown): CvSectionLayout {
  if (value === "dated" || value === "stack" || value === "inline") return value;
  return "stack";
}

export function slugFieldKey(label: string, used: Set<string>) {
  const base =
    label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 40) || "field";
  let key = base;
  let n = 2;
  while (used.has(key)) {
    key = `${base}_${n}`;
    n += 1;
  }
  used.add(key);
  return key;
}

export function parseValuesJson(raw: string | null | undefined): Record<string, string> {
  try {
    const parsed = JSON.parse(raw || "{}") as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsed)) {
      out[key] = value == null ? "" : String(value);
    }
    return out;
  } catch {
    return {};
  }
}

export function mapCustomSection(section: {
  id: number;
  title: string;
  column: string;
  layout: string;
  position: number;
  fields: Array<{
    id: number;
    key: string;
    label: string;
    role: string;
    multiline: boolean;
    position: number;
  }>;
  entries: Array<{
    id: number;
    valuesJson: string;
    position: number;
    spacingAfter: number;
  }>;
}): CvCustomSectionView {
  const fields: CvCustomFieldView[] = [...section.fields]
    .sort((a, b) => a.position - b.position)
    .map((field) => ({
      id: field.id,
      key: field.key,
      label: field.label,
      role: parseFieldRole(field.role),
      multiline: Boolean(field.multiline),
      position: field.position,
    }));

  const entries: CvCustomEntryView[] = [...section.entries]
    .sort((a, b) => a.position - b.position)
    .map((entry) => ({
      id: entry.id,
      values: parseValuesJson(entry.valuesJson),
      position: entry.position,
      spacingAfter: Number.isFinite(entry.spacingAfter) ? entry.spacingAfter : 0.95,
    }));

  return {
    id: section.id,
    title: section.title,
    column: parseSectionColumn(section.column),
    layout: parseSectionLayout(section.layout),
    position: section.position,
    fields,
    entries,
  };
}
