import React from "react";
import type { A2UIComponent } from "../../types";
import { ComponentRenderer } from "../A2UIRenderer";

interface Props {
  component: A2UIComponent;
  onAction?: (componentId: string, action: string, value?: unknown) => void;
}

/**
 * Accessible form wrapper with:
 * - Proper form landmarks
 * - aria-label / aria-describedby
 * - Submit handling
 */
export const AccessibleForm: React.FC<Props> = ({ component, onAction }) => {
  return (
    <form
      id={component.id}
      aria-label={component["aria-label"] || component.label}
      aria-describedby={component["aria-describedby"]}
      className="aegis-form"
      onSubmit={(e) => {
        e.preventDefault();
        onAction?.(component.id, "submit");
      }}
      noValidate
    >
      {component.children?.map((child) => (
        <ComponentRenderer
          key={child.id}
          component={child}
          onAction={onAction}
        />
      ))}
    </form>
  );
};
