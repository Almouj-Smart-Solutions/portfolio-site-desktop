"use client";

import { useEffect, useState } from "react";
import SpacingInput from "@/components/admin/SpacingInput";
import { adminJson } from "@/lib/admin-fetch";

type Tab = "education" | "research" | "awards" | "experience";

type Field = { key: string; label: string; multiline?: boolean };

type Row = { id: number; position: number; spacingAfter: number } & Record<string, string | number>;

type CvSettings = {
  educationTitle: string;
  researchTitle: string;
  awardsTitle: string;
  experienceTitle: string;
};

const defaultSettings: CvSettings = {
  educationTitle: "EDUCATION",
  researchTitle: "RESEARCH INTEREST(S)",
  awardsTitle: "AWARD and HONOR",
  experienceTitle: "PROFESSIONAL EXPERIENCE",
};

const tabs: {
  id: Tab;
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

export default function CvAdminPage() {
  const [tab, setTab] = useState<Tab>("education");
  const [rows, setRows] = useState<Record<Tab, Row[]>>({
    education: [],
    research: [],
    awards: [],
    experience: [],
  });
  const [settings, setSettings] = useState<CvSettings>(defaultSettings);
  const [draft, setDraft] = useState<Record<string, string | number>>(blank(tabs[0].fields));
  const [dragId, setDragId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  const current = tabs.find((item) => item.id === tab)!;

  async function load() {
    const data = await adminJson<{
      education: Row[];
      research: Row[];
      awards: Row[];
      experience: Row[];
      settings?: CvSettings;
    }>("/api/admin/cv");
    setRows({
      education: data.education,
      research: data.research,
      awards: data.awards,
      experience: data.experience,
    });
    if (data.settings) setSettings({ ...defaultSettings, ...data.settings });
  }

  useEffect(() => {
    load().catch((reason: Error) => setError(reason.message));
  }, []);

  useEffect(() => {
    setDraft(blank(current.fields));
    // Reset draft when switching tabs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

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
    setError("");
    setStatus("");
    try {
      await adminJson(current.endpoint, "POST", payload(current.fields, draft, rows[tab].length));
      setDraft(blank(current.fields));
      await load();
      setStatus("Added.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not add that entry.");
    }
  }

  async function saveEntry(row: Row, values: Record<string, string | number>) {
    setError("");
    setStatus("");
    try {
      await adminJson(current.endpoint, "PUT", payload(current.fields, values, row.position, row.id));
      await load();
      setStatus("Saved.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save that entry.");
    }
  }

  async function deleteEntry(id: number) {
    if (!window.confirm("Delete this entry?")) return;
    setError("");
    try {
      await adminJson(current.endpoint, "DELETE", { id });
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not delete that entry.");
    }
  }

  async function dropOn(targetId: number) {
    if (dragId === null || dragId === targetId) {
      setDragId(null);
      return;
    }
    const list = [...rows[tab]];
    const from = list.findIndex((row) => row.id === dragId);
    const to = list.findIndex((row) => row.id === targetId);
    if (from < 0 || to < 0) {
      setDragId(null);
      return;
    }
    const [item] = list.splice(from, 1);
    list.splice(to, 0, item);
    setRows({ ...rows, [tab]: list });
    setDragId(null);
    setError("");
    setStatus("");
    try {
      await Promise.all(
        list.map((row, position) =>
          adminJson(current.endpoint, "PUT", payload(current.fields, row, position, row.id)),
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
        Manage every CV tab: section titles, entry fields, drag to reorder, and line spacing after each
        item.
      </p>
      <div className="admin-tabs">
        {tabs.map((item) => (
          <button
            key={item.id}
            className={`admin-btn${item.id === tab ? " active" : ""}`}
            type="button"
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="admin-card admin-stack" style={{ marginBottom: 16 }}>
        <strong>Section title</strong>
        <label className="admin-field">
          Shown on the public CV
          <input
            value={settings[current.titleKey]}
            onChange={(event) =>
              setSettings({ ...settings, [current.titleKey]: event.target.value })
            }
          />
        </label>
        <button className="admin-btn primary" type="button" onClick={() => saveSettings(settings)}>
          Save title
        </button>
      </div>

      <div className="admin-stack">
        {rows[tab].map((row) => (
          <EntryCard
            key={row.id}
            row={row}
            fields={current.fields}
            dragging={dragId === row.id}
            onDragStart={() => setDragId(row.id)}
            onDragEnd={() => setDragId(null)}
            onDrop={() => dropOn(row.id)}
            onSave={(values) => saveEntry(row, values)}
            onDelete={() => deleteEntry(row.id)}
          />
        ))}

        <div className="admin-card admin-stack">
          <strong>New {current.label.toLowerCase()} entry</strong>
          {current.fields.map((field) => (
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
