"use client";

import React, { useEffect, useState } from "react";
import { ChevronDown, Search } from "lucide-react";

export const GhostInput = React.forwardRef((allProps: any, ref: any) => {
  const {
    label,
    value,
    onChange,
    placeholder,
    type = "text",
    className = "",
    mono = false,
    autoFocus = false,
    id = "",
    readOnly = false,
    style = {},
    isCompact = false,
    error,
    defaultValue,
    ...props
  } = allProps;
  const hasValueProp = Object.prototype.hasOwnProperty.call(
    allProps,
    "value"
  );
  const valueProps = hasValueProp ? { value: value ?? "" } : {};
  const defaultValueProps =
    !hasValueProp && defaultValue !== undefined ? { defaultValue } : {};

  return (
    <div className={`group relative ${className}`}>
      {label && (
        <label
          className={`${isCompact ? "text-[7px] mb-0" : "text-[9px] mb-0.5"} font-bold uppercase tracking-widest block ${error ? "text-red-600 group-focus-within:bg-red-600" : "text-blue-600 group-focus-within:bg-blue-600"} transition-all duration-200 group-focus-within:text-white group-focus-within:px-1.5 group-focus-within:rounded-sm group-focus-within:w-max`}
        >
          {label}
        </label>
      )}
      {error && (
        <div className={`absolute right-0 ${isCompact ? "-top-4" : "-top-5"} bg-red-600 text-white px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wide z-10 shadow-sm animate-in fade-in slide-in-from-bottom-1`}>
          {error}
        </div>
      )}
      <div className="relative">
        <input
          ref={ref}
          id={id}
          autoFocus={autoFocus}
          type={type}
          onChange={onChange}
          readOnly={readOnly}
          placeholder={placeholder}
          style={style}
          {...valueProps}
          {...defaultValueProps}
          {...props}
          className={`w-full bg-transparent border-b ${error ? "border-red-500 focus:border-red-600" : "border-gray-300 focus:border-blue-600"} font-bold text-gray-900 outline-none transition-all ${isCompact ? "text-[8px] py-0" : "text-xs py-0.5"} ${readOnly ? "bg-gray-50 text-gray-500 cursor-not-allowed border-dashed px-1" : "focus:bg-white focus:shadow-sm focus:px-1 focus:rounded-sm"} placeholder:text-gray-400 placeholder:font-medium ${mono ? "font-mono tracking-tight" : ""} ${className}`}
        />
        {!readOnly && (
          <div className={`absolute bottom-0 left-0 h-[1px] w-0 ${error ? "bg-red-600" : "bg-blue-600"} transition-all duration-300 group-focus-within:w-full`} />
        )}
      </div>
    </div>
  );
});
GhostInput.displayName = "GhostInput";

export const GhostTextArea = React.forwardRef((allProps: any, ref: any) => {
  const {
    value,
    onChange,
    placeholder,
    className = "",
    mono = false,
    readOnly = false,
    style = {},
    isCompact = false,
    defaultValue,
    ...props
  } = allProps;
  const hasValueProp = Object.prototype.hasOwnProperty.call(
    allProps,
    "value"
  );
  const valueProps = hasValueProp ? { value: value ?? "" } : {};
  const defaultValueProps =
    !hasValueProp && defaultValue !== undefined ? { defaultValue } : {};

  return (
    <div className={`group relative ${className}`}>
      <div className="relative">
        <textarea
          ref={ref}
          onChange={onChange}
          readOnly={readOnly}
          placeholder={placeholder}
          rows={1}
          style={style}
          {...valueProps}
          {...defaultValueProps}
          {...props}
          className={`w-full bg-transparent border-b border-gray-300 font-bold text-gray-900 outline-none transition-all resize-none overflow-auto ${isCompact ? "text-[8px] py-0" : "text-xs py-0.5"} ${readOnly ? "bg-gray-50 text-gray-500 cursor-not-allowed border-dashed px-1" : "focus:border-blue-600 focus:bg-white focus:shadow-sm focus:px-1 focus:rounded-sm"} placeholder:text-gray-400 placeholder:font-medium ${mono ? "font-mono tracking-tight" : ""} ${className}`}
        />
        {!readOnly && (
          <div className="absolute bottom-0 left-0 h-[1px] w-0 bg-blue-600 transition-all duration-300 group-focus-within:w-full" />
        )}
      </div>
    </div>
  );
});
GhostTextArea.displayName = "GhostTextArea";

export const GhostDateInput = React.forwardRef(
  ({ value, onChange, ...props }: any, ref: any) => {
    const [error, setError] = useState(false);
    const validate = (dateStr: string) => {
      if (!dateStr || dateStr.length < 10) {
        setError(false);
        return;
      }
      const parts = dateStr.split("/");
      if (parts.length === 3) {
        const d = parseInt(parts[0]);
        const m = parseInt(parts[1]);
        const y = parseInt(parts[2]);
        const dateObj = new Date(y, m - 1, d);
        setError(
          !(
            dateObj.getFullYear() === y &&
            dateObj.getMonth() === m - 1 &&
            dateObj.getDate() === d
          )
        );
      }
    };
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      let raw = e.target.value.replace(/\D/g, "");
      if (raw.length > 8) raw = raw.slice(0, 8);
      let formatted = raw;
      if (raw.length > 2) formatted = `${raw.slice(0, 2)}/${raw.slice(2)}`;
      if (raw.length > 4)
        formatted = `${raw.slice(0, 2)}/${raw.slice(2, 4)}/${raw.slice(4)}`;

      onChange({ target: { value: formatted } });
      validate(formatted);
    };
    useEffect(() => {
      if (value) validate(value);
    }, [value]);
    return (
      <GhostInput
        ref={ref}
        {...props}
        value={value}
        onChange={handleChange}
        placeholder="DD/MM/YYYY"
        mono
        style={{ color: error ? "#dc2626" : undefined }}
      />
    );
  }
);
GhostDateInput.displayName = "GhostDateInput";

export const GhostSelect = (allProps: any) => {
  const {
    label,
    value,
    onChange,
    options = [],
    className = "",
    isCompact = false,
    defaultValue,
    ...props
  } = allProps;
  const hasValueProp = Object.prototype.hasOwnProperty.call(
    allProps,
    "value"
  );
  const valueProps = hasValueProp ? { value: value ?? "" } : {};
  const defaultValueProps =
    !hasValueProp && defaultValue !== undefined ? { defaultValue } : {};

  return (
    <div className={`group relative ${className}`}>
      {label && (
        <label
          className={`${isCompact ? "text-[7px] mb-0" : "text-[9px] mb-0.5"} font-bold uppercase tracking-widest block text-blue-600 transition-all duration-200 group-focus-within:bg-blue-600 group-focus-within:text-white group-focus-within:px-1.5 group-focus-within:rounded-sm group-focus-within:w-max`}
        >
          {label}
        </label>
      )}
      <div className="relative">
        <select
          onChange={onChange}
          className={`w-full bg-transparent border-b border-gray-300 font-bold text-gray-900 outline-none appearance-none focus:border-blue-600 focus:bg-white focus:shadow-sm focus:px-1 focus:rounded-sm cursor-pointer ${isCompact ? "text-[8px] py-0" : "text-xs py-0.5"}`}
          {...valueProps}
          {...defaultValueProps}
          {...props}
        >
          {options.map((opt: string) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
        <ChevronDown
          className={`${isCompact ? "top-0 w-2.5 h-2.5" : "top-1 w-3 h-3"} text-gray-400 absolute right-0 pointer-events-none group-hover:text-gray-600`}
        />
        <div className="absolute bottom-0 left-0 h-[1px] w-0 bg-blue-600 transition-all duration-300 group-focus-within:w-full" />
      </div>
    </div>
  );
};

export const GhostSearch = React.forwardRef((allProps: any, ref: any) => {
  const {
    label,
    placeholder,
    value,
    onChange,
    className = "",
    isCompact = false,
    defaultValue,
    ...props
  } = allProps;
  const hasValueProp = Object.prototype.hasOwnProperty.call(
    allProps,
    "value"
  );
  const valueProps = hasValueProp ? { value: value ?? "" } : {};
  const defaultValueProps =
    !hasValueProp && defaultValue !== undefined ? { defaultValue } : {};

  return (
    <div className={`group relative ${className}`}>
      {label && (
        <label
          className={`${isCompact ? "text-[7px] mb-0" : "text-[9px] mb-0.5"} font-bold uppercase tracking-widest block text-blue-600 transition-all duration-200 group-focus-within:bg-blue-600 group-focus-within:text-white group-focus-within:px-1.5 group-focus-within:rounded-sm group-focus-within:w-max`}
        >
          {label}
        </label>
      )}
      <div className="relative">
        <input
          ref={ref}
          type="text"
          onChange={onChange}
          placeholder={placeholder}
          className={`w-full bg-transparent border-b border-gray-300 pr-5 font-bold text-gray-900 outline-none transition-all focus:border-blue-600 focus:bg-white focus:shadow-sm focus:px-1 focus:rounded-sm placeholder:text-gray-400 placeholder:font-medium disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed disabled:border-dashed ${isCompact ? "text-[8px] py-0" : "text-xs py-0.5"}`}
          {...valueProps}
          {...defaultValueProps}
          {...props}
        />
        <Search
          className={`${isCompact ? "top-0 w-2.5 h-2.5" : "top-1 w-3 h-3"} text-gray-400 absolute right-0 pointer-events-none group-hover:text-blue-600`}
        />
        <div className="absolute bottom-0 left-0 h-[1px] w-0 bg-blue-600 transition-all duration-300 group-focus-within:w-full" />
      </div>
    </div>
  );
});
GhostSearch.displayName = "GhostSearch";
