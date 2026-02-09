/**
 * A2UI Schema Validator
 *
 * Validates incoming A2UI messages and component trees
 * against the accessibility rules engine before they
 * reach the frontend renderer.
 */

import type {
  A2UIMessage,
  A2UIComponent,
  A11yReport,
  A11yViolation,
  AccessibilityStandard,
} from "../types";
import { RulesEngine } from "../rules/engine";

export interface ValidatorOptions {
  /** Block messages that contain critical violations */
  blockOnCritical: boolean;
  /** Auto-fix violations where possible (adds missing ARIA attributes) */
  autoFix: boolean;
  /** Callback when violations are found */
  onReport?: (report: A11yReport) => void;
}

const DEFAULT_OPTIONS: ValidatorOptions = {
  blockOnCritical: false,
  autoFix: false,
};

export class A2UIValidator {
  private engine: RulesEngine;
  private options: ValidatorOptions;
  private reports: A11yReport[] = [];

  constructor(config: AccessibilityStandard, options: Partial<ValidatorOptions> = {}) {
    this.engine = new RulesEngine(config);
    this.options = { ...DEFAULT_OPTIONS, ...options };
  }

  /**
   * Validate an A2UI message. Returns the report and optionally
   * a patched message with auto-fixed components.
   */
  validateMessage(message: A2UIMessage): {
    report: A11yReport;
    message: A2UIMessage;
    blocked: boolean;
  } {
    const components = message.components || [];
    const report = this.engine.validate(components, message.surfaceId);
    report.source = "a2ui-validator";

    this.reports.push(report);
    this.options.onReport?.(report);

    const hasCritical = report.violations.some((v) => v.severity === "critical");
    const blocked = this.options.blockOnCritical && hasCritical;

    let patchedMessage = message;
    if (this.options.autoFix && report.violations.length > 0) {
      patchedMessage = {
        ...message,
        components: this.autoFixComponents(
          components,
          report.violations
        ),
      };
    }

    return { report, message: patchedMessage, blocked };
  }

  /**
   * Validate a stream of A2UI messages (async generator).
   * Yields validated messages, skipping blocked ones.
   */
  async *validateStream(
    stream: AsyncIterable<A2UIMessage>
  ): AsyncIterable<{ message: A2UIMessage; report: A11yReport }> {
    for await (const msg of stream) {
      if (msg.type === "createSurface" || msg.type === "updateComponents") {
        const result = this.validateMessage(msg);
        if (!result.blocked) {
          yield { message: result.message, report: result.report };
        }
      } else {
        // Pass through non-component messages (updateDataModel, removeSurface, etc.)
        yield {
          message: msg,
          report: {
            timestamp: new Date().toISOString(),
            source: "a2ui-validator",
            violations: [],
            passes: 0,
            totalChecked: 0,
            score: 100,
          },
        };
      }
    }
  }

  /**
   * Validate a single component tree (without wrapping in a message).
   */
  validateComponents(components: A2UIComponent[], surfaceId?: string): A11yReport {
    const report = this.engine.validate(components, surfaceId);
    report.source = "a2ui-validator";
    this.reports.push(report);
    this.options.onReport?.(report);
    return report;
  }

  /**
   * Auto-fix common violations by patching component properties.
   * Only fixes things that can be safely inferred.
   */
  private autoFixComponents(
    components: A2UIComponent[],
    violations: A11yViolation[]
  ): A2UIComponent[] {
    const violationMap = new Map<string, A11yViolation[]>();
    for (const v of violations) {
      const list = violationMap.get(v.componentId) || [];
      list.push(v);
      violationMap.set(v.componentId, list);
    }

    return components.map((component) => this.autoFixComponent(component, violationMap));
  }

  private autoFixComponent(
    component: A2UIComponent,
    violationMap: Map<string, A11yViolation[]>
  ): A2UIComponent {
    const violations = violationMap.get(component.id) || [];
    let fixed = { ...component };

    // Sort so form-label fixes run before interactive-name fixes (prevents aria-label masking label promotion)
    const fixOrder: Record<string, number> = { "form-input-must-have-label": 0, "interactive-must-have-name": 1 };
    const sorted = [...violations].sort((a, b) => (fixOrder[a.ruleId] ?? 5) - (fixOrder[b.ruleId] ?? 5));

    for (const v of sorted) {
      switch (v.ruleId) {
        case "form-input-must-have-label":
          // Promote placeholder to label if no label exists (check before interactive-must-have-name)
          if (!fixed.label) {
            fixed.label = fixed.placeholder || this.humanize(fixed.id);
          }
          break;

        case "interactive-must-have-name":
          // Use the component ID as a fallback label
          if (!fixed["aria-label"] && !fixed.label && !fixed.text) {
            fixed["aria-label"] = this.humanize(fixed.id);
          }
          break;

        case "image-must-have-alt":
          // Mark as decorative if no alt text can be inferred
          if (!fixed.alt && !fixed["aria-label"]) {
            fixed.alt = `Image: ${this.humanize(fixed.id)}`;
          }
          break;

        case "modal-must-have-title":
          if (!fixed.title && !fixed["aria-label"]) {
            fixed["aria-label"] = this.humanize(fixed.id);
          }
          break;

        case "live-region-must-have-aria-live":
          if (!fixed["aria-live"]) {
            fixed["aria-live"] = "polite";
          }
          break;

        case "link-must-be-descriptive":
          // Can't auto-fix generic link text — leave a marker
          if (!fixed["aria-describedby"]) {
            fixed["aria-describedby"] = `${fixed.id}-context`;
          }
          break;
      }
    }

    // Recurse into children
    if (fixed.children?.length) {
      fixed.children = fixed.children.map((child) =>
        this.autoFixComponent(child, violationMap)
      );
    }

    return fixed;
  }

  /** Convert kebab-case or camelCase ID to human-readable label */
  private humanize(id: string): string {
    return id
      .replace(/[-_]/g, " ")
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/\b\w/g, (c) => c.toUpperCase())
      .trim();
  }

  get allReports(): A11yReport[] {
    return [...this.reports];
  }

  get aggregateScore(): number {
    if (this.reports.length === 0) return 100;
    const total = this.reports.reduce((sum, r) => sum + r.score, 0);
    return Math.round(total / this.reports.length);
  }

  get totalViolations(): number {
    return this.reports.reduce((sum, r) => sum + r.violations.length, 0);
  }

  reset(): void {
    this.reports = [];
  }
}
