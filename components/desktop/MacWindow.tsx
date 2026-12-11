"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import styles from "./MacWindow.module.css";

export interface MacWindowProps {
  id: string;
  title: string;
  badge?: string;
  iconSrc?: string;
  isOpen: boolean;
  isMinimized: boolean;
  isMaximized: boolean;
  isActive: boolean;
  zIndex: number;
  initialPosition?: { x: number; y: number };
  initialSize?: { width: number; height: number };
  onClose: () => void;
  onMinimize: () => void;
  onMaximize: () => void;
  onFocus: () => void;
  onLayoutChange?: () => void;
  toolbar?: React.ReactNode;
  footerRight?: React.ReactNode;
  children: React.ReactNode;
  variant?: "default" | "about" | "cv" | "minimal" | "work";
}

type ResizeHandle = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

const RESIZE_HANDLES: ResizeHandle[] = ["n", "s", "e", "w", "ne", "nw", "se", "sw"];

const HANDLE_CLASS: Record<ResizeHandle, string> = {
  n: styles.resizeN,
  s: styles.resizeS,
  e: styles.resizeE,
  w: styles.resizeW,
  ne: styles.resizeNE,
  nw: styles.resizeNW,
  se: styles.resizeSE,
  sw: styles.resizeSW,
};

export default function MacWindow({
  id,
  title,
  badge,
  iconSrc,
  isOpen,
  isMinimized,
  isMaximized,
  isActive,
  zIndex,
  initialPosition = { x: 50, y: 70 },
  initialSize = { width: 920, height: 680 },
  onClose,
  onMinimize,
  onMaximize,
  onFocus,
  onLayoutChange,
  toolbar,
  footerRight,
  children,
  variant = "default",
}: MacWindowProps) {
  const isMinimalCard =
    variant === "about" || variant === "cv" || variant === "minimal" || variant === "work";
  const usesContentHeight = isMinimalCard;
  const minWidth = isMinimalCard ? 320 : 420;
  const minHeight = isMinimalCard ? 240 : 300;
  const [position, setPosition] = useState(initialPosition);
  const [size, setSize] = useState({ width: initialSize.width, height: initialSize.height });
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [userSized, setUserSized] = useState(false);
  const windowRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<{ mouseX: number; mouseY: number; posX: number; posY: number }>({
    mouseX: 0,
    mouseY: 0,
    posX: 0,
    posY: 0,
  });
  const resizeStartRef = useRef({
    handle: "se" as ResizeHandle,
    mouseX: 0,
    mouseY: 0,
    x: 0,
    y: 0,
    w: 0,
    h: 0,
  });

  useEffect(() => {
    if (typeof window === "undefined") return;

    const isMobile = window.innerWidth <= 768;

    if (isMobile && usesContentHeight) {
      const side = 10;
      const windowWidth = Math.max(280, window.innerWidth - side * 2);
      setPosition({ x: side, y: 42 });
      setSize({ width: windowWidth, height: initialSize.height });
      return;
    }

    if (window.innerWidth > 768) {
      if (variant === "about") {
        const windowWidth = Math.min(initialSize.width, Math.max(360, window.innerWidth * 0.9));
        const startX = Math.max(16, (window.innerWidth - windowWidth) / 2);
        const startY = 40;
        setPosition({ x: startX, y: startY });
        setSize({ width: windowWidth, height: initialSize.height });
        return;
      }

      if (variant === "work") {
        const widthRatio = window.innerWidth >= 1600 ? 0.72 : window.innerWidth >= 1280 ? 0.76 : 0.82;
        const windowWidth = Math.min(initialSize.width, Math.max(720, window.innerWidth * widthRatio));
        const startX = Math.max(16, (window.innerWidth - windowWidth) / 2);
        const startY = 36;
        setPosition({ x: startX, y: startY });
        setSize({ width: windowWidth, height: initialSize.height });
        return;
      }

      const windowWidth = Math.min(initialSize.width, window.innerWidth * 0.94);
      if (isMinimalCard) {
        const startX = Math.max(16, (window.innerWidth - windowWidth) / 2);
        const startY = 40;
        setPosition({ x: startX, y: startY });
        setSize({ width: windowWidth, height: initialSize.height });
      } else {
        const windowHeight = Math.min(initialSize.height, window.innerHeight * 0.84);
        const startX = Math.max(16, (window.innerWidth - windowWidth) / 2 + (initialPosition.x - 50));
        const startY = Math.max(48, Math.min(initialPosition.y, window.innerHeight * 0.12));
        setPosition({ x: startX, y: startY });
        setSize({ width: windowWidth, height: windowHeight });
      }
    }
  }, [initialPosition.x, initialPosition.y, initialSize.height, initialSize.width, isMinimalCard, usesContentHeight, variant]);

  useEffect(() => {
    if (!isOpen || isMinimized || !onLayoutChange) return;
    const el = windowRef.current;
    if (!el) return;

    const notify = () => onLayoutChange();
    notify();
    const ro = new ResizeObserver(notify);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isOpen, isMinimized, onLayoutChange, position.x, position.y, size.width, size.height, isMaximized, userSized]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (isMaximized || (typeof window !== "undefined" && window.innerWidth <= 768)) return;
    onFocus();
    setIsDragging(true);
    dragStartRef.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      posX: position.x,
      posY: position.y,
    };
  };

  const handleResizeStart = useCallback(
    (handle: ResizeHandle) => (e: React.MouseEvent) => {
      if (isMaximized || (typeof window !== "undefined" && window.innerWidth <= 768)) return;
      e.preventDefault();
      e.stopPropagation();
      onFocus();
      setIsResizing(true);
      setUserSized(true);
      const currentHeight = windowRef.current?.offsetHeight ?? size.height;
      resizeStartRef.current = {
        handle,
        mouseX: e.clientX,
        mouseY: e.clientY,
        x: position.x,
        y: position.y,
        w: size.width,
        h: currentHeight,
      };
    },
    [isMaximized, onFocus, position.x, position.y, size.height, size.width]
  );

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging || isMaximized) return;
      const dx = e.clientX - dragStartRef.current.mouseX;
      const dy = e.clientY - dragStartRef.current.mouseY;
      const newX = Math.max(0, Math.min(window.innerWidth - 120, dragStartRef.current.posX + dx));
      const newY = Math.max(20, Math.min(Math.max(window.innerHeight, 800) - 80, dragStartRef.current.posY + dy));
      setPosition({ x: newX, y: newY });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      onLayoutChange?.();
    };

    if (isDragging) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    }
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, isMaximized, onLayoutChange]);

  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      const start = resizeStartRef.current;
      const dx = e.clientX - start.mouseX;
      const dy = e.clientY - start.mouseY;
      const handle = start.handle;
      const maxW = Math.max(minWidth, window.innerWidth - 16);
      const maxH = Math.max(minHeight, window.innerHeight * 2);

      let nextW = start.w;
      let nextH = start.h;

      if (handle.includes("e")) nextW = start.w + dx;
      if (handle.includes("s")) nextH = start.h + dy;
      if (handle.includes("w")) nextW = start.w - dx;
      if (handle.includes("n")) nextH = start.h - dy;

      nextW = Math.round(Math.max(minWidth, Math.min(maxW, nextW)));
      nextH = Math.round(Math.max(minHeight, Math.min(maxH, nextH)));

      let nextX = start.x;
      let nextY = start.y;
      if (handle.includes("w")) nextX = start.x + start.w - nextW;
      if (handle.includes("n")) nextY = start.y + start.h - nextH;

      nextX = Math.max(0, Math.min(window.innerWidth - 80, nextX));
      nextY = Math.max(20, nextY);

      setPosition({ x: nextX, y: nextY });
      setSize({ width: nextW, height: nextH });
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      onLayoutChange?.();
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isResizing, minHeight, minWidth, onLayoutChange]);

  const stopChromePointer = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  const handleCloseClick = () => {
    setIsClosing(true);
    setTimeout(() => {
      onClose();
      setIsClosing(false);
    }, 200);
  };

  if (!isOpen || isMinimized) return null;

  const contentHeightMode = usesContentHeight && !userSized;
  const heightStyle = isMaximized
    ? undefined
    : contentHeightMode
      ? "auto"
      : `${size.height}px`;

  return (
    <div
      ref={windowRef}
      data-mac-window={id}
      className={`${styles.windowWrapper} ${isMinimalCard ? styles.aboutWindow : ""} ${
        variant === "work" ? styles.workWindow : ""
      } ${isActive ? styles.windowActive : ""} ${isMaximized ? styles.windowMaximized : ""} ${
        contentHeightMode ? styles.contentHeightCard : ""
      } ${isClosing ? styles.windowClosing : styles.windowOpening} ${
        isResizing ? styles.isResizing : ""
      }`}
      style={{
        zIndex,
        left: isMaximized ? undefined : `${position.x}px`,
        top: isMaximized ? undefined : `${position.y}px`,
        width: isMaximized ? undefined : `${size.width}px`,
        height: heightStyle,
        minHeight: userSized && usesContentHeight && !isMaximized ? `${size.height}px` : undefined,
      }}
      onMouseDown={onFocus}
    >
      <div
        className={`${styles.titlebar} ${isMinimalCard ? styles.aboutTitlebar : ""}`}
        onMouseDown={handleMouseDown}
        onDoubleClick={onMaximize}
        title="Double click to toggle Maximize"
      >
        {isMinimalCard ? (
          <>
            <div
              className={`${styles.aboutTrafficLights} ${
                variant === "about" || variant === "cv" ? styles.monoTrafficLights : ""
              }`}
            >
              <button
                type="button"
                className={`${styles.aboutDot} ${styles.aboutCloseBtn}`}
                onMouseDown={stopChromePointer}
                onClick={handleCloseClick}
                aria-label="Close window"
                title="Close"
              >
                ●
              </button>
              <button
                type="button"
                className={`${styles.aboutDot} ${styles.aboutMinimizeBtn}`}
                onMouseDown={stopChromePointer}
                onClick={onMinimize}
                aria-label="Minimize window"
                title="Minimize"
              >
                ●
              </button>
              <button
                type="button"
                className={`${styles.aboutDot} ${styles.aboutMaximizeBtn}`}
                onMouseDown={stopChromePointer}
                onClick={onMaximize}
                aria-label="Maximize window"
                title="Toggle Zoom / Fullscreen"
              >
                ●
              </button>
            </div>
            <span className={styles.aboutWindowTitleText}>{title}</span>
          </>
        ) : (
          <>
            <div className={styles.trafficLights}>
              <button
                type="button"
                className={`${styles.trafficLight} ${styles.closeBtn}`}
                onMouseDown={stopChromePointer}
                onClick={handleCloseClick}
                aria-label="Close window"
                title="Close"
              >
                <span className={styles.btnSymbol}>✕</span>
              </button>
              <button
                type="button"
                className={`${styles.trafficLight} ${styles.minimizeBtn}`}
                onMouseDown={stopChromePointer}
                onClick={onMinimize}
                aria-label="Minimize window"
                title="Minimize"
              >
                <span className={styles.btnSymbol}>−</span>
              </button>
              <button
                type="button"
                className={`${styles.trafficLight} ${styles.maximizeBtn}`}
                onMouseDown={stopChromePointer}
                onClick={onMaximize}
                aria-label="Maximize window"
                title="Toggle Zoom / Fullscreen"
              >
                <span className={styles.btnSymbol}>{isMaximized ? "↘" : "⤢"}</span>
              </button>
            </div>
            <div className={styles.titleGroup}>
              {iconSrc && (
                <div className={styles.docProxyIcon}>
                  <Image src={iconSrc} alt="icon" width={16} height={16} />
                </div>
              )}
              <span className={styles.windowTitleText}>{title}</span>
              {badge && <span className={styles.windowBadge}>{badge}</span>}
            </div>
          </>
        )}

        {!isMinimalCard && <div className={styles.toolbarArea}>{toolbar}</div>}
      </div>

      <div
        data-window-content
        className={`${styles.windowContent} ${isMinimalCard ? styles.aboutWindowContent : ""} ${
          variant === "work" ? styles.workWindowContent : ""
        }`}
      >
        {children}
      </div>

      {!isMinimalCard && (
        <div className={styles.windowFooter}>
          <span className={styles.footerHintText}>
            Press <kbd className={styles.kbdKey}>Esc</kbd> to close &bull; <kbd className={styles.kbdKey}>⌘M</kbd> to minimize
          </span>
          {footerRight}
        </div>
      )}

      {!isMaximized &&
        RESIZE_HANDLES.map((handle) => (
          <div
            key={handle}
            className={`${styles.resizeHandle} ${HANDLE_CLASS[handle]}`}
            onMouseDown={handleResizeStart(handle)}
            role="separator"
            aria-label={`Resize window from ${handle} edge`}
          />
        ))}
    </div>
  );
}
