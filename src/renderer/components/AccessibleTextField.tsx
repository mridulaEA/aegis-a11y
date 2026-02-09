import React, { useState } from "react";
import type { A2UIComponent } from "../../types";

interface Props {
  component: A2UIComponent;
  onAction: (action: string, value?: unknown) => void;
}

export const AccessibleTextField: React.FC<Props> = ({ component, onAction }) => {
  const [value, setValue] = useState<string>((component.value as string) || "");
  const isTextArea = component.component === "TextArea";
  const errorId = `${component.id}-error`;
  const descId = component["aria-describedby"];
  const hasError = !!(component.error as string);

  const sharedProps = {
    id: component.id,
    name: component.id,
    value,
    disabled: component.disabled,
    required: component.required,
    placeholder: component.placeholder,
    "aria-label": component["aria-label"],
    "aria-required": component.required ? ("true" as const) : undefined,
    "aria-invalid": hasError ? ("true" as const) : undefined,
    "aria-describedby": [descId, hasError ? errorId : null].filter(Boolean).join(" ") || undefined,
    className: `aegis-input ${hasError ? "aegis-input--error" : ""}`,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setValue(e.target.value);
      onAction("change", e.target.value);
    },
    onBlur: () => onAction("blur", value),
  };

  return (
    <div className="aegis-field">
      {component.label && (
        <label htmlFor={component.id} className="aegis-field__label">
          {component.label}
          {component.required && <span aria-hidden="true" className="aegis-field__required"> *</span>}
        </label>
      )}
      {isTextArea ? (
        <textarea
          {...sharedProps}
          rows={(component.rows as number) || 3}
        />
      ) : (
        <input
          {...sharedProps}
          type={(component.inputType as string) || "text"}
        />
      )}
      {hasError && (
        <div id={errorId} role="alert" className="aegis-field__error">
          {component.error as string}
        </div>
      )}
    </div>
  );
};
