// Aegis A11y — Public API

export { AGUIAccessibilityMiddleware } from "./middleware/agui-middleware";
export type { MiddlewareConfig } from "./middleware/agui-middleware";

export { A2UIValidator } from "./validator/a2ui-validator";
export type { ValidatorOptions } from "./validator/a2ui-validator";

export { RulesEngine } from "./rules/engine";

export { A2UIRenderer, ComponentRenderer } from "./renderer/A2UIRenderer";

export type {
  AGUIEvent,
  AGUIEventType,
  A2UIComponent,
  A2UIComponentType,
  A2UIMessage,
  A11yViolation,
  A11yReport,
  AccessibilityRule,
  AccessibilityRuleConfig,
  AccessibilityStandard,
  Severity,
} from "./types";
