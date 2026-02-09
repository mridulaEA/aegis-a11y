/**
 * Mock Agent Simulator
 *
 * Simulates an AI agent sending AG-UI events and A2UI messages
 * to test the accessibility middleware and validator in real-time.
 */

import type { AGUIEvent, A2UIMessage } from "../types";
import { AGUIEventType } from "../types";

export interface AgentScenario {
  name: string;
  description: string;
  events: AGUIEvent[];
  messages: A2UIMessage[];
}

/** Scenario 1: Accessible chat response */
const accessibleChat: AgentScenario = {
  name: "Accessible Chat",
  description: "Agent sends a well-structured text response with proper formatting",
  events: [
    { type: AGUIEventType.RUN_STARTED, runId: "run-1", threadId: "thread-1" },
    { type: AGUIEventType.TEXT_MESSAGE_START, messageId: "msg-1" },
    { type: AGUIEventType.TEXT_MESSAGE_CONTENT, messageId: "msg-1", delta: "Here are the quarterly results:\n\n" },
    { type: AGUIEventType.TEXT_MESSAGE_CONTENT, messageId: "msg-1", delta: "**Revenue**: Up 15% year-over-year\n" },
    { type: AGUIEventType.TEXT_MESSAGE_CONTENT, messageId: "msg-1", delta: "**Costs**: Reduced by 8%\n" },
    { type: AGUIEventType.TEXT_MESSAGE_CONTENT, messageId: "msg-1", delta: "**Net Income**: $2.3M\n" },
    { type: AGUIEventType.TEXT_MESSAGE_END, messageId: "msg-1" },
    { type: AGUIEventType.RUN_FINISHED, runId: "run-1" },
  ],
  messages: [],
};

/** Scenario 2: Inaccessible tool calls */
const inaccessibleToolCalls: AgentScenario = {
  name: "Inaccessible Tool Calls",
  description: "Agent makes tool calls that create UI without accessibility attributes",
  events: [
    { type: AGUIEventType.RUN_STARTED, runId: "run-2", threadId: "thread-1" },
    { type: AGUIEventType.TOOL_CALL_START, toolCallId: "tc-1", toolName: "show_modal", value: { content: "Are you sure?" } },
    { type: AGUIEventType.TOOL_CALL_END, toolCallId: "tc-1" },
    { type: AGUIEventType.TOOL_CALL_START, toolCallId: "tc-2", toolName: "show_notification", value: { message: "Saved" } },
    { type: AGUIEventType.TOOL_CALL_END, toolCallId: "tc-2" },
    { type: AGUIEventType.RUN_FINISHED, runId: "run-2" },
  ],
  messages: [],
};

/** Scenario 3: Accessible form surface */
const accessibleFormSurface: AgentScenario = {
  name: "Accessible Form",
  description: "Agent creates a fully accessible form surface",
  events: [],
  messages: [
    {
      type: "createSurface",
      surfaceId: "form-surface-1",
      title: "Contact Information",
      layout: "vertical",
      components: [
        { id: "form-heading", component: "Heading", level: 2, text: "Contact Form" },
        { id: "name-input", component: "TextField", label: "Full Name", "aria-label": "Full Name", required: true, placeholder: "John Doe" },
        { id: "email-input", component: "TextField", label: "Email Address", "aria-label": "Email Address", required: true, placeholder: "john@example.com" },
        { id: "subject-picker", component: "ChoicePicker", label: "Subject", "aria-label": "Subject", options: [
          { value: "general", label: "General Inquiry" },
          { value: "support", label: "Technical Support" },
          { value: "sales", label: "Sales" },
        ]},
        { id: "message-area", component: "TextArea", label: "Message", "aria-label": "Message", placeholder: "How can we help?" },
        { id: "terms-check", component: "CheckBox", label: "I agree to the terms of service", text: "I agree to the terms of service" },
        { id: "submit-btn", component: "Button", text: "Send Message", "aria-label": "Send message", label: "Send Message" },
      ],
    },
  ],
};

/** Scenario 4: Inaccessible UI surface */
const inaccessibleSurface: AgentScenario = {
  name: "Inaccessible Surface",
  description: "Agent creates a surface with multiple accessibility violations",
  events: [],
  messages: [
    {
      type: "createSurface",
      surfaceId: "bad-surface-1",
      layout: "vertical",
      components: [
        { id: "bad-heading", component: "Heading", level: 4, text: "Results" },
        { id: "icon-btn", component: "Button" },
        { id: "search-field", component: "TextField", placeholder: "Search..." },
        { id: "logo", component: "Image", src: "/logo.png" },
        { id: "generic-link", component: "Link", text: "click here" },
        { id: "no-title-modal", component: "Modal" },
        { id: "silent-alert", component: "Alert", text: "Something happened" },
        { id: "data-table", component: "Table", rows: [{ col1: "val1" }] },
      ],
    },
  ],
};

/** Scenario 5: State delta with focus management issue */
const focusManagementIssue: AgentScenario = {
  name: "Focus Management",
  description: "Agent adds modal via state delta without focus management",
  events: [
    { type: AGUIEventType.RUN_STARTED, runId: "run-3", threadId: "thread-1" },
    {
      type: AGUIEventType.STATE_DELTA,
      delta: [
        {
          op: "add",
          path: "/ui/component/confirmDialog",
          value: { component: "Modal", title: "Confirm" },
        },
      ] as unknown as string,
    },
    { type: AGUIEventType.RUN_FINISHED, runId: "run-3" },
  ],
  messages: [],
};

/** Scenario 6: Emoji-only and long unstructured response */
const textAccessibilityIssues: AgentScenario = {
  name: "Text Issues",
  description: "Agent sends emoji-only content and long unstructured text",
  events: [
    { type: AGUIEventType.RUN_STARTED, runId: "run-4", threadId: "thread-1" },
    { type: AGUIEventType.TEXT_MESSAGE_START, messageId: "msg-emoji" },
    { type: AGUIEventType.TEXT_MESSAGE_CONTENT, messageId: "msg-emoji", delta: "👍🎉✅" },
    { type: AGUIEventType.TEXT_MESSAGE_END, messageId: "msg-emoji" },
    { type: AGUIEventType.TEXT_MESSAGE_START, messageId: "msg-long" },
    { type: AGUIEventType.TEXT_MESSAGE_CONTENT, messageId: "msg-long", delta: "A".repeat(2500) },
    { type: AGUIEventType.TEXT_MESSAGE_END, messageId: "msg-long" },
    { type: AGUIEventType.RUN_FINISHED, runId: "run-4" },
  ],
  messages: [],
};

export const ALL_SCENARIOS: AgentScenario[] = [
  accessibleChat,
  inaccessibleToolCalls,
  accessibleFormSurface,
  inaccessibleSurface,
  focusManagementIssue,
  textAccessibilityIssues,
];

/**
 * Simulate an async event stream with configurable delay.
 */
export async function* simulateEventStream(
  events: AGUIEvent[],
  delayMs = 200
): AsyncIterable<AGUIEvent> {
  for (const event of events) {
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    yield event;
  }
}

/**
 * Simulate an async message stream with configurable delay.
 */
export async function* simulateMessageStream(
  messages: A2UIMessage[],
  delayMs = 500
): AsyncIterable<A2UIMessage> {
  for (const message of messages) {
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    yield message;
  }
}
