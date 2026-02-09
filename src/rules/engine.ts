/**
 * Accessibility Rules Engine
 *
 * Loads policy-as-code rules from JSON config and evaluates
 * A2UI components against WCAG 2.2 AA requirements.
 */

import type {
  A2UIComponent,
  A11yViolation,
  A11yReport,
  AccessibilityRuleConfig,
  AccessibilityStandard,
  Severity,
} from "../types";

const GENERIC_LINK_TEXTS = new Set([
  "click here", "here", "read more", "more", "link", "learn more",
  "click", "go", "see more", "details", "info",
]);

export class RulesEngine {
  private rules: AccessibilityRuleConfig[];
  private slas: Record<Severity, string>;
  private standard: string;

  constructor(config: AccessibilityStandard) {
    this.rules = config.rules.filter((r) => r.enabled !== false);
    this.slas = config.slas;
    this.standard = config.standard;
  }

  /** Validate an array of A2UI components. Returns a full report. */
  validate(components: A2UIComponent[], surfaceId?: string): A11yReport {
    const violations: A11yViolation[] = [];
    let passes = 0;
    let totalChecked = 0;

    // Track heading levels for hierarchy check
    const headingLevels: number[] = [];

    for (const component of components) {
      for (const rule of this.rules) {
        if (!rule.appliesTo.includes(component.component)) continue;
        totalChecked++;

        const result = this.checkRule(rule, component, headingLevels);
        if (result) {
          violations.push({
            ...result,
            surfaceId,
            timestamp: new Date().toISOString(),
          });
        } else {
          passes++;
        }
      }

      // Track heading levels
      if (component.component === "Heading" && component.level) {
        headingLevels.push(component.level);
      }

      // Recurse into children
      if (component.children?.length) {
        const childReport = this.validate(component.children, surfaceId);
        violations.push(...childReport.violations);
        passes += childReport.passes;
        totalChecked += childReport.totalChecked;
      }
    }

    const score = totalChecked > 0 ? Math.round((passes / totalChecked) * 100) : 100;

    return {
      timestamp: new Date().toISOString(),
      source: "a2ui-validator",
      violations,
      passes,
      totalChecked,
      score,
    };
  }

  private checkRule(
    rule: AccessibilityRuleConfig,
    component: A2UIComponent,
    headingLevels: number[]
  ): Omit<A11yViolation, "surfaceId" | "timestamp"> | null {
    const base = {
      ruleId: rule.id,
      componentId: component.id,
      componentType: component.component,
      severity: rule.severity,
      message: rule.description,
      wcag: rule.wcag,
    };

    switch (rule.id) {
      case "interactive-must-have-name":
        return this.checkHasAnyProp(component, rule.requiredProps)
          ? null
          : { ...base, suggestion: `Add aria-label, label, or text to ${component.component} "${component.id}"` };

      case "form-input-must-have-label":
        return this.checkFormLabel(component)
          ? null
          : { ...base, suggestion: `Add a visible label to ${component.component} "${component.id}". Placeholder alone is not sufficient.` };

      case "image-must-have-alt":
        return this.checkImageAlt(component)
          ? null
          : { ...base, suggestion: `Add alt text to Image "${component.id}" or set decorative=true` };

      case "heading-hierarchy":
        return this.checkHeadingHierarchy(component, headingLevels)
          ? null
          : { ...base, severity: "high", suggestion: `Heading level ${component.level} skips a level. Previous was h${headingLevels[headingLevels.length - 1] || 0}` };

      case "modal-must-have-title":
        return this.checkHasAnyProp(component, rule.requiredProps)
          ? null
          : { ...base, suggestion: `Add aria-label or title to Modal "${component.id}"` };

      case "link-must-be-descriptive":
        return this.checkLinkDescriptive(component)
          ? null
          : { ...base, suggestion: `Replace generic link text with descriptive text in Link "${component.id}"` };

      case "live-region-must-have-aria-live":
        return component["aria-live"]
          ? null
          : { ...base, suggestion: `Add aria-live="polite" or aria-live="assertive" to ${component.component} "${component.id}"` };

      case "table-must-have-headers":
        return (component.headers || component["aria-label"])
          ? null
          : { ...base, suggestion: `Add headers or aria-label to Table "${component.id}"` };

      case "required-fields-must-be-indicated":
        return this.checkRequiredIndication(component)
          ? null
          : { ...base, severity: "medium", suggestion: `If "${component.id}" is required, add required=true and aria-required="true"` };

      default:
        // Generic required-props check for unknown rules
        return this.checkHasAnyProp(component, rule.requiredProps)
          ? null
          : base;
    }
  }

  /** Check if component has at least one of the required props (OR logic). */
  private checkHasAnyProp(component: A2UIComponent, props: string[]): boolean {
    if (!props.length) return true;
    return props.some((prop) => {
      const val = component[prop];
      return val !== undefined && val !== null && val !== "";
    });
  }

  private checkFormLabel(component: A2UIComponent): boolean {
    // Must have label or aria-label — placeholder alone is NOT sufficient
    return !!(component.label || component["aria-label"] || component["aria-labelledby"]);
  }

  private checkImageAlt(component: A2UIComponent): boolean {
    if (component.decorative === true) return true;
    return !!(component.alt || component["aria-label"]);
  }

  private checkHeadingHierarchy(component: A2UIComponent, previous: number[]): boolean {
    if (!component.level) return false; // Heading must have a level
    if (previous.length === 0) return component.level <= 2; // First heading should be h1 or h2
    const lastLevel = previous[previous.length - 1];
    return component.level <= lastLevel + 1; // Can go same, up, or one deeper
  }

  private checkLinkDescriptive(component: A2UIComponent): boolean {
    const text = (component.text || component["aria-label"] || "").toLowerCase().trim();
    return text.length > 0 && !GENERIC_LINK_TEXTS.has(text);
  }

  private checkRequiredIndication(component: A2UIComponent): boolean {
    // If the field isn't required, this rule passes automatically
    if (!component.required) return true;
    // If required, it should have the required attribute set
    return component.required === true;
  }

  get ruleCount(): number {
    return this.rules.length;
  }

  get standardName(): string {
    return this.standard;
  }
}
