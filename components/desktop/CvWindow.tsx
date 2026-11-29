import styles from "./CvWindow.module.css";
import type {
  AwardEntry,
  CvCustomEntryView,
  CvCustomFieldView,
  CvCustomSectionView,
  CvSettingsView,
  EducationEntry,
  ExperienceEntry,
  ResearchEntry,
} from "@/lib/portfolio-types";

function roleClass(role: CvCustomFieldView["role"]) {
  if (role === "title") return styles.itemTitle;
  if (role === "date") return styles.entryDate;
  return styles.itemDesc;
}

function CustomEntry({
  entry,
  fields,
  layout,
}: {
  entry: CvCustomEntryView;
  fields: CvCustomFieldView[];
  layout: CvCustomSectionView["layout"];
}) {
  const dateField = fields.find((field) => field.role === "date");
  const contentFields = fields.filter((field) => field.role !== "date");
  const effectiveLayout =
    layout === "dated" || (layout !== "inline" && dateField) ? "dated" : layout;

  if (effectiveLayout === "dated") {
    return (
      <div className={styles.entryRow} style={{ marginBottom: `${entry.spacingAfter}em` }}>
        <span className={styles.entryDate}>
          {dateField ? entry.values[dateField.key] ?? "" : ""}
        </span>
        <div className={styles.entryContent}>
          {contentFields.map((field) => {
            const text = entry.values[field.key] ?? "";
            if (!text) return null;
            if (field.multiline) {
              const lines = text.split("\n");
              return lines.map((line, index) => (
                <div key={`${field.key}-${index}`} style={index > 0 ? { marginTop: 2 } : undefined}>
                  <span className={roleClass(field.role)}>{line}</span>
                </div>
              ));
            }
            return (
              <div key={field.key}>
                <span className={roleClass(field.role)}>{text}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (effectiveLayout === "inline") {
    const parts = contentFields
      .map((field) => ({ field, text: (entry.values[field.key] ?? "").trim() }))
      .filter((part) => part.text);
    return (
      <div className={styles.entryRow} style={{ marginBottom: `${entry.spacingAfter}em` }}>
        {dateField ? (
          <span className={styles.entryDate}>{entry.values[dateField.key] ?? ""}</span>
        ) : (
          <span className={styles.entryDate} />
        )}
        <div className={styles.entryContent}>
          {parts.map((part, index) => (
            <span key={part.field.key}>
              {index > 0 ? ", " : null}
              <span className={roleClass(part.field.role)}>{part.text}</span>
            </span>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.researchItem} style={{ marginBottom: `${entry.spacingAfter}em` }}>
      {fields.map((field) => {
        const text = entry.values[field.key] ?? "";
        if (!text) return null;
        if (field.multiline) {
          return text.split("\n").map((line, index) => (
            <div key={`${field.key}-${index}`}>
              <span className={roleClass(field.role)}>{line}</span>
            </div>
          ));
        }
        return (
          <div key={field.key}>
            <span className={roleClass(field.role)}>{text}</span>
          </div>
        );
      })}
    </div>
  );
}

function CustomSectionBlock({ section }: { section: CvCustomSectionView }) {
  if (!section.entries.length) return null;
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>{section.title}</h2>
      <div className={section.layout === "stack" ? styles.researchList : styles.entryList}>
        {section.entries.map((entry) => (
          <CustomEntry
            key={entry.id}
            entry={entry}
            fields={section.fields}
            layout={section.layout}
          />
        ))}
      </div>
    </section>
  );
}

export default function CvWindow({
  education,
  research,
  awards,
  experience,
  settings,
  customSections = [],
}: {
  education: EducationEntry[];
  research: ResearchEntry[];
  awards: AwardEntry[];
  experience: ExperienceEntry[];
  settings: CvSettingsView;
  customSections?: CvCustomSectionView[];
}) {
  const leftCustom = customSections
    .filter((section) => section.column === "left")
    .sort((a, b) => a.position - b.position);
  const rightCustom = customSections
    .filter((section) => section.column === "right")
    .sort((a, b) => a.position - b.position);

  return (
    <div className={styles.cvContainer}>
      <div className={styles.cvGrid}>
        <div className={styles.columnLeft}>
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>{settings.educationTitle}</h2>
            <div className={styles.entryList}>
              {education.map((item) => (
                <div
                  className={styles.entryRow}
                  key={item.id}
                  style={{ marginBottom: `${item.spacingAfter}em` }}
                >
                  <span className={styles.entryDate}>{item.dateRange}</span>
                  <div className={styles.entryContent}>
                    <div className={styles.itemTitle}>{item.degree}</div>
                    <div className={styles.itemDesc}>{item.institution}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>{settings.researchTitle}</h2>
            <div className={styles.researchList}>
              {research.map((item) => (
                <div
                  className={styles.researchItem}
                  key={item.id}
                  style={{ marginBottom: `${item.spacingAfter}em` }}
                >
                  <div className={styles.itemTitle}>{item.title}</div>
                  <div className={styles.itemDesc}>{item.description}</div>
                </div>
              ))}
            </div>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>{settings.awardsTitle}</h2>
            <div className={styles.entryList}>
              {awards.map((item) => {
                const [first, ...rest] = item.description.split("\n");
                return (
                  <div
                    className={styles.entryRow}
                    key={item.id}
                    style={{ marginBottom: `${item.spacingAfter}em` }}
                  >
                    <span className={styles.entryDate}>{item.year}</span>
                    <div className={styles.entryContent}>
                      <div>
                        <span className={styles.itemTitle}>{item.title}</span>{" "}
                        <span className={styles.itemDesc}>{first}</span>
                      </div>
                      {rest.map((line) => (
                        <div key={line} style={{ marginTop: 2 }}>
                          <span className={styles.itemDesc}>{line}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {leftCustom.map((section) => (
            <CustomSectionBlock key={section.id} section={section} />
          ))}
        </div>

        <div className={styles.columnRight}>
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>{settings.experienceTitle}</h2>
            <div className={styles.entryList}>
              {experience.map((item) => (
                <div
                  className={styles.entryRow}
                  key={item.id}
                  style={{ marginBottom: `${item.spacingAfter}em` }}
                >
                  <span className={styles.entryDate}>{item.dateRange}</span>
                  <div className={styles.entryContent}>
                    <span className={styles.itemTitle}>{item.organization}</span>,{" "}
                    <span className={styles.itemDescInline}>{item.location}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {rightCustom.map((section) => (
            <CustomSectionBlock key={section.id} section={section} />
          ))}
        </div>
      </div>
    </div>
  );
}
