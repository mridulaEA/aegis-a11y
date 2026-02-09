/**
 * A2UI Accessible Renderer
 *
 * Maps A2UI component trees to semantic, accessible HTML.
 * Each A2UI component type gets rendered with proper ARIA
 * attributes, keyboard handling, and focus management.
 */

import React, { useCallback, useEffect, useRef, useState } from "react";
import type { A2UIComponent, A2UIMessage } from "../types";
import { AccessibleButton } from "./components/AccessibleButton";
import { AccessibleTextField } from "./components/AccessibleTextField";
import { AccessibleModal } from "./components/AccessibleModal";
import { AccessibleAlert } from "./components/AccessibleAlert";
import { AccessibleImage } from "./components/AccessibleImage";
import { AccessibleTable } from "./components/AccessibleTable";
import { AccessibleForm } from "./components/AccessibleForm";
import { AccessibleTabs } from "./components/AccessibleTabs";

interface A2UIRendererProps {
  message: A2UIMessage;
  onAction?: (componentId: string, action: string, value?: unknown) => void;
  className?: string;
}

/**
 * Main renderer: takes an A2UI message and renders
 * all components as accessible HTML.
 */
export const A2UIRenderer: React.FC<A2UIRendererProps> = ({
  message,
  onAction,
  className,
}) => {
  const surfaceRef = useRef<HTMLElement>(null);

  // Announce surface creation to screen readers
  useEffect(() => {
    if (message.type === "createSurface" && surfaceRef.current) {
      surfaceRef.current.focus();
    }
  }, [message.type, message.surfaceId]);

  return (
    <section
      ref={surfaceRef}
      role="region"
      aria-label={message.title || `Agent surface ${message.surfaceId}`}
      className={`aegis-surface ${className || ""}`}
      data-surface-id={message.surfaceId}
      tabIndex={-1}
    >
      {message.title && (
        <h2 className="sr-only">{message.title}</h2>
      )}
      <div
        className={`aegis-layout aegis-layout--${message.layout || "vertical"}`}
        role={message.layout === "grid" ? "grid" : undefined}
      >
        {message.components?.map((component) => (
          <ComponentRenderer
            key={component.id}
            component={component}
            onAction={onAction}
          />
        ))}
      </div>
    </section>
  );
};

interface ComponentRendererProps {
  component: A2UIComponent;
  onAction?: (componentId: string, action: string, value?: unknown) => void;
}

/**
 * Recursive component renderer.
 * Maps each A2UI component type to its accessible implementation.
 */
export const ComponentRenderer: React.FC<ComponentRendererProps> = ({
  component,
  onAction,
}) => {
  const handleAction = useCallback(
    (action: string, value?: unknown) => {
      onAction?.(component.id, action, value);
    },
    [component.id, onAction]
  );

  switch (component.component) {
    // === Text & Headings ===
    case "Text":
      return (
        <p
          id={component.id}
          aria-label={component["aria-label"]}
          className="aegis-text"
        >
          {component.text || component.children?.map((c) => c.text).join("")}
        </p>
      );

    case "Heading": {
      const Tag = `h${Math.min(component.level || 2, 6)}` as keyof JSX.IntrinsicElements;
      return (
        <Tag
          id={component.id}
          aria-label={component["aria-label"]}
          className="aegis-heading"
        >
          {component.text}
        </Tag>
      );
    }

    // === Interactive Elements ===
    case "Button":
      return (
        <AccessibleButton
          component={component}
          onAction={handleAction}
        />
      );

    case "Link":
      return (
        <a
          id={component.id}
          href={(component.href as string) || "#"}
          aria-label={component["aria-label"]}
          aria-describedby={component["aria-describedby"]}
          className="aegis-link"
          onClick={(e) => {
            if (!component.href) {
              e.preventDefault();
              handleAction("click");
            }
          }}
        >
          {component.text || component["aria-label"] || "Link"}
        </a>
      );

    // === Form Elements ===
    case "TextField":
    case "TextArea":
      return (
        <AccessibleTextField
          component={component}
          onAction={handleAction}
        />
      );

    case "CheckBox":
      return (
        <AccessibleCheckBox
          component={component}
          onAction={handleAction}
        />
      );

    case "RadioGroup":
      return (
        <AccessibleRadioGroup
          component={component}
          onAction={handleAction}
        />
      );

    case "ChoicePicker":
      return (
        <AccessibleChoicePicker
          component={component}
          onAction={handleAction}
        />
      );

    case "DateTimeInput":
      return (
        <AccessibleDateTimeInput
          component={component}
          onAction={handleAction}
        />
      );

    case "Slider":
      return (
        <AccessibleSlider
          component={component}
          onAction={handleAction}
        />
      );

    case "Toggle":
      return (
        <AccessibleToggle
          component={component}
          onAction={handleAction}
        />
      );

    // === Media ===
    case "Image":
    case "Avatar":
      return <AccessibleImage component={component} />;

    // === Layout & Structure ===
    case "Card":
      return (
        <article
          id={component.id}
          aria-label={component["aria-label"] || component.text}
          className="aegis-card"
        >
          {component.children?.map((child) => (
            <ComponentRenderer
              key={child.id}
              component={child}
              onAction={onAction}
            />
          ))}
        </article>
      );

    case "Container":
      return (
        <div
          id={component.id}
          role={component.role || "group"}
          aria-label={component["aria-label"]}
          className="aegis-container"
        >
          {component.children?.map((child) => (
            <ComponentRenderer
              key={child.id}
              component={child}
              onAction={onAction}
            />
          ))}
        </div>
      );

    case "List":
      return (
        <ul
          id={component.id}
          aria-label={component["aria-label"]}
          className="aegis-list"
          role="list"
        >
          {component.children?.map((child) => (
            <li key={child.id} className="aegis-list-item">
              <ComponentRenderer component={child} onAction={onAction} />
            </li>
          ))}
        </ul>
      );

    case "Divider":
      return <hr id={component.id} aria-hidden="true" className="aegis-divider" />;

    case "Spacer":
      return <div id={component.id} aria-hidden="true" className="aegis-spacer" />;

    // === Complex Components ===
    case "Form":
      return (
        <AccessibleForm component={component} onAction={onAction} />
      );

    case "Modal":
      return (
        <AccessibleModal
          component={component}
          onAction={onAction}
          onClose={() => handleAction("close")}
        />
      );

    case "Alert":
      return <AccessibleAlert component={component} />;

    case "Badge":
      return (
        <span
          id={component.id}
          role="status"
          aria-label={component["aria-label"] || component.text}
          className="aegis-badge"
        >
          {component.text}
        </span>
      );

    case "ProgressBar":
      return (
        <div
          id={component.id}
          role="progressbar"
          aria-valuenow={(component.value as number) || 0}
          aria-valuemin={0}
          aria-valuemax={(component.max as number) || 100}
          aria-label={component["aria-label"] || "Progress"}
          aria-live="polite"
          className="aegis-progress"
        >
          <div
            className="aegis-progress__fill"
            style={{
              width: `${((component.value as number) || 0) / ((component.max as number) || 100) * 100}%`,
            }}
          />
        </div>
      );

    case "Table":
      return <AccessibleTable component={component} />;

    case "Tabs":
      return <AccessibleTabs component={component} onAction={onAction} />;

    case "Accordion":
      return <AccessibleAccordion component={component} onAction={onAction} />;

    default:
      return (
        <div
          id={component.id}
          role={component.role || "group"}
          aria-label={component["aria-label"]}
          className="aegis-unknown"
        >
          {component.text}
          {component.children?.map((child) => (
            <ComponentRenderer
              key={child.id}
              component={child}
              onAction={onAction}
            />
          ))}
        </div>
      );
  }
};

// === Inline Accessible Components (simpler ones) ===

const AccessibleCheckBox: React.FC<ComponentRendererProps> = ({ component, onAction }) => {
  const [checked, setChecked] = useState(!!component.checked);
  return (
    <div className="aegis-checkbox-wrapper">
      <input
        type="checkbox"
        id={component.id}
        checked={checked}
        disabled={component.disabled}
        required={component.required}
        aria-required={component.required ? "true" : undefined}
        aria-label={component["aria-label"]}
        onChange={(e) => {
          setChecked(e.target.checked);
          onAction?.("change", e.target.checked);
        }}
      />
      <label htmlFor={component.id}>
        {component.label || component.text || component["aria-label"]}
      </label>
    </div>
  );
};

const AccessibleRadioGroup: React.FC<ComponentRendererProps> = ({ component, onAction }) => {
  const [selected, setSelected] = useState<string>(component.value as string || "");
  const options = (component.options as Array<{ value: string; label: string }>) || [];
  return (
    <fieldset
      id={component.id}
      className="aegis-radio-group"
      aria-required={component.required ? "true" : undefined}
    >
      <legend>{component.label || component["aria-label"]}</legend>
      {options.map((opt) => (
        <div key={opt.value} className="aegis-radio-option">
          <input
            type="radio"
            id={`${component.id}-${opt.value}`}
            name={component.id}
            value={opt.value}
            checked={selected === opt.value}
            disabled={component.disabled}
            onChange={() => {
              setSelected(opt.value);
              onAction?.("change", opt.value);
            }}
          />
          <label htmlFor={`${component.id}-${opt.value}`}>{opt.label}</label>
        </div>
      ))}
    </fieldset>
  );
};

const AccessibleChoicePicker: React.FC<ComponentRendererProps> = ({ component, onAction }) => {
  const options = (component.options as Array<{ value: string; label: string }>) || [];
  return (
    <div className="aegis-choice-picker">
      <label htmlFor={component.id}>
        {component.label || component["aria-label"]}
      </label>
      <select
        id={component.id}
        disabled={component.disabled}
        required={component.required}
        aria-required={component.required ? "true" : undefined}
        defaultValue={component.value as string}
        onChange={(e) => onAction?.("change", e.target.value)}
      >
        <option value="">Select...</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </div>
  );
};

const AccessibleDateTimeInput: React.FC<ComponentRendererProps> = ({ component, onAction }) => {
  return (
    <div className="aegis-datetime">
      <label htmlFor={component.id}>
        {component.label || component["aria-label"]}
      </label>
      <input
        type="datetime-local"
        id={component.id}
        disabled={component.disabled}
        required={component.required}
        aria-required={component.required ? "true" : undefined}
        defaultValue={component.value as string}
        onChange={(e) => onAction?.("change", e.target.value)}
      />
    </div>
  );
};

const AccessibleSlider: React.FC<ComponentRendererProps> = ({ component, onAction }) => {
  return (
    <div className="aegis-slider">
      <label htmlFor={component.id}>
        {component.label || component["aria-label"]}
      </label>
      <input
        type="range"
        id={component.id}
        min={(component.min as number) || 0}
        max={(component.max as number) || 100}
        step={(component.step as number) || 1}
        defaultValue={(component.value as number) || 0}
        disabled={component.disabled}
        aria-valuemin={(component.min as number) || 0}
        aria-valuemax={(component.max as number) || 100}
        onChange={(e) => onAction?.("change", Number(e.target.value))}
      />
    </div>
  );
};

const AccessibleToggle: React.FC<ComponentRendererProps> = ({ component, onAction }) => {
  const [on, setOn] = useState(!!component.checked);
  return (
    <div className="aegis-toggle">
      <button
        id={component.id}
        role="switch"
        aria-checked={on}
        aria-label={component["aria-label"] || component.label || component.text}
        disabled={component.disabled}
        onClick={() => {
          setOn(!on);
          onAction?.("toggle", !on);
        }}
        className={`aegis-toggle__button ${on ? "aegis-toggle__button--on" : ""}`}
      >
        <span className="aegis-toggle__thumb" />
      </button>
      {component.label && (
        <label htmlFor={component.id}>{component.label}</label>
      )}
    </div>
  );
};

const AccessibleAccordion: React.FC<ComponentRendererProps & { onAction?: (id: string, action: string, value?: unknown) => void }> = ({
  component,
  onAction,
}) => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const sections = component.children || [];

  return (
    <div id={component.id} className="aegis-accordion">
      {sections.map((section, index) => {
        const isOpen = openIndex === index;
        const headingId = `${component.id}-heading-${index}`;
        const panelId = `${component.id}-panel-${index}`;

        return (
          <div key={section.id} className="aegis-accordion__section">
            <h3>
              <button
                id={headingId}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenIndex(isOpen ? null : index)}
                className="aegis-accordion__trigger"
              >
                {section.text || section.label || `Section ${index + 1}`}
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={headingId}
              hidden={!isOpen}
              className="aegis-accordion__panel"
            >
              {section.children?.map((child) => (
                <ComponentRenderer
                  key={child.id}
                  component={child}
                  onAction={onAction}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default A2UIRenderer;
