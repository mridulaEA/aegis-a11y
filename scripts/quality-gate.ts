/**
 * Accessibility Quality Gate
 *
 * Runs accessibility validation against a set of A2UI fixtures
 * and enforces pass/fail thresholds for CI/CD pipelines.
 *
 * Exit code 0: All gates passed
 * Exit code 1: Quality gate failed
 */

import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync } from "fs";
import { join } from "path";
import { RulesEngine } from "../src/rules/engine";
import type { A2UIComponent, A11yReport, AccessibilityStandard } from "../src/types";

interface QualityGateConfig {
  minScore: number;
  maxCritical: number;
  maxHigh: number;
  maxTotal: number;
}

const DEFAULT_GATE: QualityGateConfig = {
  minScore: 90,
  maxCritical: 0,
  maxHigh: 2,
  maxTotal: 10,
};

function loadFixtures(dir: string): Array<{ name: string; components: A2UIComponent[] }> {
  if (!existsSync(dir)) {
    console.log(`No fixtures directory found at ${dir}. Creating with sample fixtures.`);
    mkdirSync(dir, { recursive: true });
    createSampleFixtures(dir);
  }

  const files = readdirSync(dir).filter((f) => f.endsWith(".json"));
  return files.map((file) => {
    const content = readFileSync(join(dir, file), "utf-8");
    const parsed = JSON.parse(content);
    return {
      name: file.replace(".json", ""),
      components: parsed.components || parsed,
    };
  });
}

function createSampleFixtures(dir: string): void {
  const goodFixture = {
    name: "accessible-form",
    components: [
      { id: "heading", component: "Heading", level: 1, text: "Contact Us" },
      { id: "name-field", component: "TextField", label: "Full Name", "aria-label": "Full Name", required: true },
      { id: "email-field", component: "TextField", label: "Email Address", "aria-label": "Email Address", required: true },
      { id: "message-field", component: "TextArea", label: "Message", "aria-label": "Message" },
      { id: "submit-btn", component: "Button", text: "Send Message", "aria-label": "Send Message", label: "Send Message" },
    ],
  };

  const badFixture = {
    name: "inaccessible-form",
    components: [
      { id: "heading", component: "Heading", level: 3, text: "Form" },
      { id: "name-field", component: "TextField", placeholder: "Name" },
      { id: "icon-btn", component: "Button" },
      { id: "logo", component: "Image", src: "/logo.png" },
      { id: "generic-link", component: "Link", text: "click here" },
    ],
  };

  writeFileSync(join(dir, "accessible-form.json"), JSON.stringify(goodFixture, null, 2));
  writeFileSync(join(dir, "inaccessible-form.json"), JSON.stringify(badFixture, null, 2));
}

function runQualityGate(): void {
  console.log("╔══════════════════════════════════════════════════╗");
  console.log("║       Aegis A11y — Accessibility Quality Gate   ║");
  console.log("╚══════════════════════════════════════════════════╝\n");

  // Load rules
  const rulesPath = join(__dirname, "..", "config", "accessibility-rules.json");
  const rulesConfig = JSON.parse(readFileSync(rulesPath, "utf-8")) as AccessibilityStandard;
  const engine = new RulesEngine(rulesConfig);

  console.log(`Standard: ${rulesConfig.standard} (based on ${rulesConfig.basedOn})`);
  console.log(`Rules loaded: ${engine.ruleCount}\n`);

  // Load gate config
  const gateConfigPath = join(__dirname, "..", "config", "quality-gate.json");
  let gateConfig = DEFAULT_GATE;
  if (existsSync(gateConfigPath)) {
    gateConfig = { ...DEFAULT_GATE, ...JSON.parse(readFileSync(gateConfigPath, "utf-8")) };
  }

  console.log("Gate Thresholds:");
  console.log(`  Min score:     ${gateConfig.minScore}%`);
  console.log(`  Max critical:  ${gateConfig.maxCritical}`);
  console.log(`  Max high:      ${gateConfig.maxHigh}`);
  console.log(`  Max total:     ${gateConfig.maxTotal}\n`);

  // Load fixtures
  const fixturesDir = join(__dirname, "..", "tests", "fixtures");
  const fixtures = loadFixtures(fixturesDir);
  console.log(`Fixtures found: ${fixtures.length}\n`);

  // Run validation
  const reports: Array<{ name: string; report: A11yReport }> = [];

  for (const fixture of fixtures) {
    const report = engine.validate(fixture.components, fixture.name);
    reports.push({ name: fixture.name, report });

    const status = report.score >= gateConfig.minScore ? "PASS" : "FAIL";
    const icon = status === "PASS" ? "✓" : "✗";
    console.log(`  ${icon} ${fixture.name}: score=${report.score}%, violations=${report.violations.length}`);

    for (const v of report.violations) {
      console.log(`    - [${v.severity.toUpperCase()}] ${v.message} (${v.ruleId}, WCAG ${v.wcag})`);
    }
  }

  // Aggregate results
  const totalViolations = reports.reduce((sum, r) => sum + r.report.violations.length, 0);
  const allViolations = reports.flatMap((r) => r.report.violations);
  const criticalCount = allViolations.filter((v) => v.severity === "critical").length;
  const highCount = allViolations.filter((v) => v.severity === "high").length;
  const avgScore = reports.length > 0
    ? Math.round(reports.reduce((sum, r) => sum + r.report.score, 0) / reports.length)
    : 100;

  console.log("\n─────────────────────────────────────────────────");
  console.log(`  Average Score:   ${avgScore}%`);
  console.log(`  Total Violations: ${totalViolations}`);
  console.log(`  Critical:        ${criticalCount}`);
  console.log(`  High:            ${highCount}`);
  console.log("─────────────────────────────────────────────────\n");

  // Write report
  const outputDir = join(__dirname, "..", "a11y-reports");
  if (!existsSync(outputDir)) mkdirSync(outputDir, { recursive: true });

  const fullReport = {
    timestamp: new Date().toISOString(),
    standard: rulesConfig.standard,
    gate: gateConfig,
    results: reports,
    summary: {
      avgScore,
      totalViolations,
      criticalCount,
      highCount,
      fixturesChecked: fixtures.length,
    },
  };
  writeFileSync(
    join(outputDir, `quality-gate-${Date.now()}.json`),
    JSON.stringify(fullReport, null, 2)
  );
  console.log(`Report saved to ${outputDir}/\n`);

  // Gate decision
  const gateFailed =
    avgScore < gateConfig.minScore ||
    criticalCount > gateConfig.maxCritical ||
    highCount > gateConfig.maxHigh ||
    totalViolations > gateConfig.maxTotal;

  if (gateFailed) {
    console.log("QUALITY GATE: FAILED");
    if (avgScore < gateConfig.minScore)
      console.log(`  Score ${avgScore}% < minimum ${gateConfig.minScore}%`);
    if (criticalCount > gateConfig.maxCritical)
      console.log(`  Critical violations ${criticalCount} > max ${gateConfig.maxCritical}`);
    if (highCount > gateConfig.maxHigh)
      console.log(`  High violations ${highCount} > max ${gateConfig.maxHigh}`);
    if (totalViolations > gateConfig.maxTotal)
      console.log(`  Total violations ${totalViolations} > max ${gateConfig.maxTotal}`);
    process.exit(1);
  } else {
    console.log("QUALITY GATE: PASSED");
    process.exit(0);
  }
}

runQualityGate();
