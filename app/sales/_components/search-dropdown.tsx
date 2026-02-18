"use client";

import React, { useEffect, useRef, useState } from "react";
import { GhostSearch } from "./ghost";

export const SearchDropdown = ({
  value,
  onChange,
  options = [],
  onSelect,
  placeholder,
  className = "",
  isCompact = false,
  onKeyDown,
  inputRef,
  openUp = false,
  disabled = false,
}: any) => {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const internalInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Use external ref if provided, otherwise internal
  const actualInputRef = inputRef || internalInputRef;

  const filtered = React.useMemo(() => {
    const normalized = (value || "").toString().toLowerCase();
    return options.filter((opt: any) =>
      opt.label.toLowerCase().includes(normalized)
    );
  }, [value, options]);

  useEffect(() => {
    setActiveIndex(0);
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!open || !listRef.current) return;
    const activeEl = listRef.current.querySelector(
      `[data-index="${activeIndex}"]`
    ) as HTMLElement | null;
    if (activeEl) {
      const list = listRef.current;
      const itemTop = activeEl.offsetTop;
      const itemHeight = activeEl.offsetHeight || 0;
      const viewTop = list.scrollTop;
      const viewBottom = viewTop + list.clientHeight;
      const padding = itemHeight * 3;

      if (itemTop < viewTop + padding) {
        list.scrollTop = Math.max(itemTop - padding, 0);
      } else if (itemTop + itemHeight > viewBottom - padding) {
        list.scrollTop = itemTop - (list.clientHeight - padding - itemHeight);
      }
    }
  }, [activeIndex, open]);

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;
    if (onKeyDown) {
      onKeyDown(e);
      if (e.defaultPrevented) return;
    }

    if (document.activeElement !== actualInputRef.current) return;
    const hasOptions = filtered.length > 0;

    if (e.key === "ArrowDown") {
      if (!hasOptions) return;
      e.preventDefault();
      e.stopPropagation();
      if (!open) {
        setOpen(true);
        setActiveIndex(0);
        return;
      }
      setActiveIndex((prev) => Math.min(prev + 1, filtered.length - 1));
      return;
    }
    if (e.key === "ArrowUp") {
      if (!hasOptions) return;
      e.preventDefault();
      e.stopPropagation();
      if (!open) {
        setOpen(true);
        setActiveIndex(Math.max(filtered.length - 1, 0));
        return;
      }
      setActiveIndex((prev) => Math.max(prev - 1, 0));
      return;
    }
    if (e.key === "Enter") {
      if (!open) return;
      const selected = filtered[activeIndex];
      if (selected) {
        e.preventDefault();
        e.stopPropagation();
        onSelect(selected);
        setOpen(false);
      }
      return;
    }
    if (e.key === "Escape") {
      if (!open) return;
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      return;
    }
    if (e.key === "Tab") {
      setOpen(false);
      return;
    }
  };

  const menuPositionClass = openUp ? "bottom-full mb-1" : "mt-1";

  return (
    <div
      ref={containerRef}
      data-dropdown="true"
      data-dropdown-open={open ? "true" : "false"}
      className={`relative ${className}`}
    >
      <GhostSearch
        ref={actualInputRef}
        value={value}
        onChange={(e: any) => {
          if (disabled) return;
          onChange(e);
          setOpen(true);
        }}
        onFocus={() => {
          if (!disabled) setOpen(true);
        }}
        onBlur={() => setOpen(false)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        isCompact={isCompact}
        disabled={disabled}
        readOnly={disabled}
      />
      {open && filtered.length > 0 && (
        <div
          ref={listRef}
          className={`absolute z-30 w-full max-h-48 overflow-auto rounded border border-gray-200 bg-white shadow-lg ${menuPositionClass}`}
        >
          {filtered.map((opt: any, idx: number) => (
            <button
              key={opt.id ?? `${opt.label}-${idx}`}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onSelect(opt);
                setOpen(false);
              }}
              tabIndex={-1}
              data-index={idx}
              className={`w-full text-left px-2 py-1 text-[10px] font-semibold ${
                idx === activeIndex
                  ? "bg-blue-50 text-blue-700"
                  : "text-gray-700 hover:bg-gray-50"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
      {open && filtered.length === 0 && (
        <div className={`absolute z-30 w-full rounded border border-gray-200 bg-white px-2 py-1 text-[10px] font-semibold text-gray-400 shadow-lg ${menuPositionClass}`}>
          No matches
        </div>
      )}
    </div>
  );
};
