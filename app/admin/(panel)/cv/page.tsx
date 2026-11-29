"use client";

import { useEffect, useMemo, useState } from "react";
import SpacingInput from "@/components/admin/SpacingInput";
import { adminJson } from "@/lib/admin-fetch";

type BuiltinTab = "education" | "research" | "awards" | "experience";
type Tab = BuiltinTab | `custom:${number}`;

type Field = { key: string; label: string; multiline?: boolean };

type Row = { id: number; position: number; spacingAfter: number } & Record<string, string | number>;

type CvSettings = {
  educationTitle: string;
  researchTitle: string;
  awardsTitle: string;
  experienceTitle: string;
};

type CustomField = {
  id: number;
  key: string;
  label: string;
  role: "date" | "title" | "body";
  multiline: boolean;
  position: number;
};

type CustomEntry = {
  id: number;
  values: Record<string, string>;
  spacingAfter: number;
  position: number;
};

type CustomSection = {
  id: number;
  title: string;
  column: "left" | "right";
  layout: "dated" | "stack" | "inline";
  position: number;
  fields: CustomField[];
  entries: CustomEntry[];
};

const defaultSettings: CvSettings = {
  educationTitle: "EDUCATION",
  researchTitle: "RESEARCH INTEREST(S)",
  awardsTitle: "AWARD and HONOR",
  experienceTitle: "PROFESSIONAL EXPERIENCE",
};

const builtinTabs: {
  id: BuiltinTab;
  label: string;
  endpoint: string;
  titleKey: keyof CvSettings;
  fields: Field[];
}[] = [
  {
    id: "education",
    label: "Education",
    endpoint: "/api/admin/cv/education",
    titleKey: "educationTitle",
    fields: [
      { key: "dateRange", label: "Date range" },
      { key: "degree", label: "Degree" },
      { key: "institution", label: "Institution", multiline: true },
    ],
  },
  {
    id: "research",
    label: "Research",
    endpoint: "/api/admin/cv/research",
    titleKey: "researchTitle",
    fields: [
      { key: "title", label: "Title" },
      { key: "description", label: "Description", multiline: true },
    ],
  },
  {
    id: "awards",
    label: "Awards",
    endpoint: "/api/admin/cv/awards",
    titleKey: "awardsTitle",
    fields: [
      { key: "year", label: "Year" },
      { key: "title", label: "Title" },
      { key: "description", label: "Description", multiline: true },
    ],
  },
  {
    id: "experience",
    label: "Experience",
    endpoint: "/api/admin/cv/experience",
    titleKey: "experienceTitle",
    fields: [
      { key: "dateRange", label: "Date range" },
      { key: "organization", label: "Organization" },
      { key: "location", label: "Location" },
    ],
  },
];

function blank(fields: Field[]) {
  return { ...Object.fromEntries(fields.map((field) => [field.key, ""])), spacingAfter: 0.95 };
}

function blankCustom(fields: CustomField[]) {
  return {
    values: Object.fromEntries(fields.map((field) => [field.key, ""])),
    spacingAfter: 0.95,
  };
}

function payload(
  fields: Field[],
  values: Record<string, string | number>,
  position: number,
  id?: number,
) {
  const data: Record<string, string | number> = {
    position,
    spacingAfter: Number(values.spacingAfter ?? 0.55),
  };
  if (id !== undefined) data.id = id;
  for (const field of fields) data[field.key] = values[field.key] ?? "";
  return data;
}

function isCustomTab(tab: Tab): tab is `custom:${number}` {
  return tab.startsWith("custom:");
}

function customIdFromTab(tab: `custom:${number}`) {
  return Number(tab.slice("custom:".length));
}

export default function CvAdminPage() {
  const [tab, setTab] = useState<Tab>("education");
  const [rows, setRows] = useState<Record<BuiltinTab, Row[]>>({
    education: [],
    research: [],
    awards: [],
    experience: [],
  });
  const [settings, setSettings] = useState<CvSettings>(defaultSettings);
  const [customSections, setCustomSections] = useState<CustomSection[]>([]);
  const [draft, setDraft] = useState<Record<string, string | number>>(blank(builtinTabs[0].fields));
  const [customDraft, setCustomDraft] = useState<{
    values: Record<string, string>;
    spacingAfter: number;
  }>({ values: {}, spacingAfter: 0.95 });
  const [newFieldLabel, setNewFieldLabel] = useState("");
  const [newFieldRole, setNewFieldRole] = useState<CustomField["role"]>("body");
  const [newFieldMultiline, setNewFieldMultiline] = useState(false);
  const [dragId, setDragId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  const builtin = builtinTabs.find((item) => item.id === tab);
  const activeCustom = useMemo(() => {
    if (!isCustomTab(tab)) return null;
    const id = customIdFromTab(tab);
    return customSections.find((section) => section.id === id) ?? null;
  }, [tab, customSections]);

  async function load() {
    const data = await adminJson<{
      education: Row[];
      research: Row[];
      awards: Row[];
      experience: Row[];
      settings?: CvSettings;
      customSections?: CustomSection[];
    }>("/api/admin/cv");
    setRows({
      education: data.education,
      research: data.research,
      awards: data.awards,
      experience: data.experience,
    });
    if (data.settings) setSettings({ ...defaultSettings, ...data.settings });
    setCustomSections(data.customSections ?? []);
  }

  useEffect(() => {
    load().catch((reason: Error) => setError(reason.message));
  }, []);

  useEffect(() => {
    if (builtin) {
      setDraft(blank(builtin.fields));
      return;
    }
    if (activeCustom) setCustomDraft(blankCustom(activeCustom.fields));
    // Reset draft when switching tabs or when field set changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, builtin, activeCustom?.id, activeCustom?.fields.length]);

  async function saveSettings(next: CvSettings) {
    setError("");
    setStatus("");
    try {
      const saved = await adminJson<CvSettings>("/api/admin/cv", "PUT", next);
      setSettings({ ...defaultSettings, ...saved });
      setStatus("Section title saved.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save section title.");
    }
  }

  async function addEntry() {
    if (!builtin) return;
    setError("");
    setStatus("");
    try {
      await adminJson(builtin.endpoint, "POST", payload(builtin.fields, draft, rows[builtin.id].length));
      setDraft(blank(builtin.fields));
      await load();
      setStatus("Added.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not add that entry.");
    }
  }

  async function saveEntry(row: Row, values: Record<string, string | number>) {
    if (!builtin) return;
    setError("");
    setStatus("");
    try {
      await adminJson(builtin.endpoint, "PUT", payload(builtin.fields, values, row.position, row.id));
      await load();
      setStatus("Saved.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save that entry.");
    }
  }

  async function deleteEntry(id: number) {
    if (!builtin) return;
    if (!window.confirm("Delete this entry?")) return;
    setError("");
    try {
      await adminJson(builtin.endpoint, "DELETE", { id });
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not delete that entry.");
    }
  }

  async function dropOn(targetId: number) {
    if (!builtin || dragId === null || dragId === targetId) {
      setDragId(null);
      return;
    }
    const list = [...rows[builtin.id]];
    const from = list.findIndex((row) => row.id === dragId);
    const to = list.findIndex((row) => row.id === targetId);
    if (from < 0 || to < 0) {
      setDragId(null);
      return;
    }
    const [item] = list.splice(from, 1);
    list.splice(to, 0, item);
    setRows({ ...rows, [builtin.id]: list });
    setDragId(null);
    setError("");
    setStatus("");
    try {
      await Promise.all(
        list.map((row, position) =>
          adminJson(builtin.endpoint, "PUT", payload(builtin.fields, row, position, row.id)),
        ),
      );
      await load();
      setStatus("Order saved.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not reorder.");
      await load();
    }
  }

  async function createCustomSection() {
    setError("");
    setStatus("");
    try {
      const section = await adminJson<CustomSection>("/api/admin/cv/sections", "POST", {
        title: "NEW SECTION",
        column: "left",
        layout: "stack",
      });
      await load();
      setTab(`custom:${section.id}`);
      setStatus("Custom section created. Add fields, then entries.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not create section.");
    }
  }

  async function saveCustomSection(section: CustomSection) {
    setError("");
    setStatus("");
    try {
      await adminJson("/api/admin/cv/sections", "PUT", {
        id: section.id,
        title: section.title,
        column: section.column,
        layout: section.layout,
        position: section.position,
      });
      await load();
      setStatus("Section settings saved.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save section.");
    }
  }

  async function deleteCustomSection(id: number) {
    if (!window.confirm("Delete this custom section and all its entries?")) return;
    setError("");
    try {
      await adminJson("/api/admin/cv/sections", "DELETE", { id });
      setTab("education");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not delete section.");
    }
  }

  async function addCustomField() {
    if (!activeCustom || !newFieldLabel.trim()) return;
    setError("");
    setStatus("");
    try {
      await adminJson("/api/admin/cv/sections/fields", "POST", {
        sectionId: activeCustom.id,
        label: newFieldLabel.trim(),
        role: newFieldRole,
        multiline: newFieldMultiline,
      });
      setNewFieldLabel("");
      setNewFieldRole("body");
      setNewFieldMultiline(false);
      await load();
      setStatus("Field added.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not add field.");
    }
  }

  async function saveCustomField(field: CustomField) {
    setError("");
    setStatus("");
    try {
      await adminJson("/api/admin/cv/sections/fields", "PUT", field);
      await load();
      setStatus("Field saved.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save field.");
    }
  }

  async function deleteCustomField(id: number) {
    if (!window.confirm("Delete this field?")) return;
    setError("");
    try {
      await adminJson("/api/admin/cv/sections/fields", "DELETE", { id });
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not delete field.");
    }
  }

  async function addCustomEntry() {
    if (!activeCustom) return;
    setError("");
    setStatus("");
    try {
      await adminJson("/api/admin/cv/sections/entries", "POST", {
        sectionId: activeCustom.id,
        values: customDraft.values,
        spacingAfter: customDraft.spacingAfter,
      });
      setCustomDraft(blankCustom(activeCustom.fields));
      await load();
      setStatus("Entry added.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not add entry.");
    }
  }

  async function saveCustomEntry(entry: CustomEntry, values: Record<string, string>, spacingAfter: number) {
    setError("");
    setStatus("");
    try {
      await adminJson("/api/admin/cv/sections/entries", "PUT", {
        id: entry.id,
        values,
        spacingAfter,
        position: entry.position,
      });
      await load();
      setStatus("Entry saved.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save entry.");
    }
  }

  async function deleteCustomEntry(id: number) {
    if (!window.confirm("Delete this entry?")) return;
    setError("");
    try {
      await adminJson("/api/admin/cv/sections/entries", "DELETE", { id });
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not delete entry.");
    }
  }

  async function dropCustomEntry(targetId: number) {
    if (!activeCustom || dragId === null || dragId === targetId) {
      setDragId(null);
      return;
    }
    const list = [...activeCustom.entries];
    const from = list.findIndex((row) => row.id === dragId);
    const to = list.findIndex((row) => row.id === targetId);
    if (from < 0 || to < 0) {
      setDragId(null);
      return;
    }
    const [item] = list.splice(from, 1);
    list.splice(to, 0, item);
    setCustomSections(
      customSections.map((section) =>
        section.id === activeCustom.id ? { ...section, entries: list } : section,
      ),
    );
    setDragId(null);
    try {
      await Promise.all(
        list.map((entry, position) =>
          adminJson("/api/admin/cv/sections/entries", "PUT", {
            id: entry.id,
            values: entry.values,
            spacingAfter: entry.spacingAfter,
            position,
          }),
        ),
      );
      await load();
      setStatus("Order saved.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not reorder.");
      await load();
    }
  }

  return (
    <div>
      <h1 className="admin-title">CV</h1>
      <p className="admin-lead">
        Manage built-in tabs, or create custom sections with your own fields, layout, and column.
      </p>
      <div className="admin-tabs">
        {builtinTabs.map((item) => (
          <button
            key={item.id}
            className={`admin-btn${item.id === tab ? " active" : ""}`}
            type="button"
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
        {customSections.map((section) => (
          <button
            key={section.id}
            className={`admin-btn${tab === `custom:${section.id}` ? " active" : ""}`}
            type="button"
            onClick={() => setTab(`custom:${section.id}`)}
          >
            {section.title || "Custom"}
          </button>
        ))}
        <button className="admin-btn" type="button" onClick={createCustomSection}>
          + Custom section
        </button>
      </div>

      {builtin ? (
        <>
          <div className="admin-card admin-stack" style={{ marginBottom: 16 }}>
            <strong>Section title</strong>
            <label className="admin-field">
              Shown on the public CV
              <input
                value={settings[builtin.titleKey]}
                onChange={(event) =>
                  setSettings({ ...settings, [builtin.titleKey]: event.target.value })
                }
              />
            </label>
            <button className="admin-btn primary" type="button" onClick={() => saveSettings(settings)}>
              Save title
            </button>
          </div>

          <div className="admin-stack">
            {rows[builtin.id].map((row) => (
              <EntryCard
                key={row.id}
                row={row}
                fields={builtin.fields}
                dragging={dragId === row.id}
                onDragStart={() => setDragId(row.id)}
                onDragEnd={() => setDragId(null)}
                onDrop={() => dropOn(row.id)}
                onSave={(values) => saveEntry(row, values)}
                onDelete={() => deleteEntry(row.id)}
              />
            ))}

            <div className="admin-card admin-stack">
              <strong>New {builtin.label.toLowerCase()} entry</strong>
              {builtin.fields.map((field) => (
                <label className="admin-field" key={field.key}>
                  {field.label}
                  {field.multiline ? (
                    <textarea
                      value={String(draft[field.key] ?? "")}
                      onChange={(event) => setDraft({ ...draft, [field.key]: event.target.value })}
                    />
                  ) : (
                    <input
                      value={String(draft[field.key] ?? "")}
                      onChange={(event) => setDraft({ ...draft, [field.key]: event.target.value })}
                    />
                  )}
                </label>
              ))}
              <SpacingInput
                value={Number(draft.spacingAfter ?? 0.55)}
                onChange={(next) => setDraft({ ...draft, spacingAfter: next })}
              />
              <button className="admin-btn" type="button" onClick={addEntry}>
                Add
              </button>
            </div>
          </div>
        </>
      ) : null}

      {activeCustom ? (
        <div className="admin-stack">
          <div className="admin-card admin-stack">
            <strong>Custom section settings</strong>
            <label className="admin-field">
              Title
              <input
                value={activeCustom.title}
                onChange={(event) =>
                  setCustomSections(
                    customSections.map((section) =>
                      section.id === activeCustom.id
                        ? { ...section, title: event.target.value }
                        : section,
                    ),
                  )
                }
              />
            </label>
            <label className="admin-field">
              Column
              <select
                value={activeCustom.column}
                onChange={(event) =>
                  setCustomSections(
                    customSections.map((section) =>
                      section.id === activeCustom.id
                        ? { ...section, column: event.target.value as "left" | "right" }
                        : section,
                    ),
                  )
                }
              >
                <option value="left">Left (under Education / Research / Awards)</option>
                <option value="right">Right (under Experience)</option>
              </select>
            </label>
            <label className="admin-field">
              Layout
              <select
                value={activeCustom.layout}
                onChange={(event) =>
                  setCustomSections(
                    customSections.map((section) =>
                      section.id === activeCustom.id
                        ? {
                            ...section,
                            layout: event.target.value as CustomSection["layout"],
                          }
                        : section,
                    ),
                  )
                }
              >
                <option value="stack">Stack (like Research)</option>
                <option value="dated">Dated row (like Education / Awards)</option>
                <option value="inline">Inline (like Experience)</option>
              </select>
            </label>
            <div className="admin-actions">
              <button
                className="admin-btn primary"
                type="button"
                onClick={() => saveCustomSection(activeCustom)}
              >
                Save section
              </button>
              <button
                className="admin-btn danger"
                type="button"
                onClick={() => deleteCustomSection(activeCustom.id)}
              >
                Delete section
              </button>
            </div>
          </div>

          <div className="admin-card admin-stack">
            <strong>Fields for this section</strong>
            <p className="admin-muted" style={{ margin: 0 }}>
              Role controls public styling: date (left column), title (strong), body (light).
            </p>
            {activeCustom.fields.map((field) => (
              <FieldCard
                key={field.id}
                field={field}
                onSave={saveCustomField}
                onDelete={() => deleteCustomField(field.id)}
              />
            ))}
            <div className="admin-stack" style={{ borderTop: "1px solid #e5e5e5", paddingTop: 12 }}>
              <strong>Add field</strong>
              <label className="admin-field">
                Label
                <input value={newFieldLabel} onChange={(event) => setNewFieldLabel(event.target.value)} />
              </label>
              <label className="admin-field">
                Role
                <select
                  value={newFieldRole}
                  onChange={(event) => setNewFieldRole(event.target.value as CustomField["role"])}
                >
                  <option value="date">Date</option>
                  <option value="title">Title</option>
                  <option value="body">Body</option>
                </select>
              </label>
              <label className="admin-field" style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <input
                  type="checkbox"
                  checked={newFieldMultiline}
                  onChange={(event) => setNewFieldMultiline(event.target.checked)}
                />
                Multiline
              </label>
              <button className="admin-btn" type="button" onClick={addCustomField}>
                Add field
              </button>
            </div>
          </div>

          {activeCustom.fields.length === 0 ? (
            <p className="admin-muted">Add at least one field before creating entries.</p>
          ) : (
            <>
              {activeCustom.entries.map((entry) => (
                <CustomEntryCard
                  key={entry.id}
                  entry={entry}
                  fields={activeCustom.fields}
                  dragging={dragId === entry.id}
                  onDragStart={() => setDragId(entry.id)}
                  onDragEnd={() => setDragId(null)}
                  onDrop={() => dropCustomEntry(entry.id)}
                  onSave={(values, spacingAfter) => saveCustomEntry(entry, values, spacingAfter)}
                  onDelete={() => deleteCustomEntry(entry.id)}
                />
              ))}

              <div className="admin-card admin-stack">
                <strong>New entry</strong>
                {activeCustom.fields.map((field) => (
                  <label className="admin-field" key={field.key}>
                    {field.label}
                    {field.multiline ? (
                      <textarea
                        value={customDraft.values[field.key] ?? ""}
                        onChange={(event) =>
                          setCustomDraft({
                            ...customDraft,
                            values: { ...customDraft.values, [field.key]: event.target.value },
                          })
                        }
                      />
                    ) : (
                      <input
                        value={customDraft.values[field.key] ?? ""}
                        onChange={(event) =>
                          setCustomDraft({
                            ...customDraft,
                            values: { ...customDraft.values, [field.key]: event.target.value },
                          })
                        }
                      />
                    )}
                  </label>
                ))}
                <SpacingInput
                  value={customDraft.spacingAfter}
                  onChange={(next) => setCustomDraft({ ...customDraft, spacingAfter: next })}
                />
                <button className="admin-btn" type="button" onClick={addCustomEntry}>
                  Add entry
                </button>
              </div>
            </>
          )}
        </div>
      ) : null}

      {error ? <p className="admin-error">{error}</p> : null}
      {status ? <p className="admin-ok">{status}</p> : null}
    </div>
  );
}

function EntryCard({
  row,
  fields,
  dragging,
  onDragStart,
  onDragEnd,
  onDrop,
  onSave,
  onDelete,
}: {
  row: Row;
  fields: Field[];
  dragging: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
  onDrop: () => void;
  onSave: (values: Record<string, string | number>) => void;
  onDelete: () => void;
}) {
  const [values, setValues] = useState<Record<string, string | number>>(row);

  useEffect(() => {
    setValues(row);
  }, [row]);

  return (
    <div
      className={`admin-card admin-stack admin-sortable${dragging ? " is-dragging" : ""}`}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        onDrop();
      }}
    >
      <div className="admin-sortable-head">
        <button
          type="button"
          className="admin-drag-handle"
          draggable
          title="Drag to reorder"
          aria-label="Drag to reorder"
          onDragStart={(event) => {
            event.dataTransfer.effectAllowed = "move";
            onDragStart();
          }}
          onDragEnd={onDragEnd}
        >
          ⋮⋮
        </button>
        <span className="admin-muted">Drag to reorder</span>
      </div>
      {fields.map((field) => (
        <label className="admin-field" key={field.key}>
          {field.label}
          {field.multiline ? (
            <textarea
              value={String(values[field.key] ?? "")}
              onChange={(event) => setValues({ ...values, [field.key]: event.target.value })}
            />
          ) : (
            <input
              value={String(values[field.key] ?? "")}
              onChange={(event) => setValues({ ...values, [field.key]: event.target.value })}
            />
          )}
        </label>
      ))}
      <SpacingInput
        value={Number(values.spacingAfter ?? 0.55)}
        onChange={(next) => setValues({ ...values, spacingAfter: next })}
      />
      <div className="admin-actions">
        <button className="admin-btn primary" type="button" onClick={() => onSave(values)}>
          Save
        </button>
        <button className="admin-btn danger" type="button" onClick={onDelete}>
          Delete
        </button>
      </div>
    </div>
  );
}

function FieldCard({
  field,
  onSave,
  onDelete,
}: {
  field: CustomField;
  onSave: (field: CustomField) => void;
  onDelete: () => void;
}) {
  const [draft, setDraft] = useState(field);
  useEffect(() => setDraft(field), [field]);

  return (
    <div className="admin-card admin-stack" style={{ background: "#fafafa" }}>
      <label className="admin-field">
        Label
        <input
          value={draft.label}
          onChange={(event) => setDraft({ ...draft, label: event.target.value })}
        />
      </label>
      <label className="admin-field">
        Role
        <select
          value={draft.role}
          onChange={(event) => setDraft({ ...draft, role: event.target.value as CustomField["role"] })}
        >
          <option value="date">Date</option>
          <option value="title">Title</option>
          <option value="body">Body</option>
        </select>
      </label>
      <label className="admin-field" style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <input
          type="checkbox"
          checked={draft.multiline}
          onChange={(event) => setDraft({ ...draft, multiline: event.target.checked })}
        />
        Multiline
      </label>
      <div className="admin-actions">
        <button className="admin-btn primary" type="button" onClick={() => onSave(draft)}>
          Save field
        </button>
        <button className="admin-btn danger" type="button" onClick={onDelete}>
          Delete field
        </button>
      </div>
    </div>
  );
}

function CustomEntryCard({
  entry,
  fields,
  dragging,
  onDragStart,
  onDragEnd,
  onDrop,
  onSave,
  onDelete,
}: {
  entry: CustomEntry;
  fields: CustomField[];
  dragging: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
  onDrop: () => void;
  onSave: (values: Record<string, string>, spacingAfter: number) => void;
  onDelete: () => void;
}) {
  const [values, setValues] = useState(entry.values);
  const [spacingAfter, setSpacingAfter] = useState(entry.spacingAfter);

  useEffect(() => {
    setValues(entry.values);
    setSpacingAfter(entry.spacingAfter);
  }, [entry]);

  return (
    <div
      className={`admin-card admin-stack admin-sortable${dragging ? " is-dragging" : ""}`}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        onDrop();
      }}
    >
      <div className="admin-sortable-head">
        <button
          type="button"
          className="admin-drag-handle"
          draggable
          title="Drag to reorder"
          aria-label="Drag to reorder"
          onDragStart={(event) => {
            event.dataTransfer.effectAllowed = "move";
            onDragStart();
          }}
          onDragEnd={onDragEnd}
        >
          ⋮⋮
        </button>
        <span className="admin-muted">Drag to reorder</span>
      </div>
      {fields.map((field) => (
        <label className="admin-field" key={field.key}>
          {field.label}
          {field.multiline ? (
            <textarea
              value={values[field.key] ?? ""}
              onChange={(event) => setValues({ ...values, [field.key]: event.target.value })}
            />
          ) : (
            <input
              value={values[field.key] ?? ""}
              onChange={(event) => setValues({ ...values, [field.key]: event.target.value })}
            />
          )}
        </label>
      ))}
      <SpacingInput value={spacingAfter} onChange={setSpacingAfter} />
      <div className="admin-actions">
        <button
          className="admin-btn primary"
          type="button"
          onClick={() => onSave(values, spacingAfter)}
        >
          Save
        </button>
        <button className="admin-btn danger" type="button" onClick={onDelete}>
          Delete
        </button>
      </div>
    </div>
  );
}
