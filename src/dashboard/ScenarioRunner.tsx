import React, { useState, useCallback } from "react";
import { ALL_SCENARIOS, simulateEventStream, simulateMessageStream } from "../demo/mock-agent";
import { AGUIAccessibilityMiddleware } from "../middleware/agui-middleware";
import { A2UIValidator } from "../validator/a2ui-validator";
import type { A11yViolation, A11yReport, A2UIMessage, AccessibilityStandard } from "../types";
import rulesConfig from "../../config/accessibility-rules.json";

interface Props {
  onViolation: (violation: A11yViolation) => void;
  onReport: (report: A11yReport) => void;
  onSurface: (message: A2UIMessage) => void;
}

export const ScenarioRunner: React.FC<Props> = ({ onViolation, onReport, onSurface }) => {
  const [running, setRunning] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>([]);

  const log = useCallback((msg: string) => {
    setLogs((prev) => [...prev, `[${new Date().toISOString().slice(11, 19)}] ${msg}`]);
  }, []);

  const runScenario = useCallback(
    async (scenarioName: string) => {
      const scenario = ALL_SCENARIOS.find((s) => s.name === scenarioName);
      if (!scenario) return;

      setRunning(scenarioName);
      setLogs([]);
      log(`Starting scenario: ${scenario.name}`);
      log(scenario.description);

      // Run AG-UI event stream through middleware
      if (scenario.events.length > 0) {
        log(`Processing ${scenario.events.length} AG-UI events...`);
        const middleware = new AGUIAccessibilityMiddleware({
          logViolations: false,
          onViolation: (v) => {
            log(`[AG-UI] ${v.severity.toUpperCase()}: ${v.message}`);
            onViolation(v);
          },
        });

        const stream = simulateEventStream(scenario.events, 150);
        for await (const event of middleware.wrapStream(stream)) {
          log(`  Event: ${event.type}${event.messageId ? ` (${event.messageId})` : ""}${event.toolName ? ` — ${event.toolName}` : ""}`);
        }

        log(`AG-UI middleware: ${middleware.stats.eventsProcessed} events, ${middleware.stats.totalViolations} violations`);
      }

      // Run A2UI messages through validator
      if (scenario.messages.length > 0) {
        log(`Processing ${scenario.messages.length} A2UI messages...`);
        const validator = new A2UIValidator(rulesConfig as AccessibilityStandard, {
          onReport: (report) => {
            log(`[A2UI] Report: score=${report.score}%, violations=${report.violations.length}`);
            onReport(report);
          },
        });

        const msgStream = simulateMessageStream(scenario.messages, 300);
        for await (const { message, report } of validator.validateStream(msgStream)) {
          log(`  Surface: ${message.surfaceId} (${message.type})`);
          onSurface(message);
          for (const v of report.violations) {
            log(`  [A2UI] ${v.severity.toUpperCase()}: ${v.message}`);
          }
        }
      }

      log(`Scenario complete: ${scenario.name}`);
      setRunning(null);
    },
    [log, onViolation, onReport, onSurface]
  );

  const runAll = useCallback(async () => {
    for (const scenario of ALL_SCENARIOS) {
      await runScenario(scenario.name);
      await new Promise((r) => setTimeout(r, 500));
    }
  }, [runScenario]);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold">Scenario Runner</h2>
        <button
          onClick={runAll}
          disabled={running !== null}
          className="px-4 py-2 bg-blue-600 text-white rounded text-sm font-medium hover:bg-blue-700 disabled:opacity-50 min-h-[44px]"
          aria-label="Run all scenarios"
        >
          Run All Scenarios
        </button>
      </div>

      {/* Scenario Cards */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {ALL_SCENARIOS.map((scenario) => (
          <div
            key={scenario.name}
            className="bg-slate-900 border border-slate-800 rounded-lg p-4"
          >
            <h3 className="font-medium mb-1">{scenario.name}</h3>
            <p className="text-sm text-slate-400 mb-3">{scenario.description}</p>
            <div className="flex gap-2 text-xs text-slate-500 mb-3">
              {scenario.events.length > 0 && (
                <span className="bg-slate-800 px-2 py-0.5 rounded">
                  {scenario.events.length} AG-UI events
                </span>
              )}
              {scenario.messages.length > 0 && (
                <span className="bg-slate-800 px-2 py-0.5 rounded">
                  {scenario.messages.length} A2UI messages
                </span>
              )}
            </div>
            <button
              onClick={() => runScenario(scenario.name)}
              disabled={running !== null}
              aria-label={`Run scenario: ${scenario.name}`}
              className="w-full px-3 py-2 border border-slate-700 rounded text-sm hover:bg-slate-800 disabled:opacity-50 min-h-[44px]"
            >
              {running === scenario.name ? "Running..." : "Run"}
            </button>
          </div>
        ))}
      </div>

      {/* Live Log */}
      <section aria-label="Scenario execution log">
        <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-3">
          Execution Log
        </h3>
        <div
          className="bg-slate-950 border border-slate-800 rounded-lg p-4 max-h-80 overflow-y-auto font-mono text-xs"
          role="log"
          aria-live="polite"
          aria-relevant="additions"
        >
          {logs.length === 0 ? (
            <p className="text-slate-600">Select a scenario and click Run to begin...</p>
          ) : (
            logs.map((line, i) => (
              <div
                key={i}
                className={`py-0.5 ${
                  line.includes("CRITICAL") ? "text-red-400" :
                  line.includes("HIGH") ? "text-orange-400" :
                  line.includes("MEDIUM") ? "text-yellow-400" :
                  line.includes("complete") ? "text-green-400" :
                  "text-slate-300"
                }`}
              >
                {line}
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};
