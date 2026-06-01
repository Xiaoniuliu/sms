import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { spawn } from "node:child_process";

const ROOT_DIR = "D:/sms";
const SCRIPT_DIR = path.join(ROOT_DIR, "frontend", "scripts");
const OUTPUT_DIR = path.join(ROOT_DIR, "target", "playwright-full-audit");
const RUN_ID = new Date().toISOString().replace(/[-:TZ.]/g, "").slice(0, 14);
const ROUNDS = 3;

const SCRIPT_PLAN = [
  { name: "phase1-core-report-flow", file: "phase1-core-report-flow.mjs", category: "phase1" },
  { name: "phase1-home-and-todos", file: "phase1-home-and-todos.mjs", category: "phase1" },
  { name: "phase1-foundation-smoke", file: "phase1-foundation-smoke.mjs", category: "phase1" },
  { name: "gate-navigation-home", file: "gate-navigation-home.mjs", category: "gate" },
  { name: "gate-company-structure", file: "gate-company-structure.mjs", category: "gate" },
  { name: "gate-user-role-auth", file: "gate-user-role-auth.mjs", category: "gate" },
  { name: "gate-workbench", file: "gate-workbench.mjs", category: "gate" },
  { name: "gate-dingtalk-sync", file: "gate-dingtalk-sync.mjs", category: "gate" },
  { name: "risk-hazard-library", file: "risk-hazard-library.mjs", category: "risk" },
  { name: "risk-register", file: "risk-register.mjs", category: "risk" },
  { name: "risk-action-review", file: "risk-action-review.mjs", category: "risk" },
  { name: "audit-plan-template", file: "audit-plan-template.mjs", category: "audit" },
  { name: "audit-execution-finding", file: "audit-execution-finding.mjs", category: "audit" },
  { name: "audit-recheck", file: "audit-recheck.mjs", category: "audit" },
  { name: "event-register-team", file: "event-register-team.mjs", category: "event" },
  { name: "event-investigation-report", file: "event-investigation-report.mjs", category: "event" },
  { name: "feedback-publish", file: "feedback-publish.mjs", category: "event" },
];

function tailText(text, maxLines = 12) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter(Boolean);
  return lines.slice(-maxLines).join("\n");
}

function runNodeScript(scriptPath) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [scriptPath], {
      cwd: ROOT_DIR,
      env: process.env,
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk) => {
      const text = chunk.toString();
      stdout += text;
      process.stdout.write(text);
    });

    child.stderr.on("data", (chunk) => {
      const text = chunk.toString();
      stderr += text;
      process.stderr.write(text);
    });

    child.on("error", reject);
    child.on("close", (code) => {
      resolve({ code, stdout, stderr });
    });
  });
}

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

async function writeJson(filePath, value) {
  await fs.writeFile(filePath, JSON.stringify(value, null, 2), "utf8");
}

async function main() {
  await ensureDir(OUTPUT_DIR);

  const summary = {
    runId: RUN_ID,
    checkedAt: new Date().toISOString(),
    rounds: [],
    overallStatus: "running",
    warnings: [],
    plan: SCRIPT_PLAN.map(({ name, file, category }) => ({ name, file, category })),
  };

  for (let round = 1; round <= ROUNDS; round += 1) {
    const roundResult = {
      round,
      startedAt: new Date().toISOString(),
      status: "running",
      scripts: [],
    };

    for (const script of SCRIPT_PLAN) {
      const scriptPath = path.join(SCRIPT_DIR, script.file);
      const startedAt = Date.now();
      const result = await runNodeScript(scriptPath);
      const durationMs = Date.now() - startedAt;
      const item = {
        name: script.name,
        file: script.file,
        category: script.category,
        status: result.code === 0 ? "passed" : "failed",
        exitCode: result.code,
        durationMs,
        stdoutTail: tailText(result.stdout),
        stderrTail: tailText(result.stderr),
      };
      roundResult.scripts.push(item);

      if (result.code !== 0) {
        roundResult.status = "failed";
        roundResult.finishedAt = new Date().toISOString();
        summary.rounds.push(roundResult);
        summary.overallStatus = "failed";
        summary.failedRound = round;
        summary.failedScript = script.name;
        summary.failure = {
          round,
          script: script.name,
          file: script.file,
          stdoutTail: item.stdoutTail,
          stderrTail: item.stderrTail,
        };
        await writeJson(path.join(OUTPUT_DIR, `summary-${RUN_ID}.json`), summary);
        await writeJson(path.join(OUTPUT_DIR, "summary.json"), summary);
        throw new Error(`Round ${round} failed at ${script.name}`);
      }
    }

    roundResult.status = "passed";
    roundResult.finishedAt = new Date().toISOString();
    summary.rounds.push(roundResult);
    await writeJson(path.join(OUTPUT_DIR, `summary-${RUN_ID}.json`), summary);
    await writeJson(path.join(OUTPUT_DIR, "summary.json"), summary);
  }

  summary.overallStatus = "passed";
  summary.finishedAt = new Date().toISOString();
  summary.passedRounds = ROUNDS;
  await writeJson(path.join(OUTPUT_DIR, `summary-${RUN_ID}.json`), summary);
  await writeJson(path.join(OUTPUT_DIR, "summary.json"), summary);
  console.log(`playwright full audit passed: ${RUN_ID}`);
}

main().catch(async (error) => {
  console.error(error);
  process.exit(1);
});

