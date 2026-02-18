"use client";

import { useEffect, type RefObject } from "react";

export const useOutsideClick = <T extends HTMLElement>(
  ref: RefObject<T | null>,
  onOutsideClick: (event: MouseEvent | TouchEvent) => void,
  active: boolean = true
) => {
  useEffect(() => {
    if (!active) return;

    const handleOutside = (event: MouseEvent | TouchEvent) => {
      const el = ref.current;
      if (!el || el.contains(event.target as Node)) return;
      onOutsideClick(event);
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);

    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
    };
  }, [ref, onOutsideClick, active]);
};
