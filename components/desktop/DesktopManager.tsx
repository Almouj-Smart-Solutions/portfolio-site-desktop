"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import MacWindow from "./MacWindow";
import AboutWindow from "./AboutWindow";
import CvWindow from "./CvWindow";
import WorkWindow from "./WorkWindow";
import DesktopFooter from "./DesktopFooter";
import type { PortfolioContent } from "@/lib/portfolio-types";
import styles from "./DesktopManager.module.css";

export type WindowId = "about" | "cv" | "work";

const RTF_ICON = "/assets/homepage/about-me.svg";
const WORK_ICON = "/assets/homepage/work-volume.svg";

interface WindowState {
  isOpen: boolean;
  isMinimized: boolean;
  isMaximized: boolean;
  zIndex: number;
}

export interface DesktopManagerProps {
  initialOpenWindow?: WindowId | null;
  initialSlug?: string | null;
  content: PortfolioContent;
}

export default function DesktopManager({
  initialOpenWindow = null,
  content,
}: DesktopManagerProps) {
  const [windows, setWindows] = useState<Record<WindowId, WindowState>>({
    about: {
      isOpen: initialOpenWindow === "about",
      isMinimized: false,
      isMaximized: false,
      zIndex: initialOpenWindow === "about" ? 220 : 200,
    },
    cv: {
      isOpen: initialOpenWindow === "cv",
      isMinimized: false,
      isMaximized: false,
      zIndex: initialOpenWindow === "cv" ? 220 : 200,
    },
    work: {
      isOpen: initialOpenWindow === "work",
      isMinimized: false,
      isMaximized: false,
      zIndex: initialOpenWindow === "work" ? 220 : 200,
    },
  });

  const [activeWindowId, setActiveWindowId] = useState<WindowId | null>(initialOpenWindow);
  const [highestZIndex, setHighestZIndex] = useState<number>(220);
  const [footerOverlay, setFooterOverlay] = useState(false);
  const [overlayMinHeight, setOverlayMinHeight] = useState<number | undefined>();

  const overlayRef = useRef<HTMLDivElement>(null);
  const overlayInnerRef = useRef<HTMLDivElement>(null);

  const focusWindow = (id: WindowId) => {
    setActiveWindowId(id);
    setHighestZIndex((prev) => {
      const nextZ = prev + 1;
      setWindows((w) => ({
        ...w,
        [id]: {
          ...w[id],
          zIndex: nextZ,
          isMinimized: false,
        },
      }));
      return nextZ;
    });
  };

  const openWindow = (id: WindowId) => {
    setHighestZIndex((prev) => {
      const nextZ = prev + 1;
      setWindows((w) => ({
        ...w,
        [id]: {
          isOpen: true,
          isMinimized: false,
          isMaximized: w[id].isMaximized,
          zIndex: nextZ,
        },
      }));
      setActiveWindowId(id);
      return nextZ;
    });
    requestAnimationFrame(() => {
      if (overlayRef.current) overlayRef.current.scrollTop = 0;
    });
  };

  const closeWindow = (id: WindowId) => {
    setWindows((w) => ({
      ...w,
      [id]: { ...w[id], isOpen: false, isMinimized: false },
    }));
    if (activeWindowId === id) {
      const remainingOpen = Object.entries(windows).filter(
        ([wId, state]) => wId !== id && state.isOpen && !state.isMinimized
      );
      if (remainingOpen.length > 0) {
        remainingOpen.sort((a, b) => b[1].zIndex - a[1].zIndex);
        setActiveWindowId(remainingOpen[0][0] as WindowId);
      } else {
        setActiveWindowId(null);
      }
    }
  };

  const minimizeWindow = (id: WindowId) => {
    setWindows((w) => ({
      ...w,
      [id]: { ...w[id], isMinimized: true },
    }));
    if (activeWindowId === id) {
      const remainingOpen = Object.entries(windows).filter(
        ([wId, state]) => wId !== id && state.isOpen && !state.isMinimized
      );
      if (remainingOpen.length > 0) {
        remainingOpen.sort((a, b) => b[1].zIndex - a[1].zIndex);
        setActiveWindowId(remainingOpen[0][0] as WindowId);
      } else {
        setActiveWindowId(null);
      }
    }
  };

  const maximizeWindow = (id: WindowId) => {
    focusWindow(id);
    setWindows((w) => ({
      ...w,
      [id]: { ...w[id], isMaximized: !w[id].isMaximized },
    }));
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "w")) {
        if (activeWindowId) {
          e.preventDefault();
          closeWindow(activeWindowId);
        }
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "m") {
        if (activeWindowId) {
          e.preventDefault();
          minimizeWindow(activeWindowId);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeWindowId]);

  const isAnyWindowOpen = Object.values(windows).some((w) => w.isOpen && !w.isMinimized);

  const updateOverlayHeight = useCallback(() => {
    const inner = overlayInnerRef.current;
    if (!inner) return;
    const nodes = inner.querySelectorAll<HTMLElement>("[data-mac-window]");
    let maxBottom = typeof window !== "undefined" ? window.innerHeight : 0;
    nodes.forEach((el) => {
      const top = el.offsetTop;
      const height = el.offsetHeight;
      maxBottom = Math.max(maxBottom, top + height + 96);
    });
    setOverlayMinHeight(maxBottom);
  }, []);

  useEffect(() => {
    if (!isAnyWindowOpen) {
      setOverlayMinHeight(undefined);
      return;
    }

    updateOverlayHeight();

    const inner = overlayInnerRef.current;
    if (!inner) return;

    const ro = new ResizeObserver(() => updateOverlayHeight());
    ro.observe(inner);
    inner.querySelectorAll("[data-mac-window]").forEach((node) => ro.observe(node));

    const mo = new MutationObserver(() => {
      inner.querySelectorAll("[data-mac-window]").forEach((node) => ro.observe(node));
      updateOverlayHeight();
    });
    mo.observe(inner, { childList: true, subtree: true });

    window.addEventListener("resize", updateOverlayHeight);
    return () => {
      ro.disconnect();
      mo.disconnect();
      window.removeEventListener("resize", updateOverlayHeight);
    };
  }, [isAnyWindowOpen, windows, updateOverlayHeight]);

  const closeAllOpenWindows = () => {
    setWindows((w) => {
      const next = { ...w };
      (Object.keys(next) as WindowId[]).forEach((id) => {
        if (next[id].isOpen) {
          next[id] = { ...next[id], isOpen: false, isMinimized: false };
        }
      });
      return next;
    });
    setActiveWindowId(null);
  };

  const isBackgroundTarget = (el: EventTarget | null) => {
    if (!(el instanceof HTMLElement)) return false;
    if (el.closest("[data-mac-window]")) return false;
    if (el.closest("[data-desktop-footer]")) return false;
    if (el.closest("[data-desktop-icon]")) return false;
    return true;
  };

  const backgroundCloseIntentRef = useRef(false);

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    backgroundCloseIntentRef.current = isBackgroundTarget(e.target);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isAnyWindowOpen || !backgroundCloseIntentRef.current) return;
    if (!isBackgroundTarget(e.target)) return;
    closeAllOpenWindows();
  };

  const windowLayer = (
    <>
      <MacWindow
        id="about"
        title="about me"
        variant="about"
        isOpen={windows.about.isOpen}
        isMinimized={windows.about.isMinimized}
        isMaximized={windows.about.isMaximized}
        isActive={activeWindowId === "about"}
        zIndex={windows.about.zIndex}
        initialPosition={{ x: 60, y: 55 }}
        initialSize={{ width: 1040, height: 520 }}
        onClose={() => closeWindow("about")}
        onMinimize={() => minimizeWindow("about")}
        onMaximize={() => maximizeWindow("about")}
        onFocus={() => focusWindow("about")}
        onLayoutChange={updateOverlayHeight}
      >
        <AboutWindow
          html={content.about?.html ?? content.aboutHtml}
          lineHeight={content.about?.lineHeight}
          paragraphSpacing={content.about?.paragraphSpacing}
        />
      </MacWindow>

      <MacWindow
        id="cv"
        title="cv"
        variant="cv"
        isOpen={windows.cv.isOpen}
        isMinimized={windows.cv.isMinimized}
        isMaximized={windows.cv.isMaximized}
        isActive={activeWindowId === "cv"}
        zIndex={windows.cv.zIndex}
        initialPosition={{ x: 80, y: 55 }}
        initialSize={{ width: 620, height: 780 }}
        onClose={() => closeWindow("cv")}
        onMinimize={() => minimizeWindow("cv")}
        onMaximize={() => maximizeWindow("cv")}
        onFocus={() => focusWindow("cv")}
        onLayoutChange={updateOverlayHeight}
      >
        <CvWindow
          education={content.education}
          research={content.research}
          awards={content.awards}
          experience={content.experience}
          settings={content.cvSettings}
          customSections={content.customCvSections}
        />
      </MacWindow>

      <MacWindow
        id="work"
        title="work volume"
        variant="work"
        isOpen={windows.work.isOpen}
        isMinimized={windows.work.isMinimized}
        isMaximized={windows.work.isMaximized}
        isActive={activeWindowId === "work"}
        zIndex={windows.work.zIndex}
        initialPosition={{ x: 80, y: 40 }}
        initialSize={{ width: 1100, height: 760 }}
        onClose={() => closeWindow("work")}
        onMinimize={() => minimizeWindow("work")}
        onMaximize={() => maximizeWindow("work")}
        onFocus={() => focusWindow("work")}
        onLayoutChange={updateOverlayHeight}
      >
        <WorkWindow projects={content.projects} />
      </MacWindow>
    </>
  );

  return (
    <div
      className={styles.desktopCanvas}
      onMouseDown={handleCanvasMouseDown}
      onClick={handleCanvasClick}
    >
      <div
        className={`${styles.desktopIconsLayer} ${isAnyWindowOpen ? styles.dimmed : ""} ${
          footerOverlay ? styles.ghosted : ""
        }`}
      >
        <button
          type="button"
          data-desktop-icon
          className={`${styles.desktopIcon} ${
            activeWindowId === "about" && windows.about.isOpen ? styles.desktopIconSelected : ""
          }`}
          onClick={(e) => {
            e.stopPropagation();
            openWindow("about");
          }}
        >
          <div className={styles.iconWrapper}>
            <Image
              src={RTF_ICON}
              alt="about me.rtf"
              width={88}
              height={88}
              priority
              className={styles.iconImg}
            />
          </div>
          <span className={styles.iconLabel}>about me.rtf</span>
        </button>

        <button
          type="button"
          data-desktop-icon
          className={`${styles.desktopIcon} ${
            activeWindowId === "cv" && windows.cv.isOpen ? styles.desktopIconSelected : ""
          }`}
          onClick={(e) => {
            e.stopPropagation();
            openWindow("cv");
          }}
        >
          <div className={styles.iconWrapper}>
            <Image
              src={RTF_ICON}
              alt="cv.rtf"
              width={88}
              height={88}
              priority
              className={styles.iconImg}
            />
          </div>
          <span className={styles.iconLabel}>cv.rtf</span>
        </button>

        <button
          type="button"
          data-desktop-icon
          className={`${styles.desktopIcon} ${
            activeWindowId === "work" && windows.work.isOpen ? styles.desktopIconSelected : ""
          }`}
          onClick={(e) => {
            e.stopPropagation();
            openWindow("work");
          }}
        >
          <div className={styles.iconWrapper}>
            <Image
              src={WORK_ICON}
              alt="work volume"
              width={88}
              height={88}
              priority
              className={styles.iconImg}
            />
          </div>
          <span className={styles.iconLabel}>work volume</span>
        </button>
      </div>

      {isAnyWindowOpen ? (
        <div
          ref={overlayRef}
          className={styles.windowOverlay}
          data-window-overlay
          onMouseDown={handleCanvasMouseDown}
          onClick={handleCanvasClick}
        >
          <div
            ref={overlayInnerRef}
            className={styles.windowOverlayInner}
            style={overlayMinHeight ? { minHeight: `${overlayMinHeight}px` } : undefined}
          >
            {windowLayer}
          </div>
        </div>
      ) : null}

      <DesktopFooter
        footer={content.footer}
        onOpenWindow={openWindow}
        isWindowOpen={isAnyWindowOpen}
        onOverlayChange={setFooterOverlay}
      />
    </div>
  );
}
