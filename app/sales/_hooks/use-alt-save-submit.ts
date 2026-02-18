"use client";

import { useRef } from "react";
import type { KeyboardEvent } from "react";

export const useAltSaveSubmit = () => {
  const allowSubmitRef = useRef(false);

  const handleFormKeyDown = (e: KeyboardEvent<HTMLFormElement>) => {
    if (e.altKey && e.key.toLowerCase() === "s") {
      e.preventDefault();
      allowSubmitRef.current = true;
      const form = e.currentTarget as HTMLFormElement;
      if (typeof form.requestSubmit === "function") {
        form.requestSubmit();
      } else {
        form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      }
    }
  };

  const markAllowSubmit = () => {
    allowSubmitRef.current = true;
  };

  const canSubmit = () => {
    if (!allowSubmitRef.current) return false;
    allowSubmitRef.current = false;
    return true;
  };

  return { handleFormKeyDown, markAllowSubmit, canSubmit };
};
