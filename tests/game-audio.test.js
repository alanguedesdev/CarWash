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

test("balde produz splash e fluxo de água suave, sem ataque percussivo", () => {
  assert.match(audio, /playWaterSplash\(\)/);
  assert.match(audio, /playWaterSplash\(\)\s*\{[\s\S]*?flowFilter\.type = "lowpass"/);
  assert.match(audio, /flowLfo\.frequency\.setValueAtTime\(3\.1/);
  assert.match(audio, /linearRampToValueAtTime\(0\.034, startAt \+ 0\.085\)/);
  assert.match(audio, /splashFilter\.type = "bandpass"/);
  assert.doesNotMatch(audio, /if \(tool === "water"\) \{[\s\S]*?playNoise\(\{ duration: 0\.42/);
});
