/**
 * AG-UI Accessibility Middleware
 *
 * Intercepts AG-UI event streams and validates each event
 * against accessibility rules before forwarding to the frontend.
 */

import type { AGUIEvent, AGUIEventType, A11yViolation, Severity } from "../types";

export interface MiddlewareConfig {
  failOnCritical: boolean;
  logViolations: boolean;
  onViolation?: (violation: A11yViolation) => void;
}

const DEFAULT_CONFIG: MiddlewareConfig = {
  failOnCritical: true,
  logViolations: true,
};

export class AGUIAccessibilityMiddleware {
  private config: MiddlewareConfig;
  private violations: A11yViolation[] = [];
  private eventCount = 0;
  private accumulatedText: Map<string, string> = new Map();

  constructor(config: Partial<MiddlewareConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Wrap an AG-UI event stream with accessibility validation.
   * Works with any async iterable of AG-UI events.
   */
  async *wrapStream(
    stream: AsyncIterable<AGUIEvent>
  ): AsyncIterable<AGUIEvent> {
    for await (const event of stream) {
      this.validateEvent(event);
      yield event;
    }
  }

  /**
   * Validate a single AG-UI event. Can be used for non-streaming transports.
   * Returns the list of violations found for this event.
   */
  validateEvent(event: AGUIEvent): A11yViolation[] {
    this.eventCount++;
    const eventViolations: A11yViolation[] = [];

    switch (event.type) {
      case "TEXT_MESSAGE_CONTENT":
        eventViolations.push(...this.validateTextContent(event));
        break;
      case "TEXT_MESSAGE_END":
        eventViolations.push(...this.validateAccumulatedText(event));
        break;
      case "TOOL_CALL_START":
        eventViolations.push(...this.validateToolCall(event));
        break;
      case "STATE_DELTA":
      case "STATE_SNAPSHOT":
        eventViolations.push(...this.validateStateEvent(event));
        break;
      case "CUSTOM":
        eventViolations.push(...this.validateCustomEvent(event));
        break;
    }

    // Accumulate text for end-of-message validation
    if (event.type === "TEXT_MESSAGE_CONTENT" && event.messageId && event.delta) {
      const current = this.accumulatedText.get(event.messageId) || "";
      this.accumulatedText.set(event.messageId, current + event.delta);
    }
    if (event.type === "TEXT_MESSAGE_END" && event.messageId) {
      this.accumulatedText.delete(event.messageId);
    }

    for (const v of eventViolations) {
      this.violations.push(v);
      this.config.onViolation?.(v);
      if (this.config.logViolations) {
        console.warn(`[aegis] ${v.severity.toUpperCase()}: ${v.message} (${v.ruleId}, WCAG ${v.wcag})`);
      }
    }

    return eventViolations;
  }

  private validateTextContent(event: AGUIEvent): A11yViolation[] {
    const violations: A11yViolation[] = [];
    const delta = (event.delta || "") as string;

    // Check for emoji-only content (inaccessible to screen readers)
    if (delta.trim().length > 0 && !this.hasTextContent(delta)) {
      violations.push(this.makeViolation(
        "agui-text-no-emoji-only",
        event.messageId || "unknown",
        "Text",
        "medium",
        "Message content appears to be emoji-only. Add descriptive text for screen reader users.",
        "1.1.1",
        "Include text alongside emojis so screen readers can convey the meaning."
      ));
    }

    return violations;
  }

  private validateAccumulatedText(event: AGUIEvent): A11yViolation[] {
    const violations: A11yViolation[] = [];
    const fullText = this.accumulatedText.get(event.messageId || "") || "";

    // Check for excessively long unstructured text (cognitive load)
    if (fullText.length > 2000 && !fullText.includes("\n")) {
      violations.push(this.makeViolation(
        "agui-text-structure",
        event.messageId || "unknown",
        "Text",
        "medium",
        "Long response without structure. Consider using headings, lists, or paragraphs for readability.",
        "1.3.1",
        "Break long text into sections with headings or use bullet points."
      ));
    }

    return violations;
  }

  private validateToolCall(event: AGUIEvent): A11yViolation[] {
    const violations: A11yViolation[] = [];
    const toolName = event.toolName || "";

    // Check UI-affecting tool calls for accessibility attributes
    const normalizedName = toolName.toLowerCase().replace(/_/g, "");
    const uiTools = ["showmodal", "opendialog", "createform", "shownotification", "showalert", "createsurface"];
    if (uiTools.some((t) => normalizedName.includes(t))) {
      // Parse the tool arguments if available
      const args = typeof event.value === "object" ? event.value as Record<string, unknown> : {};

      if (toolName.toLowerCase().includes("modal") || toolName.toLowerCase().includes("dialog")) {
        if (!args.title && !args["aria-label"] && !args.aria_label) {
          violations.push(this.makeViolation(
            "agui-tool-modal-label",
            event.toolCallId || "unknown",
            "Modal",
            "critical",
            `Tool call "${toolName}" creates a modal without aria-label or title.`,
            "4.1.2",
            "Pass title or aria-label in the tool arguments."
          ));
        }
      }

      if (toolName.toLowerCase().includes("notification") || toolName.toLowerCase().includes("alert")) {
        if (!args["aria-live"] && !args.aria_live) {
          violations.push(this.makeViolation(
            "agui-tool-live-region",
            event.toolCallId || "unknown",
            "Alert",
            "high",
            `Tool call "${toolName}" creates a notification without aria-live region.`,
            "4.1.3",
            "Include aria-live='polite' or 'assertive' in tool arguments."
          ));
        }
      }
    }

    return violations;
  }

  private validateStateEvent(event: AGUIEvent): A11yViolation[] {
    const violations: A11yViolation[] = [];

    // Check if state updates include focus management hints
    if (event.type === "STATE_DELTA") {
      const delta = event.delta as unknown;
      if (Array.isArray(delta)) {
        for (const patch of delta) {
          const p = patch as Record<string, unknown>;
          // If the agent is adding new UI content, check for focus management
          if (p.op === "add" && typeof p.path === "string" && p.path.includes("component")) {
            const value = p.value as Record<string, unknown>;
            if (value && typeof value === "object" && value.component === "Modal" && !value.autoFocus) {
              violations.push(this.makeViolation(
                "agui-state-focus-management",
                String(p.path),
                "Modal",
                "high",
                "State delta adds a Modal without focus management. Set autoFocus on the first focusable element.",
                "2.4.3",
                "Include autoFocus: true or a focusTarget in the modal state."
              ));
            }
          }
        }
      }
    }

    return violations;
  }

  private validateCustomEvent(event: AGUIEvent): A11yViolation[] {
    const violations: A11yViolation[] = [];
    const name = (event.name || "") as string;

    // Check custom events that affect focus
    if (name.includes("focus") || name.includes("navigate") || name.includes("scroll")) {
      const value = event.value as Record<string, unknown> | undefined;
      if (value && !value.target && !value.selector) {
        violations.push(this.makeViolation(
          "agui-custom-focus-target",
          name,
          "Custom",
          "medium",
          `Custom event "${name}" affects focus without specifying a target element.`,
          "2.4.7",
          "Include a target element selector or ID for focus management."
        ));
      }
    }

    return violations;
  }

  private hasTextContent(str: string): boolean {
    // Check if string contains any ASCII text characters (not just emoji/symbols)
    return /[a-zA-Z0-9]/.test(str);
  }

  private makeViolation(
    ruleId: string,
    componentId: string,
    componentType: string,
    severity: Severity,
    message: string,
    wcag: string,
    suggestion?: string
  ): A11yViolation {
    return {
      ruleId,
      componentId,
      componentType,
      severity,
      message,
      wcag,
      timestamp: new Date().toISOString(),
      suggestion,
    };
  }

  get allViolations(): A11yViolation[] {
    return [...this.violations];
  }

  get stats() {
    return {
      eventsProcessed: this.eventCount,
      totalViolations: this.violations.length,
      bySeverity: {
        critical: this.violations.filter((v) => v.severity === "critical").length,
        high: this.violations.filter((v) => v.severity === "high").length,
        medium: this.violations.filter((v) => v.severity === "medium").length,
        low: this.violations.filter((v) => v.severity === "low").length,
      },
    };
  }

  reset(): void {
    this.violations = [];
    this.eventCount = 0;
    this.accumulatedText.clear();
  }
}
