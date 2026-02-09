# Aegis A11y

**Accessibility Shield for Agentic Interfaces**

Aegis validates and enforces WCAG 2.2 AA compliance for AI agent-driven UIs built on the AG-UI and A2UI protocols. It intercepts agent event streams, validates component trees, auto-fixes common violations, and gates deployments through CI/CD quality checks.

---

## Architecture

```
┌──────────────┐    AG-UI Events     ┌───────────────────────┐
│   AI Agent   │ ──────────────────→ │  AG-UI Middleware      │
│  (LLM/Tool)  │                     │  • Emoji-only text     │
└──────┬───────┘                     │  • Unstructured text   │
       │                             │  • Modal labels        │
       │ A2UI Messages               │  • Live regions        │
       │                             │  • Focus management    │
       ▼                             └──────────┬────────────┘
┌──────────────┐                                │ violations
│ A2UI         │    Components       ┌──────────▼────────────┐
│ Validator    │ ←─────────────────  │  Rules Engine          │
│ • Schema     │                     │  • 10 WCAG 2.2 AA     │
│ • Auto-fix   │                     │    rules (policy-as-   │
│ • Block      │                     │    code JSON)          │
└──────┬───────┘                     │  • Recursive tree      │
       │                             │    validation          │
       │ validated                   └────────────────────────┘
       ▼
┌──────────────┐                     ┌────────────────────────┐
│ Accessible   │                     │  CI/CD Quality Gate    │
│ Renderer     │                     │  • Min score: 90%      │
│ • Semantic   │                     │  • Max critical: 0     │
│   HTML       │                     │  • Fixture validation  │
│ • ARIA attrs │                     │  • GitHub Actions      │
│ • Focus trap │                     │  • PR comments         │
│ • Keyboard   │                     └────────────────────────┘
└──────┬───────┘
       │                             ┌────────────────────────┐
       ▼                             │  Playwright + axe-core │
┌──────────────┐                     │  • E2E a11y audit      │
│  Dashboard   │                     │  • Keyboard nav test   │
│  • Stats     │                     │  • Color contrast      │
│  • Scenarios │                     │  • Focus trap verify   │
│  • Log       │                     │  • Reduced motion      │
└──────────────┘                     └────────────────────────┘
```

## What It Does

| Layer | Protocol | What Gets Validated |
|-------|----------|-------------------|
| **AG-UI Middleware** | AG-UI events | Emoji-only text (1.1.1), long unstructured text (1.3.1), modal tool calls without labels (4.1.2), notifications without aria-live (4.1.3), state deltas missing focus management (2.4.3), custom events without focus targets (2.4.7) |
| **A2UI Validator** | A2UI messages | Interactive elements without names (4.1.2), form inputs without labels (3.3.2), images without alt text (1.1.1), heading hierarchy (1.3.1), modals without titles (4.1.2), generic link text (2.4.4), live regions (4.1.3), tables without headers (1.3.1), required field indication (3.3.2) |
| **Accessible Renderer** | A2UI → HTML | Semantic HTML elements, ARIA attributes, focus traps for modals, keyboard navigation for tabs, screen reader announcements, `prefers-reduced-motion` support, minimum 44px touch targets (2.5.8) |
| **Quality Gate** | CI/CD | Score thresholds, critical/high violation limits, fixture-based regression testing, JSON reports, GitHub PR comments |

## Quick Start

```bash
# Install
npm install

# Run the dashboard
npm run dev

# Run unit tests (47 tests)
npm run test:unit

# Run the quality gate
npm run quality-gate

# Run Playwright + axe-core E2E tests
npx playwright install --with-deps
npm run test:e2e
```

## Project Structure

```
aegis-a11y/
├── config/
│   ├── accessibility-rules.json    # 10 WCAG 2.2 AA rules (policy-as-code)
│   └── quality-gate.json           # CI/CD gate thresholds
├── src/
│   ├── types/index.ts              # AG-UI events, A2UI components, violations
│   ├── rules/engine.ts             # Rules engine (validates A2UI component trees)
│   ├── middleware/
│   │   └── agui-middleware.ts      # AG-UI event stream accessibility interceptor
│   ├── validator/
│   │   └── a2ui-validator.ts       # A2UI message validator with auto-fix
│   ├── renderer/
│   │   ├── A2UIRenderer.tsx        # Main accessible component renderer
│   │   └── components/             # Individual accessible components
│   │       ├── AccessibleButton.tsx
│   │       ├── AccessibleTextField.tsx
│   │       ├── AccessibleModal.tsx  # Focus trap, Escape key, aria-modal
│   │       ├── AccessibleAlert.tsx  # aria-live regions
│   │       ├── AccessibleImage.tsx  # Alt text, decorative handling
│   │       ├── AccessibleTable.tsx  # Scope headers, captions
│   │       ├── AccessibleForm.tsx   # Form landmarks
│   │       └── AccessibleTabs.tsx   # Arrow key nav, ARIA tab pattern
│   ├── dashboard/
│   │   ├── Dashboard.tsx           # Stats, WCAG breakdown, timeline
│   │   ├── ScenarioRunner.tsx      # Run mock agent scenarios
│   │   ├── ViolationLog.tsx        # Filterable violation list
│   │   └── SurfacePreview.tsx      # Rendered surface with auto-fix toggle
│   ├── demo/
│   │   └── mock-agent.ts           # 6 agent scenarios (accessible + inaccessible)
│   ├── styles/aegis.css            # Accessible styles (focus indicators, reduced motion, high contrast)
│   ├── App.tsx                     # Main app with tab navigation
│   └── main.tsx                    # Entry point
├── tests/
│   ├── unit/
│   │   ├── rules-engine.test.ts    # 22 tests
│   │   ├── agui-middleware.test.ts  # 14 tests
│   │   └── a2ui-validator.test.ts   # 11 tests
│   └── e2e/
│       └── accessibility.spec.ts    # Playwright + axe-core WCAG audit
├── scripts/
│   └── quality-gate.ts             # CI/CD quality gate script
├── .github/
│   └── workflows/
│       └── accessibility.yml       # GitHub Actions: test → gate → E2E → report
├── playwright.config.ts
├── vite.config.ts
├── tsconfig.json
└── package.json
```

## Accessibility Rules (Policy-as-Code)

All 10 rules are defined in `config/accessibility-rules.json` and consumed by the rules engine:

| Rule ID | WCAG | Severity | Applies To |
|---------|------|----------|-----------|
| `interactive-must-have-name` | 4.1.2 | Critical | Button, Link, TextField, TextArea, CheckBox, ChoicePicker, RadioGroup, Toggle, Slider, DateTimeInput, Tabs |
| `form-input-must-have-label` | 3.3.2 | Critical | TextField, TextArea, CheckBox, ChoicePicker, RadioGroup, DateTimeInput, Slider |
| `image-must-have-alt` | 1.1.1 | High | Image, Avatar |
| `heading-hierarchy` | 1.3.1 | High | Heading |
| `modal-must-have-title` | 4.1.2 | Critical | Modal |
| `link-must-be-descriptive` | 2.4.4 | Medium | Link |
| `form-must-have-submit` | 3.2.2 | Medium | Form |
| `live-region-must-have-aria-live` | 4.1.3 | High | Alert, ProgressBar |
| `table-must-have-headers` | 1.3.1 | High | Table |
| `required-fields-must-be-indicated` | 3.3.2 | Medium | TextField, TextArea, ChoicePicker, DateTimeInput |

SLA enforcement: Critical = 7 days, High = 30 days, Medium = 90 days, Low = backlog

## AG-UI Middleware Checks

The middleware intercepts AG-UI events before they reach the frontend:

| Event Type | Check | WCAG |
|------------|-------|------|
| `TEXT_MESSAGE_CONTENT` | Emoji-only content detection | 1.1.1 |
| `TEXT_MESSAGE_END` | Long unstructured text (>2000 chars, no newlines) | 1.3.1 |
| `TOOL_CALL_START` | Modal/dialog without aria-label or title | 4.1.2 |
| `TOOL_CALL_START` | Notification/alert without aria-live | 4.1.3 |
| `STATE_DELTA` | Modal added without autoFocus | 2.4.3 |
| `CUSTOM` | Focus/navigate events without target | 2.4.7 |

## Auto-Fix

The A2UI Validator can automatically patch common violations:

- **Missing accessible name** → Generates label from component ID (`submit-btn` → "Submit Btn")
- **Missing form label** → Promotes placeholder to label
- **Missing image alt** → Generates description from component ID
- **Missing modal title** → Adds aria-label from component ID
- **Missing aria-live** → Adds `aria-live="polite"` to alerts

```typescript
const validator = new A2UIValidator(rulesConfig, { autoFix: true });
const result = validator.validateMessage(a2uiMessage);
// result.message contains the patched version
```

## Quality Gate Configuration

Edit `config/quality-gate.json` to set thresholds:

```json
{
  "minScore": 90,
  "maxCritical": 0,
  "maxHigh": 2,
  "maxTotal": 10
}
```

The quality gate runs against JSON fixtures in `tests/fixtures/` and exits with code 1 if any threshold is exceeded.

## Usage as a Library

```typescript
import {
  AGUIAccessibilityMiddleware,
  A2UIValidator,
  RulesEngine,
  A2UIRenderer,
} from "aegis-a11y";

// 1. Wrap an AG-UI event stream
const middleware = new AGUIAccessibilityMiddleware({
  failOnCritical: true,
  onViolation: (v) => console.warn(v),
});
for await (const event of middleware.wrapStream(agentStream)) {
  handleEvent(event);
}

// 2. Validate A2UI messages
const validator = new A2UIValidator(rulesConfig, {
  blockOnCritical: true,
  autoFix: true,
});
const { message, report, blocked } = validator.validateMessage(a2uiMessage);

// 3. Render accessible components
<A2UIRenderer message={validatedMessage} onAction={handleAction} />
```

## Tech Stack

- **TypeScript** — Full type safety across AG-UI events, A2UI components, and violations
- **React 18** — Accessible component renderer with focus management
- **Vite** — Build tooling and dev server
- **Vitest** — 47 unit tests covering rules engine, middleware, and validator
- **Playwright** — E2E browser testing
- **axe-core** — Automated WCAG 2.2 AA auditing in Playwright tests
- **Tailwind CSS** — Accessible styling with focus indicators, reduced motion, high contrast
- **GitHub Actions** — CI/CD pipeline with quality gate and PR reporting

## Standards

- WCAG 2.2 AA (baseline)
- Section 508 (US federal)
- EN 301 549 (EU)
- ADA Title III (US accessibility law)

## License

MIT
