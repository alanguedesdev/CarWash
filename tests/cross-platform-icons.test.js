import test from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { join } from "node:path";

const root = new URL("../", import.meta.url);
const main = await readFile(new URL("../src/main.js", import.meta.url), "utf8");
const career = await readFile(new URL("../src/systems/CareerSystem.js", import.meta.url), "utf8");
const css = await readFile(new URL("../style.css", import.meta.url), "utf8");

test("interface icon references resolve to bundled SVG assets", async () => {
  const references = new Set([...main, ...career].join("").matchAll(/\.\/images\/icons\/([a-z-]+)\.svg/g));
  const names = [...references].map((match) => match[1]);
  assert.ok(names.length >= 10, "expected local SVG references throughout the interface");
  for (const name of names) {
    const path = new URL(`../public/images/icons/${name}.svg`, import.meta.url);
    await assert.doesNotReject(access(path), `missing SVG asset: ${name}.svg`);
    const svg = await readFile(path, "utf8");
    assert.match(svg, /<svg\b/);
    assert.match(svg, /stroke="currentColor"/);
  }
});

test("wash tools, career dashboard, shop and achievements use image-based icons", () => {
  for (const tool of ["bucket", "soap", "sponge", "cloth", "brush", "shower"]) {
    assert.match(main, new RegExp(`images/icons/${tool}\\.svg`));
  }
  assert.match(career, /shop-item-icon[^\`]*images\/icons\/\$\{item\.icon\}\.svg/s);
  assert.match(main, /achievement-card-icon[^\`]*images\/icons\/\$\{item\.icon\}\.svg/s);
  assert.match(css, /\.tool-icon img/);
  assert.match(css, /\.business-stat-icon img/);
});

test("tool and dashboard icon containers no longer contain emoji glyphs", () => {
  assert.doesNotMatch(main, /class="tool-icon">[^<]*[\u{1F300}-\u{1FAFF}]/u);
  assert.doesNotMatch(career, /class="business-stat-icon"[^>]*>[^<]*[\u{1F300}-\u{1FAFF}]/u);
  assert.doesNotMatch(career, /icon: "[\u{1F300}-\u{1FAFF}]/u);
});
