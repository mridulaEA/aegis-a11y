import React from "react";
import type { A2UIComponent } from "../../types";

interface Props {
  component: A2UIComponent;
}

/**
 * Accessible alert / notification with:
 * - role="alert" for assertive announcements
 * - aria-live region for polite announcements
 * - Visual severity indicators
 */
export const AccessibleAlert: React.FC<Props> = ({ component }) => {
  const severity = (component.severity as string) || "info";
  const isAssertive = severity === "error" || severity === "critical";

  return (
    <div
      id={component.id}
      role={isAssertive ? "alert" : "status"}
      aria-live={component["aria-live"] || (isAssertive ? "assertive" : "polite")}
      aria-atomic="true"
      aria-label={component["aria-label"]}
      className={`aegis-alert aegis-alert--${severity}`}
    >
      <span className="aegis-alert__icon" aria-hidden="true">
        {severity === "error" || severity === "critical" ? "⚠" : severity === "success" ? "✓" : "ℹ"}
      </span>
      <div className="aegis-alert__content">
        {component.text}
      </div>
    </div>
  );
};
