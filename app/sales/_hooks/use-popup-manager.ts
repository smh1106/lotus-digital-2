"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export const usePopupManager = () => {
  const [stack, setStack] = useState<string[]>([]);
  const focusMemory = useRef<Map<string, HTMLElement>>(new Map());

  const open = useCallback((id: string) => {
    if (document.activeElement instanceof HTMLElement) {
      focusMemory.current.set(id, document.activeElement);
    }
    setStack((prev) => [...prev, id]);
  }, []);

  const close = useCallback(() => {
    setStack((prev) => {
      if (prev.length === 0) return prev;
      const closingId = prev[prev.length - 1];

      const triggerEl = focusMemory.current.get(closingId);
      if (triggerEl && document.body.contains(triggerEl)) {
        setTimeout(() => triggerEl.focus(), 0);
      }
      focusMemory.current.delete(closingId);

      return prev.slice(0, -1);
    });
  }, []);

  const closeSpecific = useCallback((id: string) => {
    setStack((prev) => {
      if (prev[prev.length - 1] === id) {
        const triggerEl = focusMemory.current.get(id);
        if (triggerEl) setTimeout(() => triggerEl.focus(), 0);
        focusMemory.current.delete(id);
        return prev.slice(0, -1);
      }
      return prev;
    });
  }, []);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setStack((prev) => {
          if (prev.length === 0) return prev;
          e.preventDefault();
          e.stopPropagation();
          const closingId = prev[prev.length - 1];
          const triggerEl = focusMemory.current.get(closingId);
          if (triggerEl) setTimeout(() => triggerEl.focus(), 0);
          focusMemory.current.delete(closingId);
          return prev.slice(0, -1);
        });
      }
    };
    window.addEventListener("keydown", handleEsc, { capture: true });
    return () => window.removeEventListener("keydown", handleEsc, { capture: true });
  }, []);

  return {
    isOpen: (id: string) => stack.includes(id),
    isTop: (id: string) => stack[stack.length - 1] === id,
    open,
    close,
    closeSpecific,
  };
};
