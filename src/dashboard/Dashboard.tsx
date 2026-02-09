import React from "react";
import type { A11yViolation, A11yReport } from "../types";

interface Props {
  violations: A11yViolation[];
  reports: A11yReport[];
  onClear: () => void;
}

export const Dashboard: React.FC<Props> = ({ violations, reports, onClear }) => {
  const critical = violations.filter((v) => v.severity === "critical").length;
  const high = violations.filter((v) => v.severity === "high").length;
  const medium = violations.filter((v) => v.severity === "medium").length;
  const low = violations.filter((v) => v.severity === "low").length;

  const avgScore = reports.length > 0
    ? Math.round(reports.reduce((sum, r) => sum + r.score, 0) / reports.length)
    : 100;

  // Group by WCAG criterion
  const byWcag = violations.reduce<Record<string, number>>((acc, v) => {
    acc[v.wcag] = (acc[v.wcag] || 0) + 1;
    return acc;
  }, {});

  // Group by rule
  const byRule = violations.reduce<Record<string, number>>((acc, v) => {
    acc[v.ruleId] = (acc[v.ruleId] || 0) + 1;
    return acc;
  }, {});

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold">Accessibility Overview</h2>
        <button
          onClick={onClear}
          className="px-3 py-1.5 text-sm border border-slate-700 rounded hover:bg-slate-800 min-h-[44px]"
          aria-label="Clear all violations and reports"
        >
          Clear All
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8" role="group" aria-label="Violation statistics">
        <StatCard label="Score" value={`${avgScore}%`} color={avgScore >= 90 ? "text-green-400" : avgScore >= 70 ? "text-yellow-400" : "text-red-400"} />
        <StatCard label="Critical" value={critical} color="text-red-400" />
        <StatCard label="High" value={high} color="text-orange-400" />
        <StatCard label="Medium" value={medium} color="text-yellow-400" />
        <StatCard label="Low" value={low} color="text-slate-400" />
      </div>

      {/* Reports & Breakdown */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* WCAG Breakdown */}
        <section aria-label="Violations by WCAG criterion">
          <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-3">
            By WCAG Criterion
          </h3>
          {Object.keys(byWcag).length === 0 ? (
            <p className="text-slate-500 text-sm">No violations recorded. Run a scenario to begin.</p>
          ) : (
            <ul className="space-y-2">
              {Object.entries(byWcag)
                .sort(([, a], [, b]) => b - a)
                .map(([wcag, count]) => (
                  <li key={wcag} className="flex justify-between items-center bg-slate-900 px-3 py-2 rounded">
                    <span className="text-sm">WCAG {wcag}</span>
                    <span className="text-sm font-mono bg-slate-800 px-2 py-0.5 rounded">{count}</span>
                  </li>
                ))}
            </ul>
          )}
        </section>

        {/* Rule Breakdown */}
        <section aria-label="Violations by rule">
          <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-3">
            By Rule
          </h3>
          {Object.keys(byRule).length === 0 ? (
            <p className="text-slate-500 text-sm">No violations recorded. Run a scenario to begin.</p>
          ) : (
            <ul className="space-y-2">
              {Object.entries(byRule)
                .sort(([, a], [, b]) => b - a)
                .map(([rule, count]) => (
                  <li key={rule} className="flex justify-between items-center bg-slate-900 px-3 py-2 rounded">
                    <span className="text-sm font-mono">{rule}</span>
                    <span className="text-sm font-mono bg-slate-800 px-2 py-0.5 rounded">{count}</span>
                  </li>
                ))}
            </ul>
          )}
        </section>
      </div>

      {/* Reports Timeline */}
      {reports.length > 0 && (
        <section aria-label="Validation reports timeline" className="mt-8">
          <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-3">
            Reports ({reports.length})
          </h3>
          <div className="space-y-2">
            {reports.map((report, i) => (
              <div key={i} className="bg-slate-900 px-4 py-3 rounded flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <span className={`text-lg font-bold ${report.score >= 90 ? "text-green-400" : report.score >= 70 ? "text-yellow-400" : "text-red-400"}`}>
                    {report.score}%
                  </span>
                  <span className="text-sm text-slate-400">{report.source}</span>
                </div>
                <div className="flex gap-3 text-sm">
                  <span className="text-slate-400">Checked: {report.totalChecked}</span>
                  <span className="text-green-400">Passed: {report.passes}</span>
                  <span className="text-red-400">Violations: {report.violations.length}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

const StatCard: React.FC<{ label: string; value: string | number; color: string }> = ({
  label,
  value,
  color,
}) => (
  <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 text-center">
    <div className={`text-2xl font-bold ${color}`} aria-label={`${label}: ${value}`}>
      {value}
    </div>
    <div className="text-xs text-slate-500 mt-1">{label}</div>
  </div>
);
