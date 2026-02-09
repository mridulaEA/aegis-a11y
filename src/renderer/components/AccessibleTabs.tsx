import React, { useState, useRef, useCallback } from "react";
import type { A2UIComponent } from "../../types";
import { ComponentRenderer } from "../A2UIRenderer";

interface Props {
  component: A2UIComponent;
  onAction?: (componentId: string, action: string, value?: unknown) => void;
}

/**
 * Accessible tabs with:
 * - Arrow key navigation between tabs
 * - role="tablist", role="tab", role="tabpanel"
 * - aria-selected, aria-controls, aria-labelledby
 * - Home/End key support
 */
export const AccessibleTabs: React.FC<Props> = ({ component, onAction }) => {
  const tabs = component.children || [];
  const [activeIndex, setActiveIndex] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const focusTab = useCallback((index: number) => {
    const clamped = Math.max(0, Math.min(index, tabs.length - 1));
    setActiveIndex(clamped);
    tabRefs.current[clamped]?.focus();
    onAction?.(component.id, "tabChange", clamped);
  }, [tabs.length, onAction, component.id]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      switch (e.key) {
        case "ArrowRight":
          e.preventDefault();
          focusTab((activeIndex + 1) % tabs.length);
          break;
        case "ArrowLeft":
          e.preventDefault();
          focusTab((activeIndex - 1 + tabs.length) % tabs.length);
          break;
        case "Home":
          e.preventDefault();
          focusTab(0);
          break;
        case "End":
          e.preventDefault();
          focusTab(tabs.length - 1);
          break;
      }
    },
    [activeIndex, tabs.length, focusTab]
  );

  return (
    <div id={component.id} className="aegis-tabs">
      <div
        role="tablist"
        aria-label={component["aria-label"] || component.label || "Tabs"}
        className="aegis-tabs__list"
      >
        {tabs.map((tab, index) => {
          const tabId = `${component.id}-tab-${index}`;
          const panelId = `${component.id}-panel-${index}`;
          return (
            <button
              key={tab.id}
              ref={(el) => { tabRefs.current[index] = el; }}
              id={tabId}
              role="tab"
              aria-selected={index === activeIndex}
              aria-controls={panelId}
              tabIndex={index === activeIndex ? 0 : -1}
              onClick={() => focusTab(index)}
              onKeyDown={handleKeyDown}
              className={`aegis-tabs__tab ${index === activeIndex ? "aegis-tabs__tab--active" : ""}`}
            >
              {tab.label || tab.text || `Tab ${index + 1}`}
            </button>
          );
        })}
      </div>
      {tabs.map((tab, index) => {
        const tabId = `${component.id}-tab-${index}`;
        const panelId = `${component.id}-panel-${index}`;
        return (
          <div
            key={tab.id}
            id={panelId}
            role="tabpanel"
            aria-labelledby={tabId}
            hidden={index !== activeIndex}
            tabIndex={0}
            className="aegis-tabs__panel"
          >
            {tab.children?.map((child) => (
              <ComponentRenderer
                key={child.id}
                component={child}
                onAction={onAction}
              />
            ))}
          </div>
        );
      })}
    </div>
  );
};
