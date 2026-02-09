import React, { useState } from "react";
import type { A11yViolation, Severity } from "../types";

interface Props {
  violations: A11yViolation[];
}

const SEVERITY_COLORS: Record<Severity, string> = {
  critical: "bg-red-900/50 border-red-700 text-red-300",
  high: "bg-orange-900/50 border-orange-700 text-orange-300",
  medium: "bg-yellow-900/50 border-yellow-700 text-yellow-300",
  low: "bg-slate-800 border-slate-700 text-slate-400",
};

const SEVERITY_BADGE: Record<Severity, string> = {
  critical: "bg-red-600",
  high: "bg-orange-600",
  medium: "bg-yellow-600",
  low: "bg-slate-600",
};

export const ViolationLog: React.FC<Props> = ({ violations }) => {
  const [filter, setFilter] = useState<Severity | "all">("all");
  const [expanded, setExpanded] = useState(true);

  const filtered = filter === "all"
    ? violations
    : violations.filter((v) => v.severity === filter);

  if (violations.length === 0) return null;

  return (
    <section aria-label="Violation log" className="mt-8">
      <div className="flex items-center justify-between mb-3">
        <button
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          className="flex items-center gap-2 text-sm font-semibold text-slate-400 uppercase tracking-wide hover:text-white min-h-[44px]"
        >
          <span aria-hidden="true">{expanded ? "▼" : "▶"}</span>
          Violation Log ({violations.length})
        </button>
        <div className="flex gap-1" role="group" aria-label="Filter by severity">
          {(["all", "critical", "high", "medium", "low"] as const).map((sev) => (
            <button
              key={sev}
              onClick={() => setFilter(sev)}
              aria-pressed={filter === sev}
              className={`px-3 py-1 text-xs rounded min-h-[32px] ${
                filter === sev
                  ? "bg-blue-600 text-white"
                  : "bg-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              {sev === "all" ? "All" : sev.charAt(0).toUpperCase() + sev.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {expanded && (
        <div className="space-y-2" role="list" aria-label="Accessibility violations">
          {filtered.length === 0 ? (
            <p className="text-sm text-slate-500">No {filter} violations found.</p>
          ) : (
            filtered.map((v, i) => (
              <div
                key={`${v.ruleId}-${v.componentId}-${i}`}
                role="listitem"
                className={`border rounded-lg p-3 ${SEVERITY_COLORS[v.severity]}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-xs px-1.5 py-0.5 rounded font-medium text-white ${SEVERITY_BADGE[v.severity]}`}>
                        {v.severity.toUpperCase()}
                      </span>
                      <span className="text-xs font-mono text-slate-400">WCAG {v.wcag}</span>
                      <span className="text-xs font-mono text-slate-500">{v.ruleId}</span>
                    </div>
                    <p className="text-sm">{v.message}</p>
                    {v.suggestion && (
                      <p className="text-xs mt-1 opacity-80">
                        Fix: {v.suggestion}
                      </p>
                    )}
                  </div>
                  <div className="text-right text-xs text-slate-500 whitespace-nowrap">
                    <div>{v.componentType}</div>
                    <div className="font-mono">{v.componentId}</div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
};
