import { describe, it, expect, vi } from "vitest";
import { A2UIValidator } from "../../src/validator/a2ui-validator";
import type { A2UIMessage, AccessibilityStandard } from "../../src/types";
import rulesConfig from "../../config/accessibility-rules.json";

const config = rulesConfig as AccessibilityStandard;

describe("A2UIValidator", () => {
  it("validates a message with accessible components", () => {
    const validator = new A2UIValidator(config);
    const message: A2UIMessage = {
      type: "createSurface",
      surfaceId: "surface-1",
      title: "Test Surface",
      components: [
        { id: "btn-1", component: "Button", "aria-label": "Submit", text: "Submit", label: "Submit" },
        { id: "txt-1", component: "Text", text: "Hello world" },
      ],
    };
    const result = validator.validateMessage(message);
    expect(result.report.violations).toHaveLength(0);
    expect(result.blocked).toBe(false);
  });

  it("detects violations in inaccessible components", () => {
    const validator = new A2UIValidator(config);
    const message: A2UIMessage = {
      type: "createSurface",
      surfaceId: "surface-2",
      components: [
        { id: "btn-bad", component: "Button" },
        { id: "img-bad", component: "Image" },
        { id: "input-bad", component: "TextField", placeholder: "Email" },
      ],
    };
    const result = validator.validateMessage(message);
    expect(result.report.violations.length).toBeGreaterThanOrEqual(3);
  });

  it("blocks messages with critical violations when configured", () => {
    const validator = new A2UIValidator(config, { blockOnCritical: true });
    const message: A2UIMessage = {
      type: "createSurface",
      surfaceId: "surface-3",
      components: [
        { id: "modal-bad", component: "Modal" },
      ],
    };
    const result = validator.validateMessage(message);
    expect(result.blocked).toBe(true);
  });

  it("does not block when there are no critical violations", () => {
    const validator = new A2UIValidator(config, { blockOnCritical: true });
    const message: A2UIMessage = {
      type: "createSurface",
      surfaceId: "surface-4",
      components: [
        { id: "link-generic", component: "Link", text: "click here", "aria-label": "click here", label: "click here" },
      ],
    };
    const result = validator.validateMessage(message);
    // link-must-be-descriptive is medium, not critical
    expect(result.blocked).toBe(false);
  });

  describe("auto-fix", () => {
    it("adds aria-label to button without accessible name", () => {
      const validator = new A2UIValidator(config, { autoFix: true });
      const message: A2UIMessage = {
        type: "createSurface",
        surfaceId: "surface-5",
        components: [
          { id: "submit-btn", component: "Button" },
        ],
      };
      const result = validator.validateMessage(message);
      const fixedBtn = result.message.components?.[0];
      expect(fixedBtn?.["aria-label"]).toBe("Submit Btn");
    });

    it("promotes placeholder to label for form fields", () => {
      const validator = new A2UIValidator(config, { autoFix: true });
      const message: A2UIMessage = {
        type: "createSurface",
        surfaceId: "surface-6",
        components: [
          { id: "email-field", component: "TextField", placeholder: "Enter email" },
        ],
      };
      const result = validator.validateMessage(message);
      const fixedField = result.message.components?.[0];
      expect(fixedField?.label).toBe("Enter email");
    });

    it("adds alt text to images", () => {
      const validator = new A2UIValidator(config, { autoFix: true });
      const message: A2UIMessage = {
        type: "createSurface",
        surfaceId: "surface-7",
        components: [
          { id: "hero-image", component: "Image" },
        ],
      };
      const result = validator.validateMessage(message);
      const fixedImg = result.message.components?.[0];
      expect(fixedImg?.alt).toBe("Image: Hero Image");
    });

    it("adds aria-live to alerts", () => {
      const validator = new A2UIValidator(config, { autoFix: true });
      const message: A2UIMessage = {
        type: "createSurface",
        surfaceId: "surface-8",
        components: [
          { id: "save-alert", component: "Alert", text: "Saved" },
        ],
      };
      const result = validator.validateMessage(message);
      const fixedAlert = result.message.components?.[0];
      expect(fixedAlert?.["aria-live"]).toBe("polite");
    });
  });

  describe("stream validation", () => {
    it("validates a stream of messages", async () => {
      const validator = new A2UIValidator(config);

      async function* mockStream(): AsyncIterable<A2UIMessage> {
        yield {
          type: "createSurface",
          surfaceId: "s1",
          title: "Test",
          components: [
            { id: "btn", component: "Button", text: "OK", "aria-label": "OK", label: "OK" },
          ],
        };
        yield {
          type: "updateComponents",
          surfaceId: "s1",
          components: [
            { id: "btn-bad", component: "Button" },
          ],
        };
        yield {
          type: "removeSurface",
          surfaceId: "s1",
        };
      }

      const results: Array<{ message: A2UIMessage; report: { violations: unknown[] } }> = [];
      for await (const result of validator.validateStream(mockStream())) {
        results.push(result);
      }

      expect(results).toHaveLength(3);
      // First message: no violations
      expect(results[0].report.violations).toHaveLength(0);
      // Second message: violations
      expect(results[1].report.violations.length).toBeGreaterThan(0);
      // Third message: pass-through
      expect(results[2].report.violations).toHaveLength(0);
    });
  });

  describe("onReport callback", () => {
    it("calls callback for each report", () => {
      const onReport = vi.fn();
      const validator = new A2UIValidator(config, { onReport });
      validator.validateMessage({
        type: "createSurface",
        surfaceId: "s1",
        components: [{ id: "b", component: "Button", text: "OK", label: "OK" }],
      });
      expect(onReport).toHaveBeenCalledTimes(1);
    });
  });

  describe("aggregate stats", () => {
    it("tracks aggregate score across reports", () => {
      const validator = new A2UIValidator(config);

      // Good message
      validator.validateMessage({
        type: "createSurface",
        surfaceId: "s1",
        components: [{ id: "b", component: "Button", text: "OK", label: "OK", "aria-label": "OK" }],
      });

      expect(validator.aggregateScore).toBe(100);
      expect(validator.allReports).toHaveLength(1);

      validator.reset();
      expect(validator.allReports).toHaveLength(0);
      expect(validator.aggregateScore).toBe(100);
    });
  });
});
