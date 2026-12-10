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
  assert.match(main, /\{ tool: "water", radius: 0\.72 \}/);
  assert.match(main, /\{ tool: "soap", radius: 0\.9 \}/);
  assert.match(main, /\{ tool: "sponge", radius: 0\.9 \}/);
  assert.match(main, /surfaceEffects\.applyToolAtPoint\(mesh, point, normal, tool, brushRadius\)/);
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

test("a apresentação seleciona uma única peça real do GLB e acompanha a ferramenta", () => {
  assert.match(main, /const marksByMesh = new Map\(\)/);
  assert.match(main, /surfaceEffects\.dirtMarks = marks/);
  assert.match(main, /surfaceEffects\.totalDirt = marks\.length/);
  assert.match(main, /toolIcons = \{ water: "bucket", soap: "soap", sponge: "sponge", cloth: "cloth" \}/);
  assert.doesNotMatch(main, /attachModel\(carModel, \{ demoWashRegion: true \}\)/);
});

test("passadas manuais interpolam com espaçamento menor e pincéis contínuos", () => {
  const effects = readFileSync(new URL("../src/systems/SurfaceEffects.js", import.meta.url), "utf8");
  assert.match(effects, /RADIUS = 0\.78/);
  assert.match(effects, /WATER_RADIUS = 0\.52/);
  assert.match(effects, /baseRadius \* 0\.12/);
});


test("loja mantém acesso a todas as melhorias quando o conteúdo excede a altura disponível", () => {
  assert.match(styles, /\.shop-panel\s*\{[^}]*overflow-y:\s*auto/s);
  assert.match(styles, /\.shop-panel\s*\{[^}]*max-height:\s*calc\(100dvh - 12px\)/s);
  assert.match(styles, /overscroll-behavior:\s*contain/);
});


test("cursor de ferramenta fica restrito à lavagem e cursor da apresentação volta ao neutro", () => {
  assert.match(main, /nextScene!=="wash"\)\{toolCursor\.style\.display="none"/);
  assert.match(main, /selectedTool && activeScene === "wash"/);
  assert.ok(main.includes('presentationCursor.innerHTML = "<span></span>"'));
  assert.ok(director.includes('this.cursor.innerHTML = "<span></span>"'));
});

test("modo apresentação usa ritmo mais lento e pausas maiores entre os pontos da lavagem", () => {
  assert.ok(main.includes('get("presentationSpeed")) || 1.8'));
  assert.match(main, /presentationDirector\.point\(x, y, 22\)/);
  assert.match(director, /await this\.wait\(520\)/);
  assert.match(styles, /#presentation-cursor\.is-moving/);
});


test("conclusão da missão apresenta coleta explícita e painel compacto de dinheiro e XP", () => {
  assert.match(main, /Missão completa!/);
  assert.match(main, /Coletar recompensa/);
  assert.match(main, /id="completion-money"/);
  assert.match(main, /id="completion-xp">\+80 XP/);
  assert.match(main, /completionReceived\.hidden = false/);
  assert.match(main, /claimRewardButton\.hidden = true/);
  assert.match(styles, /width: min\(290px, calc\(100vw - 28px\)\)/);
  assert.doesNotMatch(main.slice(main.indexOf('<div id="mission-complete"'), main.indexOf('<div id="tool-cursor"')), /completion-icon|sparkle\.svg/);
});

test("coleta credita recompensa uma única vez e mostra os dois caminhos seguintes", () => {
  const handler = main.slice(main.indexOf('claimRewardButton.addEventListener'), main.indexOf('async function returnToMainMenu'));
  assert.match(handler, /if \(rewardClaimed \|\| !missionCompleted\) return/);
  assert.match(handler, /career\.completeJob\(80, 5\)/);
  assert.match(handler, /rewardClaimed = true/);
  assert.match(main, /id="return-to-menu"/);
  assert.match(main, /id="next-wash"/);
});


test("cartão de conclusão é compacto e não exibe ícone decorativo", () => {
  const modal = main.slice(main.indexOf('<div id="mission-complete"'), main.indexOf('<div id="tool-cursor"'));
  assert.doesNotMatch(modal, /completion-icon|sparkle\.svg/);
  assert.match(styles, /width: min\(290px, calc\(100vw - 28px\)\)/);
  assert.match(styles, /padding: 16px 16px 14px/);
  assert.doesNotMatch(styles, /\.completion-icon/);
});


test("após coletar recompensa, exibe os botões de tela inicial e próxima lavagem", () => {
  const handler = main.slice(main.indexOf('claimRewardButton.addEventListener'), main.indexOf('async function returnToMainMenu'));
  assert.match(handler, /completionReceived\.hidden = false/);
  assert.match(handler, /completionActions\.hidden = false/);
  assert.match(main, /nextWashButton\.addEventListener\("click"/);
  assert.match(main, /await openCustomerDialogue\(\)/);
});

test("roteiro demonstrativo segue para a próxima lavagem após a primeira recompensa", () => {
  const firstClaim = main.indexOf('await presentationDirector.click("#claim-reward"');
  const nextWash = main.indexOf('await presentationDirector.click("#next-wash"', firstClaim);
  const secondWash = main.indexOf('await presentWash()', nextWash);
  assert.ok(firstClaim >= 0 && nextWash > firstClaim && secondWash > nextWash);
});

test("apresentação gira o veículo 360 graus lentamente antes de centralizá-lo", () => {
  assert.match(main, /async function rotateCarForPresentation\(duration = 8000\)/);
  assert.match(main, /startRotation \+ Math\.PI \* 2 \* progress/);
  assert.match(main, /await rotateCarForPresentation\(\)/);
  assert.match(main, /presentationDirector\.click\("#reset-car", 550\)/);
  assert.doesNotMatch(main, /carPivot\.rotation\.y = -0\.22/);
});




test("lavagem demonstrativa percorre a região em faixas contínuas e usa passadas ampliadas", () => {
  assert.match(main, /function buildPresentationWashPath\(marks\)/);
  assert.match(main, /item\.y - row\.anchorY > 38/);
  assert.match(main, /row\.items\.reverse\(\)/);
  assert.match(main, /async function runPresentationWashPass\(path, tool, brushRadius\)/);
  assert.match(main, /previous\.position\.clone\(\)\.lerp\(current\.position, t\)/);
  assert.match(main, /\{ tool: "water", radius: 0\.72 \}/);
  assert.match(main, /\{ tool: "soap", radius: 0\.9 \}/);
  assert.match(main, /await runPresentationWashPass\(path, pass\.tool, pass\.radius\)/);
});

test("lavagem automática mantém o fluxo de água durante cada passada e encerra mesmo se cancelada", () => {
  const pass = main.slice(main.indexOf("async function runPresentationWashPass"), main.indexOf("async function presentWash"));
  assert.match(pass, /if \(tool === "water"\) gameAudio\.startWaterFlow\(\)/);
  assert.match(pass, /finally[\s\S]*?gameAudio\.stopWaterFlow\(\)/);
  assert.match(pass, /if \(tool !== "water"\) gameAudio\.playTool\(tool\)/);
});
