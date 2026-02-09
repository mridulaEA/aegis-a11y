import React, { useEffect, useRef, useCallback } from "react";
import type { A2UIComponent } from "../../types";
import { ComponentRenderer } from "../A2UIRenderer";

interface Props {
  component: A2UIComponent;
  onAction?: (componentId: string, action: string, value?: unknown) => void;
  onClose: () => void;
}

/**
 * Accessible modal dialog with:
 * - Focus trap (Tab/Shift+Tab cycle within modal)
 * - Escape key closes
 * - aria-modal, role="dialog"
 * - Returns focus to trigger on close
 * - Screen-reader announced via aria-labelledby
 */
export const AccessibleModal: React.FC<Props> = ({ component, onAction, onClose }) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  // Capture the previously focused element and set focus into modal
  useEffect(() => {
    previousFocus.current = document.activeElement as HTMLElement;
    const firstFocusable = modalRef.current?.querySelector<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    firstFocusable?.focus();

    return () => {
      // Restore focus when modal unmounts
      previousFocus.current?.focus();
    };
  }, []);

  // Focus trap
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }

      if (e.key !== "Tab") return;

      const modal = modalRef.current;
      if (!modal) return;

      const focusable = modal.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    },
    [onClose]
  );

  const titleId = `${component.id}-title`;

  return (
    <div
      className="aegis-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        id={component.id}
        role="dialog"
        aria-modal="true"
        aria-label={component["aria-label"]}
        aria-labelledby={component.title ? titleId : undefined}
        className="aegis-modal"
        onKeyDown={handleKeyDown}
      >
        {component.title && (
          <h2 id={titleId} className="aegis-modal__title">
            {component.title as string}
          </h2>
        )}
        <button
          aria-label="Close dialog"
          className="aegis-modal__close"
          onClick={onClose}
        >
          &times;
        </button>
        <div className="aegis-modal__body">
          {component.children?.map((child) => (
            <ComponentRenderer
              key={child.id}
              component={child}
              onAction={onAction}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
