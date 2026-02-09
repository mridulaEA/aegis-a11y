import { describe, it, expect } from "vitest";
import { RulesEngine } from "../../src/rules/engine";
import type { A2UIComponent, AccessibilityStandard } from "../../src/types";
import rulesConfig from "../../config/accessibility-rules.json";

const engine = new RulesEngine(rulesConfig as AccessibilityStandard);

describe("RulesEngine", () => {
  it("loads all enabled rules", () => {
    expect(engine.ruleCount).toBe(10);
    expect(engine.standardName).toBe("Enterprise Accessibility Standard 2026");
  });

  describe("interactive-must-have-name", () => {
    it("passes when button has aria-label", () => {
      const components: A2UIComponent[] = [
        { id: "btn-1", component: "Button", "aria-label": "Submit form" },
      ];
      const report = engine.validate(components);
      expect(report.violations).toHaveLength(0);
      expect(report.passes).toBeGreaterThan(0);
    });

    it("passes when button has text", () => {
      const components: A2UIComponent[] = [
        { id: "btn-2", component: "Button", text: "Submit" },
      ];
      const report = engine.validate(components);
      const nameViolations = report.violations.filter(
        (v) => v.ruleId === "interactive-must-have-name"
      );
      expect(nameViolations).toHaveLength(0);
    });

    it("fails when button has no accessible name", () => {
      const components: A2UIComponent[] = [
        { id: "btn-3", component: "Button" },
      ];
      const report = engine.validate(components);
      const nameViolation = report.violations.find(
        (v) => v.ruleId === "interactive-must-have-name"
      );
      expect(nameViolation).toBeDefined();
      expect(nameViolation?.severity).toBe("critical");
    });
  });

  describe("form-input-must-have-label", () => {
    it("passes when field has label", () => {
      const components: A2UIComponent[] = [
        { id: "input-1", component: "TextField", label: "Email" },
      ];
      const report = engine.validate(components);
      const labelViolations = report.violations.filter(
        (v) => v.ruleId === "form-input-must-have-label"
      );
      expect(labelViolations).toHaveLength(0);
    });

    it("fails when field only has placeholder", () => {
      const components: A2UIComponent[] = [
        { id: "input-2", component: "TextField", placeholder: "Enter email" },
      ];
      const report = engine.validate(components);
      const labelViolation = report.violations.find(
        (v) => v.ruleId === "form-input-must-have-label"
      );
      expect(labelViolation).toBeDefined();
      expect(labelViolation?.severity).toBe("critical");
    });
  });

  describe("image-must-have-alt", () => {
    it("passes when image has alt text", () => {
      const components: A2UIComponent[] = [
        { id: "img-1", component: "Image", alt: "Company logo" },
      ];
      const report = engine.validate(components);
      const altViolations = report.violations.filter(
        (v) => v.ruleId === "image-must-have-alt"
      );
      expect(altViolations).toHaveLength(0);
    });

    it("passes when image is marked as decorative", () => {
      const components: A2UIComponent[] = [
        { id: "img-2", component: "Image", decorative: true },
      ];
      const report = engine.validate(components);
      const altViolations = report.violations.filter(
        (v) => v.ruleId === "image-must-have-alt"
      );
      expect(altViolations).toHaveLength(0);
    });

    it("fails when image has no alt text", () => {
      const components: A2UIComponent[] = [
        { id: "img-3", component: "Image" },
      ];
      const report = engine.validate(components);
      const altViolation = report.violations.find(
        (v) => v.ruleId === "image-must-have-alt"
      );
      expect(altViolation).toBeDefined();
      expect(altViolation?.severity).toBe("high");
    });
  });

  describe("heading-hierarchy", () => {
    it("passes with valid heading order h1 → h2 → h3", () => {
      const components: A2UIComponent[] = [
        { id: "h1", component: "Heading", level: 1, text: "Title" },
        { id: "h2", component: "Heading", level: 2, text: "Section" },
        { id: "h3", component: "Heading", level: 3, text: "Subsection" },
      ];
      const report = engine.validate(components);
      const headingViolations = report.violations.filter(
        (v) => v.ruleId === "heading-hierarchy"
      );
      expect(headingViolations).toHaveLength(0);
    });

    it("fails when heading level is skipped (h1 → h3)", () => {
      const components: A2UIComponent[] = [
        { id: "h1", component: "Heading", level: 1, text: "Title" },
        { id: "h3", component: "Heading", level: 3, text: "Skipped h2" },
      ];
      const report = engine.validate(components);
      const headingViolation = report.violations.find(
        (v) => v.ruleId === "heading-hierarchy"
      );
      expect(headingViolation).toBeDefined();
    });
  });

  describe("modal-must-have-title", () => {
    it("passes when modal has title", () => {
      const components: A2UIComponent[] = [
        { id: "modal-1", component: "Modal", title: "Confirm Action" },
      ];
      const report = engine.validate(components);
      const modalViolations = report.violations.filter(
        (v) => v.ruleId === "modal-must-have-title"
      );
      expect(modalViolations).toHaveLength(0);
    });

    it("fails when modal has no title or aria-label", () => {
      const components: A2UIComponent[] = [
        { id: "modal-2", component: "Modal" },
      ];
      const report = engine.validate(components);
      const modalViolation = report.violations.find(
        (v) => v.ruleId === "modal-must-have-title"
      );
      expect(modalViolation).toBeDefined();
      expect(modalViolation?.severity).toBe("critical");
    });
  });

  describe("link-must-be-descriptive", () => {
    it("passes with descriptive link text", () => {
      const components: A2UIComponent[] = [
        { id: "link-1", component: "Link", text: "View accessibility report" },
      ];
      const report = engine.validate(components);
      const linkViolations = report.violations.filter(
        (v) => v.ruleId === "link-must-be-descriptive"
      );
      expect(linkViolations).toHaveLength(0);
    });

    it("fails with generic 'click here' text", () => {
      const components: A2UIComponent[] = [
        { id: "link-2", component: "Link", text: "click here" },
      ];
      const report = engine.validate(components);
      const linkViolation = report.violations.find(
        (v) => v.ruleId === "link-must-be-descriptive"
      );
      expect(linkViolation).toBeDefined();
      expect(linkViolation?.severity).toBe("medium");
    });
  });

  describe("live-region-must-have-aria-live", () => {
    it("passes when alert has aria-live", () => {
      const components: A2UIComponent[] = [
        { id: "alert-1", component: "Alert", "aria-live": "polite", text: "Saved" },
      ];
      const report = engine.validate(components);
      const liveViolations = report.violations.filter(
        (v) => v.ruleId === "live-region-must-have-aria-live"
      );
      expect(liveViolations).toHaveLength(0);
    });

    it("fails when alert has no aria-live", () => {
      const components: A2UIComponent[] = [
        { id: "alert-2", component: "Alert", text: "Error occurred" },
      ];
      const report = engine.validate(components);
      const liveViolation = report.violations.find(
        (v) => v.ruleId === "live-region-must-have-aria-live"
      );
      expect(liveViolation).toBeDefined();
    });
  });

  describe("table-must-have-headers", () => {
    it("passes when table has headers", () => {
      const components: A2UIComponent[] = [
        { id: "table-1", component: "Table", headers: ["Name", "Role"] },
      ];
      const report = engine.validate(components);
      const tableViolations = report.violations.filter(
        (v) => v.ruleId === "table-must-have-headers"
      );
      expect(tableViolations).toHaveLength(0);
    });

    it("fails when table has no headers", () => {
      const components: A2UIComponent[] = [
        { id: "table-2", component: "Table" },
      ];
      const report = engine.validate(components);
      const tableViolation = report.violations.find(
        (v) => v.ruleId === "table-must-have-headers"
      );
      expect(tableViolation).toBeDefined();
    });
  });

  describe("recursive validation", () => {
    it("validates nested children", () => {
      const components: A2UIComponent[] = [
        {
          id: "card-1",
          component: "Card",
          children: [
            { id: "btn-nested", component: "Button" },
            { id: "img-nested", component: "Image" },
          ],
        },
      ];
      const report = engine.validate(components);
      expect(report.violations.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe("score calculation", () => {
    it("returns 100 for fully accessible components", () => {
      const components: A2UIComponent[] = [
        { id: "btn", component: "Button", "aria-label": "OK", label: "OK", text: "OK" },
      ];
      const report = engine.validate(components);
      expect(report.score).toBe(100);
    });

    it("returns 100 when no components to check", () => {
      const report = engine.validate([]);
      expect(report.score).toBe(100);
    });
  });
});
