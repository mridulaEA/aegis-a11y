import React from "react";
import type { A2UIComponent } from "../../types";

interface Props {
  component: A2UIComponent;
  onAction: (action: string, value?: unknown) => void;
}

export const AccessibleButton: React.FC<Props> = ({ component, onAction }) => {
  const label = component.text || component.label || component["aria-label"] || "Button";

  return (
    <button
      id={component.id}
      type={(component.type as "button" | "submit" | "reset") || "button"}
      disabled={component.disabled}
      aria-label={component["aria-label"]}
      aria-describedby={component["aria-describedby"]}
      aria-pressed={component["aria-pressed"] as boolean | undefined}
      className={`aegis-button ${component.variant ? `aegis-button--${component.variant}` : ""}`}
      onClick={() => onAction("click")}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onAction("click");
        }
      }}
    >
      {component.icon && (
        <span aria-hidden="true" className="aegis-button__icon">
          {component.icon as string}
        </span>
      )}
      <span>{label}</span>
    </button>
  );
};
