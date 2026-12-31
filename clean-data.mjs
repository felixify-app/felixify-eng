// clean-data.mjs (ESM)
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const strictDedupe = process.argv.includes("--strict-dedupe");
const files = ["data-a1.js", "data-b.js", "data-c.js"];

function loadDataset(filePath) {
  const code = fs.readFileSync(filePath, "utf8");
  const sandbox = { window: {}, globalThis: {} };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(code, sandbox, { filename: filePath });

  const dataset =
    sandbox.FELIXIFY_DATA ||
    sandbox.DATA ||
    Object.values(sandbox).find((v) => v && typeof v === "object" && Array.isArray(v.units));

  if (!dataset || !Array.isArray(dataset.units)) {
    throw new Error(`Không tìm thấy cấu trúc { units: [] } hợp lệ trong ${filePath}`);
  }
  return dataset;
}

function normalizeWord(item) {
  const clean = {};
  for (const [k, v] of Object.entries(item || {})) {
    clean[k] = typeof v === "string" ? v.trim() : v;
  }
  return clean;
}

for (const file of files) {
  const fullPath = path.resolve(file);
  if (!fs.existsSync(fullPath)) continue;

  const raw = loadDataset(fullPath);
  const seenGlobal = new Map();
  const report = { file, intraUnitDupes: 0, crossUnitDupes: 0, units: [] };

  const units = raw.units.map((unit, uIdx) => {
    const seenLocal = new Set();
    const words = [];

    for (const rawWord of unit.words || []) {
      const item = normalizeWord(rawWord);
      const key = (item.word || "").toLowerCase();
      if (!key) continue;

      if (seenLocal.has(key)) {
        report.intraUnitDupes += 1;
        continue;
      }
      seenLocal.add(key);

      if (seenGlobal.has(key)) {
        report.crossUnitDupes += 1;
        if (strictDedupe) continue;
        item._duplicateFromUnit = seenGlobal.get(key);
      } else {
        seenGlobal.set(key, unit.id ?? uIdx + 1);
      }

      words.push(item);
    }

    report.units.push({ unit: unit.title || unit.id || uIdx + 1, count: words.length });
    return { ...unit, words };
  });

  const outPath = fullPath.replace(/\.js$/, ".clean.json");
  fs.writeFileSync(outPath, JSON.stringify({ ...raw, units }, null, 2), "utf8");
  console.log("CLEANED:", JSON.stringify(report));
}
