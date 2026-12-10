import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const main = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
const audio = readFileSync(new URL("../src/systems/GameAudio.js", import.meta.url), "utf8");

test("áudio é inicializado após interação do usuário nos fluxos normal e de apresentação", () => {
  assert.match(main, /gameAudio\.start\(\)/);
  assert.match(main, /openCustomerDialogue\(\).*gameAudio\.start\(\)/);
  assert.match(main, /async function runPresentationDemo\(\)[\s\S]*?gameAudio\.start\(\)/);
});

test("cada ferramenta de lavagem possui efeito contextual com controle de repetição", () => {
  for (const tool of ["water", "pressure", "soap", "sponge", "brush", "cloth"]) {
    assert.ok(audio.includes('tool === "' + tool + '"'), "efeito ausente: " + tool);
  }
  assert.match(audio, /lastEffectAt/);
  assert.match(main, /gameAudio\.playTool\(selectedTool\)/);
  assert.match(main, /gameAudio\.playTool\(tool\)/);
});

test("trilha animada em loop e feedback de compra estão presentes", () => {
  assert.ok(audio.includes("this.musicBus.gain.value = 0.105"));
  assert.ok(audio.includes("scheduleMusicLoop"));
  assert.ok(audio.includes('addEventListener("statechange"'));
  assert.ok(audio.includes('kind === "purchase"'));
  assert.ok(main.includes('gameAudio.playUi("purchase")'));
  assert.ok(main.includes('gameAudio.playUi("complete")'));
  assert.ok(main.includes('gameAudio.playUi("reward")'));
});

test("balde mantém um fluxo contínuo enquanto está em uso e encerra com fade", () => {
  assert.match(audio, /startWaterFlow\(\)/);
  assert.match(audio, /stopWaterFlow\(\)/);
  assert.match(audio, /flow\.loop = true/);
  assert.match(audio, /droplets\.loop = true/);
  assert.match(audio, /linearRampToValueAtTime\(0\.035, startedAt \+ 0\.14\)/);
  assert.match(audio, /linearRampToValueAtTime\(0\.0001, stopAt\)/);
  assert.match(audio, /if \(tool === "water"\) \{\s*this\.startWaterFlow\(\);\s*return;/);
  assert.match(main, /selectedTool === "water"\) gameAudio\.startWaterFlow\(\)/);
  assert.match(main, /function stopDragging\(\)[\s\S]*?gameAudio\.stopWaterFlow\(\)/);
  assert.match(main, /if \(selectedTool === "water"\) gameAudio\.startWaterFlow\(\);\s*else gameAudio\.playTool\(selectedTool\);/);
});

test("efeitos sonoros das ferramentas de lavagem ficam desativados", () => {
  assert.match(audio, /this\.washEffectsEnabled = false/);
  assert.match(audio, /startWaterFlow\(\)[\s\S]*?if \(!this\.washEffectsEnabled/);
  assert.match(audio, /playTool\(tool\)[\s\S]*?if \(!this\.washEffectsEnabled/);
  assert.match(audio, /kind === "purchase"/);
  assert.match(audio, /scheduleMusicLoop/);
});
