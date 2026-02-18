"use client";

import { useEffect } from 'react';

/**
 * Hook for spatial navigation using arrow keys.
 * Handles movement between grid inputs and form fields based on physical layout.
 * Respects text selection and open dropdowns.
 * @param active - Whether navigation is enabled (usually true unless a blocking modal is open).
 */
export const useSmartNavigation = (active: boolean = true) => {
  useEffect(() => {
    if (!active) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // HANDLE ENTER KEY (Simulate Tab)
      if (e.key === 'Enter') {
        const target = document.activeElement as HTMLElement;
        if (!target) return;

        // 1. Dropdown Safety: Allow Enter to select option
        const container = target.closest('[data-dropdown]');
        if (container && container.getAttribute('data-dropdown-open') === 'true') {
          return;
        }

        // 2. Button Safety: Allow Enter to click buttons
        if (target.tagName === 'BUTTON') {
          return;
        }

        // 3. Move to Next Input (Simulate Tab)
        e.preventDefault();
        const selector = 'input:not([disabled]):not([type="hidden"]), select:not([disabled]), button:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
        const allFocusable = Array.from(document.querySelectorAll(selector)) as HTMLElement[];
        const currentIndex = allFocusable.indexOf(target);
        
        if (currentIndex !== -1 && currentIndex < allFocusable.length - 1) {
          const next = allFocusable[currentIndex + 1];
          next.focus();
        }
        return;
      }

      const arrows = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
      if (!arrows.includes(e.key)) return;

      const target = document.activeElement as HTMLElement;
      if (!target) return;

      // 1. Dropdown Safety: Don't navigate if a dropdown is open or we are in a combobox
      // Checking for our specific SearchDropdown attribute or standard aria attributes
      const container = target.closest('[data-dropdown]');
      if (container && container.getAttribute('data-dropdown-open') === 'true') {
        // Dropdown is open, let standard behavior handle option navigation
        return;
      }
      
      // 2. Text Navigation Safety: Don't jump if user is moving cursor inside text
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        const input = target as HTMLInputElement;
        const isText = input.type === 'text' || input.type === 'number' || input.tagName === 'TEXTAREA';
        
        if (isText) {
            // Horizontal Safety
            if (e.key === 'ArrowLeft' && input.selectionStart !== 0) return;
            if (e.key === 'ArrowRight' && input.selectionStart !== input.value.length) return;
            
            // Vertical Safety (only for textarea usually, but good to check)
            // For single-line inputs, Up/Down should always navigate
        }
      }

      // 3. Identify Candidates
      // Select all interactive elements that are visible and enabled
      const selector = 'input:not([disabled]):not([type="hidden"]), select:not([disabled]), button:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
      const allCandidates = Array.from(document.querySelectorAll(selector)) as HTMLElement[];
      
      // Filter out elements that are not currently visible (approximate check)
      const candidates = allCandidates.filter(el => {
          return el.offsetParent !== null && el !== target;
      });

      const targetRect = target.getBoundingClientRect();
      const targetCenter = {
        x: targetRect.left + targetRect.width / 2,
        y: targetRect.top + targetRect.height / 2
      };

      let bestCandidate: HTMLElement | null = null;
      let minDistance = Infinity;

      // 4. Find Best Candidate
      candidates.forEach((candidate) => {
        const rect = candidate.getBoundingClientRect();
        const center = {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2
        };

        let isInDirection = false;
        
        // Directional Logic with "Overlap" tolerance
        // We allow slight overlap (e.g., 5px) to handle misalignment
        switch (e.key) {
          case 'ArrowRight':
            // Strictly to the right
            if (rect.left >= targetRect.right - 5) isInDirection = true;
            break;
          case 'ArrowLeft':
            // Strictly to the left
            if (rect.right <= targetRect.left + 5) isInDirection = true;
            break;
          case 'ArrowDown':
            // Strictly below
            if (rect.top >= targetRect.bottom - 5) isInDirection = true;
            break;
          case 'ArrowUp':
            // Strictly above
            if (rect.bottom <= targetRect.top + 5) isInDirection = true;
            break;
        }

        if (isInDirection) {
          const dx = targetCenter.x - center.x;
          const dy = targetCenter.y - center.y;
          
          // Euclidean Distance with Weighting
          // For Up/Down, we penalize horizontal deviation heavily (to stay in column)
          // For Left/Right, we penalize vertical deviation heavily (to stay in row)
          let distance;
          
          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
             // Moving Vertically: X-diff is expensive, Y-diff is cheap
             distance = Math.sqrt((dx * dx * 4) + (dy * dy));
          } else {
             // Moving Horizontally: Y-diff is expensive, X-diff is cheap
             distance = Math.sqrt((dx * dx) + (dy * dy * 4));
          }

          if (distance < minDistance) {
            minDistance = distance;
            bestCandidate = candidate;
          }
        }
      });

      // 5. Execute Move
      if (bestCandidate) {
        e.preventDefault();
        (bestCandidate as HTMLElement).focus();
        // Optional: Smooth scroll only if needed
        // (bestCandidate as HTMLElement).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [active]);
};
