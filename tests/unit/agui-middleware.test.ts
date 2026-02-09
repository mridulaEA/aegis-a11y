import { describe, it, expect, vi } from "vitest";
import { AGUIAccessibilityMiddleware } from "../../src/middleware/agui-middleware";
import type { AGUIEvent } from "../../src/types";
import { AGUIEventType } from "../../src/types";

describe("AGUIAccessibilityMiddleware", () => {
  it("initializes with default config", () => {
    const mw = new AGUIAccessibilityMiddleware();
    expect(mw.stats.eventsProcessed).toBe(0);
    expect(mw.allViolations).toHaveLength(0);
  });

  describe("TEXT_MESSAGE_CONTENT validation", () => {
    it("detects emoji-only content", () => {
      const mw = new AGUIAccessibilityMiddleware({ logViolations: false });
      const event: AGUIEvent = {
        type: AGUIEventType.TEXT_MESSAGE_CONTENT,
        messageId: "msg-1",
        delta: "🎉🎊🥳",
      };
      const violations = mw.validateEvent(event);
      expect(violations).toHaveLength(1);
      expect(violations[0].ruleId).toBe("agui-text-no-emoji-only");
      expect(violations[0].wcag).toBe("1.1.1");
    });

    it("passes text with alphanumeric content", () => {
      const mw = new AGUIAccessibilityMiddleware({ logViolations: false });
      const event: AGUIEvent = {
        type: AGUIEventType.TEXT_MESSAGE_CONTENT,
        messageId: "msg-2",
        delta: "Hello world 🎉",
      };
      const violations = mw.validateEvent(event);
      expect(violations).toHaveLength(0);
    });
  });

  describe("TEXT_MESSAGE_END validation", () => {
    it("detects long unstructured text", () => {
      const mw = new AGUIAccessibilityMiddleware({ logViolations: false });
      // Accumulate a long message without newlines
      const longText = "a".repeat(2500);
      mw.validateEvent({
        type: AGUIEventType.TEXT_MESSAGE_CONTENT,
        messageId: "msg-long",
        delta: longText,
      });
      const violations = mw.validateEvent({
        type: AGUIEventType.TEXT_MESSAGE_END,
        messageId: "msg-long",
      });
      expect(violations).toHaveLength(1);
      expect(violations[0].ruleId).toBe("agui-text-structure");
      expect(violations[0].wcag).toBe("1.3.1");
    });

    it("passes structured long text", () => {
      const mw = new AGUIAccessibilityMiddleware({ logViolations: false });
      const structuredText = ("Line of text\n").repeat(200);
      mw.validateEvent({
        type: AGUIEventType.TEXT_MESSAGE_CONTENT,
        messageId: "msg-structured",
        delta: structuredText,
      });
      const violations = mw.validateEvent({
        type: AGUIEventType.TEXT_MESSAGE_END,
        messageId: "msg-structured",
      });
      const structureViolations = violations.filter(
        (v) => v.ruleId === "agui-text-structure"
      );
      expect(structureViolations).toHaveLength(0);
    });
  });

  describe("TOOL_CALL_START validation", () => {
    it("detects modal without aria-label", () => {
      const mw = new AGUIAccessibilityMiddleware({ logViolations: false });
      const event: AGUIEvent = {
        type: AGUIEventType.TOOL_CALL_START,
        toolCallId: "tc-1",
        toolName: "show_modal",
        value: { content: "Are you sure?" },
      };
      const violations = mw.validateEvent(event);
      const modalViolation = violations.find(
        (v) => v.ruleId === "agui-tool-modal-label"
      );
      expect(modalViolation).toBeDefined();
      expect(modalViolation?.severity).toBe("critical");
    });

    it("passes modal with title", () => {
      const mw = new AGUIAccessibilityMiddleware({ logViolations: false });
      const event: AGUIEvent = {
        type: AGUIEventType.TOOL_CALL_START,
        toolCallId: "tc-2",
        toolName: "show_modal",
        value: { title: "Confirm Action", content: "Are you sure?" },
      };
      const violations = mw.validateEvent(event);
      const modalViolation = violations.find(
        (v) => v.ruleId === "agui-tool-modal-label"
      );
      expect(modalViolation).toBeUndefined();
    });

    it("detects notification without aria-live", () => {
      const mw = new AGUIAccessibilityMiddleware({ logViolations: false });
      const event: AGUIEvent = {
        type: AGUIEventType.TOOL_CALL_START,
        toolCallId: "tc-3",
        toolName: "show_notification",
        value: { message: "Saved!" },
      };
      const violations = mw.validateEvent(event);
      const liveViolation = violations.find(
        (v) => v.ruleId === "agui-tool-live-region"
      );
      expect(liveViolation).toBeDefined();
      expect(liveViolation?.severity).toBe("high");
    });
  });

  describe("STATE_DELTA validation", () => {
    it("detects modal added without focus management", () => {
      const mw = new AGUIAccessibilityMiddleware({ logViolations: false });
      const event: AGUIEvent = {
        type: AGUIEventType.STATE_DELTA,
        delta: [
          {
            op: "add",
            path: "/ui/component/confirmDialog",
            value: { component: "Modal", title: "Confirm" },
          },
        ] as unknown as string,
      };
      const violations = mw.validateEvent(event);
      const focusViolation = violations.find(
        (v) => v.ruleId === "agui-state-focus-management"
      );
      expect(focusViolation).toBeDefined();
      expect(focusViolation?.wcag).toBe("2.4.3");
    });
  });

  describe("CUSTOM event validation", () => {
    it("detects focus event without target", () => {
      const mw = new AGUIAccessibilityMiddleware({ logViolations: false });
      const event: AGUIEvent = {
        type: AGUIEventType.CUSTOM,
        name: "navigate-to-section",
        value: { section: "results" },
      };
      const violations = mw.validateEvent(event);
      expect(violations).toHaveLength(1);
      expect(violations[0].ruleId).toBe("agui-custom-focus-target");
    });

    it("passes focus event with target", () => {
      const mw = new AGUIAccessibilityMiddleware({ logViolations: false });
      const event: AGUIEvent = {
        type: AGUIEventType.CUSTOM,
        name: "focus-element",
        value: { target: "#result-heading" },
      };
      const violations = mw.validateEvent(event);
      expect(violations).toHaveLength(0);
    });
  });

  describe("wrapStream", () => {
    it("validates each event in the stream", async () => {
      const mw = new AGUIAccessibilityMiddleware({ logViolations: false });

      async function* mockStream(): AsyncIterable<AGUIEvent> {
        yield { type: AGUIEventType.RUN_STARTED };
        yield { type: AGUIEventType.TEXT_MESSAGE_CONTENT, messageId: "m1", delta: "Hello" };
        yield { type: AGUIEventType.TEXT_MESSAGE_END, messageId: "m1" };
        yield { type: AGUIEventType.RUN_FINISHED };
      }

      const events: AGUIEvent[] = [];
      for await (const event of mw.wrapStream(mockStream())) {
        events.push(event);
      }

      expect(events).toHaveLength(4);
      expect(mw.stats.eventsProcessed).toBe(4);
    });
  });

  describe("onViolation callback", () => {
    it("calls callback for each violation", () => {
      const onViolation = vi.fn();
      const mw = new AGUIAccessibilityMiddleware({
        logViolations: false,
        onViolation,
      });

      mw.validateEvent({
        type: AGUIEventType.TEXT_MESSAGE_CONTENT,
        messageId: "msg-emoji",
        delta: "🎉🎊",
      });

      expect(onViolation).toHaveBeenCalledTimes(1);
      expect(onViolation).toHaveBeenCalledWith(
        expect.objectContaining({ ruleId: "agui-text-no-emoji-only" })
      );
    });
  });

  describe("stats and reset", () => {
    it("tracks statistics correctly", () => {
      const mw = new AGUIAccessibilityMiddleware({ logViolations: false });

      mw.validateEvent({
        type: AGUIEventType.TEXT_MESSAGE_CONTENT,
        messageId: "m1",
        delta: "🎉",
      });
      mw.validateEvent({
        type: AGUIEventType.TOOL_CALL_START,
        toolCallId: "t1",
        toolName: "show_modal",
        value: {},
      });

      expect(mw.stats.eventsProcessed).toBe(2);
      expect(mw.stats.totalViolations).toBe(2);
      expect(mw.stats.bySeverity.critical).toBe(1);
      expect(mw.stats.bySeverity.medium).toBe(1);

      mw.reset();
      expect(mw.stats.eventsProcessed).toBe(0);
      expect(mw.stats.totalViolations).toBe(0);
    });
  });
});
