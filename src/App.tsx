import React, { useState, useCallback } from "react";
import { Dashboard } from "./dashboard/Dashboard";
import { ScenarioRunner } from "./dashboard/ScenarioRunner";
import { ViolationLog } from "./dashboard/ViolationLog";
import { SurfacePreview } from "./dashboard/SurfacePreview";
import type { A11yViolation, A11yReport, A2UIMessage } from "./types";

export default function App() {
  const [violations, setViolations] = useState<A11yViolation[]>([]);
  const [reports, setReports] = useState<A11yReport[]>([]);
  const [surfaces, setSurfaces] = useState<A2UIMessage[]>([]);
  const [activeTab, setActiveTab] = useState<"dashboard" | "runner" | "surfaces">("dashboard");

  const handleViolation = useCallback((violation: A11yViolation) => {
    setViolations((prev) => [...prev, violation]);
  }, []);

  const handleReport = useCallback((report: A11yReport) => {
    setReports((prev) => [...prev, report]);
    setViolations((prev) => [...prev, ...report.violations]);
  }, []);

  const handleSurface = useCallback((message: A2UIMessage) => {
    setSurfaces((prev) => [...prev, message]);
  }, []);

  const handleClear = useCallback(() => {
    setViolations([]);
    setReports([]);
    setSurfaces([]);
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Skip to main content link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:bg-blue-600 focus:text-white focus:px-4 focus:py-2 focus:rounded"
      >
        Skip to main content
      </a>

      <header className="border-b border-slate-800 px-6 py-4">
        <nav aria-label="Main navigation" className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold tracking-tight">
              <span className="text-blue-400">Aegis</span> A11y
            </h1>
            <span className="text-sm text-slate-500">Accessibility Shield for Agentic Interfaces</span>
          </div>
          <div role="tablist" aria-label="Dashboard sections" className="flex gap-1">
            {(["dashboard", "runner", "surfaces"] as const).map((tab) => (
              <button
                key={tab}
                role="tab"
                aria-selected={activeTab === tab}
                aria-controls={`panel-${tab}`}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded text-sm font-medium transition-colors min-h-[44px] ${
                  activeTab === tab
                    ? "bg-blue-600 text-white"
                    : "text-slate-400 hover:text-white hover:bg-slate-800"
                }`}
              >
                {tab === "dashboard" ? "Dashboard" : tab === "runner" ? "Scenario Runner" : "Surface Preview"}
              </button>
            ))}
          </div>
        </nav>
      </header>

      <main id="main-content" className="max-w-7xl mx-auto px-6 py-6">
        <div
          id="panel-dashboard"
          role="tabpanel"
          aria-labelledby="tab-dashboard"
          hidden={activeTab !== "dashboard"}
        >
          {activeTab === "dashboard" && (
            <Dashboard
              violations={violations}
              reports={reports}
              onClear={handleClear}
            />
          )}
        </div>

        <div
          id="panel-runner"
          role="tabpanel"
          aria-labelledby="tab-runner"
          hidden={activeTab !== "runner"}
        >
          {activeTab === "runner" && (
            <ScenarioRunner
              onViolation={handleViolation}
              onReport={handleReport}
              onSurface={handleSurface}
            />
          )}
        </div>

        <div
          id="panel-surfaces"
          role="tabpanel"
          aria-labelledby="tab-surfaces"
          hidden={activeTab !== "surfaces"}
        >
          {activeTab === "surfaces" && (
            <SurfacePreview surfaces={surfaces} />
          )}
        </div>

        {/* Persistent violation log */}
        <ViolationLog violations={violations} />
      </main>

      <footer className="border-t border-slate-800 px-6 py-4 mt-8">
        <div className="max-w-7xl mx-auto text-center text-sm text-slate-500">
          Aegis A11y — WCAG 2.2 AA Compliance for AG-UI and A2UI Protocols
        </div>
      </footer>
    </div>
  );
}
