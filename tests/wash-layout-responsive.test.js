import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../style.css", import.meta.url), "utf8");

test("HUD da lavagem separa painel de negócio e progresso em paisagem de baixa altura", () => {
  const breakpoint = css.match(/@media \(min-width: 561px\) and \(max-height: 480px\) and \(orientation: landscape\) \{([\s\S]*?)\n\}/);
  assert.ok(breakpoint, "deve existir breakpoint para viewport paisagem baixa");
  const rules = breakpoint[1];

  assert.match(rules, /\.game-hud\.scene-wash \.wash-status\s*\{[^}]*left:\s*8px;[^}]*width:\s*clamp\(/);
  assert.match(rules, /\.game-hud\.scene-wash \.business-dashboard\s*\{[^}]*right:\s*8px;[^}]*width:\s*clamp\(/);
  assert.match(rules, /max-width:\s*calc\(50% - 14px\)/);
  assert.match(rules, /\.game-hud\.scene-wash \.business-level\s*\{[^}]*min-width:\s*0/);
  assert.match(rules, /\.game-hud\.scene-wash \.shop-open-button\s*\{[^}]*white-space:\s*normal/);
});
