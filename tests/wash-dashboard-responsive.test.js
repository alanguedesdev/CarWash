import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../style.css", import.meta.url), "utf8");

test("painel de serviços da lavagem mantém largura limitada em telas largas", () => {
  const rule = css.match(/\.game-hud\.scene-wash \.business-dashboard\s*\{(?=[^}]*width:\s*min\(440px,)([^}]+)\}/)?.[1];
  assert.ok(rule, "regra desktop limitada do painel na cena de lavagem deve existir");
  assert.match(rule, /width:\s*min\(440px,/);
  assert.match(rule, /max-width:\s*min\(440px,/);
  assert.match(rule, /box-sizing:\s*border-box/);
  assert.match(rule, /right:\s*var\(--wash-safe-right\)/);
  assert.match(rule, /left:\s*auto/);
});

test("painel de serviços continua ocupando a faixa superior em celular retrato", () => {
  const mobileRule = css.match(/@media\s*\(max-width:\s*560px\)\s*\{\s*\.game-hud\.scene-wash \.business-dashboard\s*\{([^}]+)\}/);
  assert.ok(mobileRule, "regra mobile da cena de lavagem deve existir");
  assert.match(mobileRule[1], /width:\s*auto/);
  assert.match(mobileRule[1], /left:\s*7px/);
  assert.match(mobileRule[1], /right:\s*7px/);
});
