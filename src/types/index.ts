// === AG-UI Event Types (from ag-ui-protocol/ag-ui spec) ===

export enum AGUIEventType {
  RUN_STARTED = "RUN_STARTED",
  RUN_FINISHED = "RUN_FINISHED",
  RUN_ERROR = "RUN_ERROR",
  TEXT_MESSAGE_START = "TEXT_MESSAGE_START",
  TEXT_MESSAGE_CONTENT = "TEXT_MESSAGE_CONTENT",
  TEXT_MESSAGE_END = "TEXT_MESSAGE_END",
  TOOL_CALL_START = "TOOL_CALL_START",
  TOOL_CALL_ARGS = "TOOL_CALL_ARGS",
  TOOL_CALL_END = "TOOL_CALL_END",
  STATE_SNAPSHOT = "STATE_SNAPSHOT",
  STATE_DELTA = "STATE_DELTA",
  STEP_STARTED = "STEP_STARTED",
  STEP_FINISHED = "STEP_FINISHED",
  CUSTOM = "CUSTOM",
}

export interface AGUIEvent {
  type: AGUIEventType;
  threadId?: string;
  runId?: string;
  messageId?: string;
  toolCallId?: string;
  toolName?: string;
  delta?: string;
  snapshot?: Record<string, unknown>;
  name?: string;
  value?: unknown;
  [key: string]: unknown;
}

// === A2UI Component Types ===

export type A2UIComponentType =
  | "Text" | "Heading" | "Image" | "Button" | "Link"
  | "TextField" | "TextArea" | "CheckBox" | "RadioGroup"
  | "ChoicePicker" | "DateTimeInput" | "Slider" | "Toggle"
  | "Card" | "List" | "Table" | "Divider" | "Spacer"
  | "Container" | "Form" | "Modal" | "Alert" | "Badge"
  | "Avatar" | "ProgressBar" | "Tabs" | "Accordion";

export interface A2UIComponent {
  id: string;
  component: A2UIComponentType;
  label?: string;
  text?: string;
  alt?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-live"?: "polite" | "assertive" | "off";
  role?: string;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  level?: number;
  decorative?: boolean;
  children?: A2UIComponent[];
  [key: string]: unknown;
}

export interface A2UIMessage {
  type: "createSurface" | "updateComponents" | "updateDataModel" | "removeSurface" | "updateSurface";
  surfaceId: string;
  title?: string;
  layout?: "vertical" | "horizontal" | "grid";
  components?: A2UIComponent[];
  data?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

// === Accessibility Rule Types ===

export type Severity = "critical" | "high" | "medium" | "low";

export interface AccessibilityRule {
  id: string;
  description: string;
  wcag: string;
  severity: Severity;
  appliesTo: string[];
  requiredProps?: string[];
  check: (component: A2UIComponent) => RuleCheckResult;
}

export interface RuleCheckResult {
  passed: boolean;
  message?: string;
}

export interface A11yViolation {
  ruleId: string;
  componentId: string;
  componentType: string;
  severity: Severity;
  message: string;
  wcag: string;
  timestamp: string;
  surfaceId?: string;
  suggestion?: string;
}

export interface A11yReport {
  timestamp: string;
  source: "agui-middleware" | "a2ui-validator" | "axe-core" | "manual";
  violations: A11yViolation[];
  passes: number;
  totalChecked: number;
  score: number; // 0-100
}

// === Accessibility Rules File (Policy-as-Code) ===

export interface AccessibilityStandard {
  standard: string;
  basedOn: string;
  version: string;
  rules: AccessibilityRuleConfig[];
  slas: Record<Severity, string>;
}

export interface AccessibilityRuleConfig {
  id: string;
  description: string;
  wcag: string;
  severity: Severity;
  appliesTo: string[];
  requiredProps: string[];
  enabled?: boolean;
}
