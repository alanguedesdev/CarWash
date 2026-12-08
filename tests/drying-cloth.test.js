import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const career = readFileSync(new URL("../src/systems/CareerSystem.js", import.meta.url), "utf8");
const material = readFileSync(new URL("../src/systems/ProceduralWashMaterial.js", import.meta.url), "utf8");
const surface = readFileSync(new URL("../src/systems/SurfaceEffects.js", import.meta.url), "utf8");
const main = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
const preset = readFileSync(new URL("../src/config/DemoPresentationPreset.js", import.meta.url), "utf8");

test("flanela é a primeira melhoria, barata e sem requisito de XP", () => {
  const firstUpgrade = career.match(/const UPGRADES = \[\s*\{([^}]+)\}/)?.[1] ?? "";
  assert.match(firstUpgrade, /id: "drying-cloth"/);
  assert.match(firstUpgrade, /price: 50/);
  assert.match(firstUpgrade, /requiredXp: 0/);
  assert.match(career, /dryingClothUnlocked: purchased\.includes\("drying-cloth"\)/);
});

test("flanela é a quarta ferramenta e escova permanece em quinto", () => {
  const clothIndex = main.indexOf('data-tool="cloth"');
  const brushIndex = main.indexOf('data-tool="brush"');
  assert.ok(clothIndex > 0 && brushIndex > clothIndex);
  assert.match(main, /selectedTool === "cloth"/);
  assert.match(main, /applyTool\(hit, "cloth"\)/);
});

test("flanela remove somente água e preserva os outros canais da máscara", () => {
  const clothBranch = material.match(/tool === "cloth"[\s\S]*?\} else if \(tool === "soap"\)/)?.[0] ?? "";
  assert.ok(clothBranch.length > 0);
  assert.match(clothBranch, /data\[offset \+ 1\] = 0/);
  assert.doesNotMatch(clothBranch, /data\[offset\] = 0|data\[offset \+ 2\] = 0|data\[offset \+ 3\] = 0/);
  assert.match(surface, /tool === "cloth"/);
});

test("secagem não é condição para concluir a missão", () => {
  const finishCheck = main.match(/if \(progress\.remaining === 0 && surfaceEffects\.getFoamCount\(\) === 0\)/)?.[0];
  assert.equal(finishCheck, "if (progress.remaining === 0 && surfaceEffects.getFoamCount() === 0)");
  assert.doesNotMatch(main, /getWetCount|dryingProgress|clothProgress/);
});

test("preset de demonstração permite comprar a flanela novamente após recarregar", () => {
  assert.match(preset, /purchasedUpgrades: \[\]/);
  assert.match(preset, /localStorage\.setItem\(CAREER_STORAGE_KEY, JSON\.stringify\(DEMO_CAREER\)\)/);
});
