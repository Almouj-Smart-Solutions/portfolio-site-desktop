import type { CSSProperties } from "react";
import styles from "./AboutWindow.module.css";
import type { AboutView } from "@/lib/portfolio-types";

export default function AboutWindow({
  html,
  lineHeight = 1.52,
  paragraphSpacing = 0.75,
}: Partial<AboutView> & { html: string }) {
  const style = {
    lineHeight,
    ["--about-line-height"]: String(lineHeight),
    ["--about-paragraph-spacing"]: `${paragraphSpacing}em`,
  } as CSSProperties;

  return (
    <div
      className={styles.aboutContainer}
      style={style}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
