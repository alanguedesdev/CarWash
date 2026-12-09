import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const main = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
const director = readFileSync(new URL("../src/systems/PresentationDirector.js", import.meta.url), "utf8");
const styles = readFileSync(new URL("../style.css", import.meta.url), "utf8");

test("modo apresentação é opt-in e não aparece no fluxo normal", () => {
  assert.match(main, /get\("presentation"\) === "1"/);
  assert.match(main, /presentationStartButton\.hidden = false/);
  assert.match(main, /id="presentation-start"[^>]*hidden/);
});

test("roteiro percorre instruções, conquistas, loja e compras disponíveis", () => {
  assert.match(main, /data-menu-action="instructions"/);
  assert.match(main, /data-menu-action="achievements"/);
  assert.match(main, /data-menu-action="shop"/);
  for (const upgrade of ["drying-cloth", "professional-brush", "pressure-washer", "second-bay", "support-team", "business-expansion"]) {
    assert.ok(main.includes('"' + upgrade + '"'), "melhoria ausente do roteiro: " + upgrade);
  }
});

test("roteiro mostra recusa, dois atendimentos, duas lavagens e recompensas", () => {
  assert.match(main, /presentDialogue\(\{ decline: true \}\)/);
  assert.equal((main.match(/await presentWash\(\)/g) || []).length, 2);
  assert.equal((main.match(/presentationDirector\.click\("#claim-reward"/g) || []).length, 2);
  assert.match(main, /presentationDirector\.click\("#next-wash"/);
});

test("lavagem demonstrativa respeita a sequência real de ferramentas", () => {
  assert.match(main, /\["water", "soap", "sponge", "water", "water"\]/);
  assert.match(main, /surfaceEffects\.applyToolAtPoint\(mark\.mesh, mark\.position, mark\.normal/);
  assert.match(main, /getProgress\(\)\.remaining === 0/);
  assert.match(main, /finishMission\(\)/);
});

test("cursor destacado acompanha os alvos e os cliques usam os elementos reais", () => {
  assert.match(director, /getBoundingClientRect\(\)/);
  assert.match(director, /element\.click\(\)/);
  assert.match(styles, /#presentation-cursor/);
  assert.match(styles, /presentation-cursor-pulse/);
});

test("retorno ao menu e próximo atendimento reutilizam o fluxo atual", () => {
  assert.match(main, /hud\.classList\.toggle\("scene-reception",nextScene==="reception"\)/);
  assert.match(main, /await returnToMainMenu\("Preparando o próximo atendimento\.\.\."\)/);
  assert.match(main, /await openCustomerDialogue\(\)/);
});

test("a lavagem normal concentra as amostras na região lateral demonstrativa", () => {
  assert.match(main, /attachModel\(carModel, \{ demoWashRegion: true \}\)/);
  assert.match(readFileSync(new URL("../src/systems/SurfaceEffects.js", import.meta.url), "utf8"), /this\.demoWashPreset = Boolean\(demoWashRegion\)/);
});

test("passadas manuais interpolam com espaçamento menor e pincéis contínuos", () => {
  const effects = readFileSync(new URL("../src/systems/SurfaceEffects.js", import.meta.url), "utf8");
  assert.match(effects, /RADIUS = 0\.78/);
  assert.match(effects, /WATER_RADIUS = 0\.52/);
  assert.match(effects, /baseRadius \* 0\.12/);
});
