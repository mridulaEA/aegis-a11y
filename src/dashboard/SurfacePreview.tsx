import React, { useState } from "react";
import type { A2UIMessage, AccessibilityStandard } from "../types";
import { A2UIRenderer } from "../renderer/A2UIRenderer";
import { A2UIValidator } from "../validator/a2ui-validator";
import rulesConfig from "../../config/accessibility-rules.json";

interface Props {
  surfaces: A2UIMessage[];
}

export const SurfacePreview: React.FC<Props> = ({ surfaces }) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [showAutoFixed, setShowAutoFixed] = useState(false);

  if (surfaces.length === 0) {
    return (
      <div>
        <h2 className="text-lg font-semibold mb-4">Surface Preview</h2>
        <p className="text-slate-500">
          No surfaces created yet. Run a scenario with A2UI messages from the Scenario Runner.
        </p>
      </div>
    );
  }

  const currentSurface = surfaces[selectedIndex];
  const validator = new A2UIValidator(rulesConfig as AccessibilityStandard, { autoFix: true });
  const result = validator.validateMessage(currentSurface);

  const displayMessage = showAutoFixed ? result.message : currentSurface;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold">Surface Preview</h2>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showAutoFixed}
              onChange={(e) => setShowAutoFixed(e.target.checked)}
              className="w-4 h-4 accent-blue-600"
            />
            Show auto-fixed version
          </label>
        </div>
      </div>

      {/* Surface Selector */}
      {surfaces.length > 1 && (
        <div className="flex gap-2 mb-4" role="group" aria-label="Select surface">
          {surfaces.map((surface, i) => (
            <button
              key={i}
              onClick={() => setSelectedIndex(i)}
              aria-pressed={selectedIndex === i}
              className={`px-3 py-1.5 text-sm rounded min-h-[44px] ${
                selectedIndex === i
                  ? "bg-blue-600 text-white"
                  : "bg-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              {surface.surfaceId}
            </button>
          ))}
        </div>
      )}

      {/* Validation Summary */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 mb-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">
            Validation: {currentSurface.surfaceId}
            {showAutoFixed && <span className="text-blue-400 ml-2">(auto-fixed)</span>}
          </h3>
          <span
            className={`text-sm font-bold ${
              result.report.score >= 90 ? "text-green-400" :
              result.report.score >= 70 ? "text-yellow-400" : "text-red-400"
            }`}
          >
            Score: {result.report.score}%
          </span>
        </div>
        {result.report.violations.length > 0 && (
          <ul className="mt-2 space-y-1">
            {result.report.violations.map((v, i) => (
              <li key={i} className="text-xs text-slate-400">
                <span className={
                  v.severity === "critical" ? "text-red-400" :
                  v.severity === "high" ? "text-orange-400" : "text-yellow-400"
                }>
                  [{v.severity.toUpperCase()}]
                </span>{" "}
                {v.message}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Rendered Surface */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-4">
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
          Rendered Output
        </h3>
        <A2UIRenderer
          message={displayMessage}
          onAction={(id, action, value) => {
            console.log(`[Surface Action] ${id}: ${action}`, value);
          }}
        />
      </div>

      {/* Raw JSON */}
      <details className="mt-4">
        <summary className="text-sm text-slate-500 cursor-pointer hover:text-slate-300 min-h-[44px] flex items-center">
          View raw A2UI message JSON
        </summary>
        <pre className="mt-2 bg-slate-950 border border-slate-800 rounded p-4 text-xs overflow-x-auto">
          {JSON.stringify(displayMessage, null, 2)}
        </pre>
      </details>
    </div>
  );
};
