import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import SurfaceEffects from "./systems/SurfaceEffects.js";
import CareerSystem from "./systems/CareerSystem.js";
import SceneManager from "./systems/SceneManager.js";
import PresentationDirector from "./systems/PresentationDirector.js";
import GameAudio from "./systems/GameAudio.js";
import { CUSTOMERS } from "./data/customers.js";
import { getCustomerAvatar, setCustomerAvatarImages } from "./data/customerPresentation.js";
import { prepareDemoCareer } from "./config/DemoPresentationPreset.js";
import "./../style.css";

const gameAudio = new GameAudio();
const root = document.querySelector("#game");
const presentationRequested = new URLSearchParams(window.location.search).get("presentation") === "1";

if (!root) {
  throw new Error('Elemento "#game" não encontrado no index.html.');
}

root.innerHTML = "";

const scene = new THREE.Scene();
scene.background = new THREE.Color("#b6dce6");

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
camera.position.set(0, 1.8, 8);
camera.lookAt(0, 1, 0);

const renderer = new THREE.WebGLRenderer({
  antialias: false,
  powerPreference: "low-power",
  alpha: false,
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.domElement.style.touchAction = "none";
root.appendChild(renderer.domElement);

// Iluminação
scene.add(new THREE.HemisphereLight("#fff9dc", "#76604a", 2.5));

const sun = new THREE.DirectionalLight("#fff2bf", 3.0);
sun.position.set(-4, 8, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(512, 512);
sun.shadow.camera.left = -7;
sun.shadow.camera.right = 7;
sun.shadow.camera.top = 7;
sun.shadow.camera.bottom = -7;
scene.add(sun);

const fillLight = new THREE.DirectionalLight("#8ee7ec", 1.35);
fillLight.position.set(5, 4, -4);
scene.add(fillLight);

function mat(color, roughness = 0.85, metalness = 0) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
  });
}

const M = {
  yellow: mat("#ffd02f"),
  floor: mat("#c9d9c2"),
  coral: mat("#f15e45"),
  dark: mat("#174e5b"),
  steel: mat("#3996a3", 0.7, 0.2),
  wood: mat("#a65c3d"),
  white: mat("#fff2c9"),
};

const washEnvironment = new THREE.Group();
washEnvironment.name = "WashEnvironment";
scene.add(washEnvironment);

function addBox(name, size, pos, material, shadows = true) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(...size),
    material
  );

  mesh.name = name;
  mesh.position.set(...pos);
  mesh.castShadow = shadows;
  mesh.receiveShadow = true;
  washEnvironment.add(mesh);

  return mesh;
}

// Garagem
addBox("Piso", [16, 0.2, 16], [0, -0.13, 0], M.floor);
addBox("PisoBoxColorido", [13.8, 0.035, 11.8], [0, -0.015, 0], mat("#a8d9d2"), false);
addBox("Parede do fundo", [14, 5.3, 0.25], [0, 2.5, -4.3], M.yellow);
addBox("Parede esquerda", [0.25, 5.3, 12], [-7, 2.5, -0.1], M.yellow);
addBox("Parede direita", [0.25, 5.3, 12], [7, 2.5, -0.1], M.yellow);
addBox("Rodapé", [13.8, 0.23, 0.12], [0, 0.12, -4.12], M.dark);
addBox("Faixa coral", [13.8, 0.16, 0.12], [0, 1.6, -4.12], M.coral);
addBox("Faixa amarela superior", [13.8, 0.28, 0.12], [0, 4.55, -4.12], M.yellow);
addBox("Letreiro do box", [4.6, 0.72, 0.16], [0, 3.55, -4.08], M.dark);
addBox("Letreiro destaque", [3.9, 0.08, 0.08], [0, 3.18, -3.98], M.yellow, false);
for (const x of [-3.4, 0, 3.4]) { const lamp=addBox("Luminaria", [1.25, 0.08, 0.42], [x, 4.82, -2.3], mat("#fff4c9"), false); lamp.material.emissive=new THREE.Color("#ffe49a"); lamp.material.emissiveIntensity=.5; }

// Portão lateral
addBox("Moldura do portão", [0.16, 4.1, 4.2], [6.75, 2.05, 1.2], M.dark);
addBox("Portão", [0.1, 3.9, 3.95], [6.66, 2.05, 1.2], M.steel);

for (let y = 0.3; y <= 3.8; y += 0.32) {
  addBox(
    "Lâmina do portão",
    [0.07, 0.045, 3.9],
    [6.59, y, 1.2],
    M.dark,
    false
  );
}

// Prateleiras e produtos
addBox("Prateleira superior", [2.2, 0.12, 0.48], [-5.65, 2.15, -2.65], M.wood);
addBox("Prateleira inferior", [2.2, 0.12, 0.48], [-5.65, 1.05, -2.65], M.wood);
addBox("Armario de produtos", [2.45, 2.55, 0.18], [-5.65, 1.75, -4.0], M.coral);
addBox("Armario painel", [2.2, 2.3, 0.12], [-5.65, 1.75, -3.88], M.dark);
addBox("Armario prateleira alta", [2.3, 0.1, 0.2], [-5.65, 2.7, -3.72], M.yellow);

for (const x of [-6.55, -4.75]) {
  addBox("Suporte", [0.09, 2.2, 0.09], [x, 1.05, -2.65], M.dark);
}

function bottle(x, y, z, color) {
  addBox("Produto de limpeza", [0.19, 0.34, 0.15], [x, y, z], mat(color));
  addBox("Tampa", [0.08, 0.08, 0.08], [x, y + 0.21, z], M.white);
}

bottle(-6.35, 2.42, -2.65, "#477da4");
bottle(-5.8, 2.42, -2.65, "#6b9b59");
bottle(-5.25, 1.32, -2.65, "#bd5340");
bottle(-4.95, 1.32, -2.65, "#e0bd62");
addBox("Painel de ferramentas", [1.7, 1.45, 0.12], [5.55, 3.0, -4.05], M.coral);
for (const x of [4.95,5.45,5.95]) addBox("Gancho de mangueira", [.08,.65,.12], [x,2.9,-3.91], M.yellow);
addBox("Bancada de apoio", [1.7,.16,.65], [5.55,.95,-3.6], M.dark);

// Plataforma circular
const platform = new THREE.Group();
washEnvironment.add(platform);

const sceneManager = new SceneManager(scene, washEnvironment);
let activeScene = "menu";

const turntable = new THREE.Mesh(
  new THREE.CylinderGeometry(3.15, 3.15, 0.16, 32),
  mat("#d6d7c8", 0.7)
);

turntable.position.y = 0.025;
turntable.receiveShadow = true;
turntable.castShadow = true;
platform.add(turntable);

const ring = new THREE.Mesh(
  new THREE.TorusGeometry(3.02, 0.045, 6, 32),
  M.coral
);

ring.rotation.x = Math.PI / 2;
ring.position.y = 0.115;
platform.add(ring);

for (let i = 0; i < 24; i++) {
  const angle = (i / 24) * Math.PI * 2;

  const marker = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.018, 0.18),
    M.steel
  );

  marker.position.set(
    Math.cos(angle) * 2.8,
    0.115,
    Math.sin(angle) * 2.8
  );

  marker.rotation.y = -angle;
  platform.add(marker);
}

// Grupo do veículo
const carPivot = new THREE.Group();
scene.add(carPivot);
carPivot.visible = false;
sceneManager.show("menu");

const carMeshes = [];

let carModel = null;
let surfaceEffects = null;
let selectedTool = null;
let missionCompleted = false;
let rewardClaimed = false;
let dragging = false;
let lastX = 0;
let animationFrame = 0;
let disposed = false;

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

// Interface
const hud = document.createElement("div");
hud.className = "game-hud scene-reception";

hud.innerHTML = `
  <header class="game-brand">
    <strong>MEU LAVA-JATO</strong>
    <span>Todo grande negócio começa pequeno!</span>
  </header>

  <section class="mission-card">
    <div class="mission-person">
      <div class="customer-avatar">
        <img id="mission-customer-avatar" alt="" />
      </div>

      <div class="customer-details">
        <small>CLIENTE · MISSÃO 01</small>
        <strong>Rafael Martins</strong>
        <span>Primeiro cliente</span>
      </div>
    </div>

    <div class="mission-car">
      <span class="car-symbol"><img src="./images/icons/car.svg" alt="" aria-hidden="true"></span>
      <div>
        <strong>Nissan GT-R</strong>
        <span>Azul · Lavagem completa</span>
      </div>
    </div>

    <p class="customer-request">
      “Quero meu carro sem lama nem gordura e com a lataria brilhando!”
    </p>

    <div class="mission-goal">
      <span>OBJETIVO</span>
      <strong id="mission-goal-text">Remover sujeira e enxaguar</strong>
    </div>

    <div class="mission-reward">
      <span>RECOMPENSA</span>
      <strong>R$ 80,00</strong>
    </div>
  </section>

  <section class="wash-status">
    <div class="status-top">
      <span>LIMPEZA DO VEÍCULO</span>
      <strong id="progress-label">0%</strong>
    </div>

    <div class="progress-track">
      <div id="wash-progress"></div>
    </div>

    <div id="wash-step">Carregando o veículo...</div>
  </section>

  <div class="game-message" id="game-message">
    Sem ferramenta: arraste para girar o carro.
  </div>

  <nav class="tool-dock">
    <button class="tool-button" data-tool="water" type="button">
      <span class="tool-icon"><img src="./images/icons/bucket.svg" alt="" aria-hidden="true"></span>
      <span class="tool-name">Água</span>
      <span class="tool-cost">Balde</span>
    </button>

    <button class="tool-button" data-tool="soap" type="button">
      <span class="tool-icon"><img src="./images/icons/soap.svg" alt="" aria-hidden="true"></span>
      <span class="tool-name">Sabão</span>
      <span class="tool-cost">Manual</span>
    </button>

    <button class="tool-button" data-tool="sponge" type="button">
      <span class="tool-icon"><img src="./images/icons/sponge.svg" alt="" aria-hidden="true"></span>
      <span class="tool-name">Bucha</span>
      <span class="tool-cost">Básica</span>
    </button>

    <button class="tool-button locked" data-tool="cloth" type="button">
      <span class="tool-icon"><img src="./images/icons/cloth.svg" alt="" aria-hidden="true"></span>
      <span class="tool-name">Flanela</span>
      <span class="tool-cost">Bloqueada</span>
    </button>

    <button class="tool-button locked" data-tool="brush" type="button">
      <span class="tool-icon"><img src="./images/icons/brush.svg" alt="" aria-hidden="true"></span>
      <span class="tool-name">Escova</span>
      <span class="tool-cost">Bloqueada</span>
    </button>

    <button class="tool-button locked" data-tool="pressure" type="button">
      <span class="tool-icon"><img src="./images/icons/shower.svg" alt="" aria-hidden="true"></span>
      <span class="tool-name">Pressão</span>
      <span class="tool-cost">Bloqueada</span>
    </button>
  </nav>

  <div class="game-footer">
    <span>BOX 01 · EQUIPAMENTOS SIMPLES</span>
    <button id="reset-car" type="button">⟳ Centralizar carro</button>
  </div>

  <section id="main-menu" class="main-menu">
    <div class="menu-glow menu-glow-one"></div><div class="menu-glow menu-glow-two"></div>
    <div class="main-menu-card">
      <div class="menu-brand-mark"><span class="menu-brand-icon"><img src="./images/icons/sparkle.svg" alt="" aria-hidden="true"></span><span>SEU NEGÓCIO COMEÇA AQUI</span></div>
      <p class="menu-eyebrow">SIMULADOR DE GESTÃO · LAVA-JATO</p>
      <h1>CAR<span>WASH</span></h1>
      <div class="menu-title-line"><i></i><span>DO PRIMEIRO CLIENTE AO SUCESSO</span><i></i></div>
      <p class="menu-description">Cuide de cada detalhe, conquiste clientes e transforme seu lava-jato em referência na cidade.</p>
      <div class="menu-feature-row"><span><img src="./images/icons/drop.svg" alt="" aria-hidden="true"> Lavagem manual</span><span><img src="./images/icons/star.svg" alt="" aria-hidden="true"> Reputação</span><span><img src="./images/icons/chart.svg" alt="" aria-hidden="true"> Evolução</span></div>
      <div id="menu-progress"></div>
      <button id="play-game"><span>COMEÇAR A JOGAR</span><b>→</b></button>
      <button id="presentation-start" type="button" hidden>▶ INICIAR MODO APRESENTAÇÃO</button>
      <small class="menu-hint">TOQUE PARA CONTINUAR</small>
    </div>
    <div class="main-menu-footer"><span>CAR WASH</span><i></i><span>LAVE · EVOLUA · CONQUISTE</span></div>
      <nav class="menu-quick-actions" aria-label="Atalhos do menu">
        <button type="button" data-menu-action="instructions" aria-label="Instruções" title="Instruções"><span aria-hidden="true"><img src="./images/icons/book.svg" alt=""></span><small>INSTRUÇÕES</small></button>
        <button type="button" data-menu-action="achievements" aria-label="Conquistas" title="Conquistas"><span aria-hidden="true"><img src="./images/icons/trophy.svg" alt=""></span><small>CONQUISTAS</small></button>
        <button type="button" data-menu-action="shop" aria-label="Loja" title="Loja"><span aria-hidden="true"><img src="./images/icons/cart.svg" alt=""></span><small>LOJA</small></button>
      </nav>
      <section class="menu-info-panel" id="menu-info-panel" hidden role="dialog" aria-modal="true" aria-labelledby="menu-info-title">
        <div class="menu-info-card">
          <button class="menu-info-close" type="button" aria-label="Fechar">×</button>
          <small>MEU LAVA-JATO · GUIA DO JOGADOR</small>
          <h2 id="menu-info-title">Instruções</h2>
          <div id="menu-info-content"></div>
          <button class="menu-info-primary" type="button" data-menu-info-done>Entendi, vamos jogar</button>
        </div>
      </section>
  </section>
  <section id="customer-dialogue" class="customer-dialogue" hidden>
    <div class="dialogue-brand"><strong>MEU LAVA-JATO</strong><span>Todo grande negócio começa pequeno!</span></div>
    <div class="dialogue-scene-glow" aria-hidden="true"></div>
    <div class="dialogue-character" aria-hidden="true"><img id="dialogue-portrait" alt=""></div>
    <div class="dialogue-card">
      <div class="dialogue-card-top"><span class="dialogue-live-dot"></span><small>ATENDIMENTO · NOVO CLIENTE</small><span class="dialogue-step">● ● ●</span></div>
      <h2 id="dialogue-title"></h2>
      <p id="dialogue-text"></p>
      <div class="dialogue-actions"><button id="dialogue-next">CONTINUAR <b>→</b></button><button id="accept-service" hidden>ACEITAR SERVIÇO ✓</button><button id="decline-service" class="secondary" hidden>RECUSAR</button></div>
      <div class="dialogue-footnote">TOQUE NA CONVERSA PARA AVANÇAR</div>
    </div>
  </section>
  <div id="scene-transition" class="scene-transition" aria-hidden="true"><span id="scene-transition-label">Preparando ambiente...</span></div>

  <div id="mission-complete" class="mission-complete" role="dialog" aria-modal="true" aria-labelledby="mission-complete-title" hidden>
    <div class="completion-card">
      <p class="completion-eyebrow">LAVA-JATO · SERVIÇO CONCLUÍDO</p>
      <h2 id="mission-complete-title">Missão completa!</h2>
      <p class="completion-copy" id="completion-copy">A lavagem foi finalizada. Sua recompensa está pronta para ser coletada.</p>
      <button id="claim-reward" type="button">Coletar recompensa</button>
      <section class="completion-received" id="completion-received" hidden aria-live="polite">
        <p class="completion-congrats">Parabéns! Você recebeu:</p>
        <div class="completion-reward-list">
          <div class="completion-reward-item"><span class="completion-reward-symbol">R$</span><div><small>DINHEIRO</small><strong id="completion-money">R$ 80,00</strong></div></div>
          <div class="completion-reward-item"><span class="completion-reward-symbol">XP</span><div><small>EXPERIÊNCIA</small><strong id="completion-xp">+80 XP</strong></div></div>
        </div>
        <div class="completion-actions" id="completion-actions">
          <button id="return-to-menu" class="completion-secondary" type="button">Tela inicial</button>
          <button id="next-wash" type="button">Próxima lavagem <span aria-hidden="true">→</span></button>
        </div>
      </section>
    </div>
  </div>
  <div id="tool-cursor" aria-hidden="true"></div>
  <div id="load-error" role="alert" style="display:none"></div>
`;

root.appendChild(hud);
prepareDemoCareer();
const career = new CareerSystem(hud, {
  onUpgradeChange: (bonuses) => {
    surfaceEffects?.setUpgradeBonuses(bonuses);
    const clothButton = hud.querySelector('[data-tool="cloth"]');
    const clothUnlocked = bonuses.dryingClothUnlocked;
    clothButton?.classList.toggle("locked", !clothUnlocked);
    const clothStatus = clothButton?.querySelector(".tool-cost");
    if (clothStatus) clothStatus.textContent = clothUnlocked ? "Adquirida" : "Bloqueada";
    const brushButton = hud.querySelector('[data-tool="brush"]');
    const brushUnlocked = bonuses.cleaningRadiusMultiplier > 1;
    brushButton?.classList.toggle("locked", !brushUnlocked);
    const brushStatus = brushButton?.querySelector(".tool-cost");
    if (brushStatus) brushStatus.textContent = brushUnlocked ? "Adquirida" : "Bloqueada";
  },
});

const presentationCursor = document.createElement("div");
presentationCursor.id = "presentation-cursor";
presentationCursor.setAttribute("aria-hidden", "true");
presentationCursor.innerHTML = '<span></span>';
hud.appendChild(presentationCursor);
presentationCursor.hidden = true;
const presentationStartButton = hud.querySelector("#presentation-start");
const presentationDirector = new PresentationDirector({
  root: hud,
  cursor: presentationCursor,
  speed: Number(new URLSearchParams(window.location.search).get("presentationSpeed")) || 1.8,
});
if (presentationRequested) {
  career.stats.balance = 3000;
  career.stats.completedJobs = 13;
  career.stats.reputation = 4.8;
  career.stats.purchasedUpgrades = [];
  career.render();
  presentationStartButton.hidden = false;
}

// Feedback compacto de compra: observa o resultado do fluxo original da loja.
const purchaseToast = document.createElement("aside");
purchaseToast.className = "purchase-toast";
purchaseToast.hidden = true;
purchaseToast.setAttribute("role", "status");
purchaseToast.setAttribute("aria-live", "polite");
purchaseToast.innerHTML = `
  <button class="purchase-toast-close" type="button" aria-label="Fechar aviso">×</button>
  <span class="purchase-toast-sparkle" aria-hidden="true"><img src="./images/icons/sparkle.svg" alt=""></span>
  <span class="purchase-toast-kicker">COMPRA REALIZADA</span>
  <strong class="purchase-toast-message">Parabéns, você acabou de comprar</strong>
  <span class="purchase-toast-item">
    <span class="purchase-toast-icon" aria-hidden="true"></span>
    <span class="purchase-toast-name"></span>
  </span>
`;
hud.appendChild(purchaseToast);
let purchaseToastTimer = null;
let purchaseToastExitTimer = null;
function hidePurchaseToast() {
  if (purchaseToast.hidden) return;
  purchaseToast.classList.remove("is-visible");
  window.clearTimeout(purchaseToastTimer);
  purchaseToastExitTimer = window.setTimeout(() => {
    purchaseToast.hidden = true;
  }, 260);
}
function showPurchaseToast(itemName, itemIcon) {
  window.clearTimeout(purchaseToastTimer);
  window.clearTimeout(purchaseToastExitTimer);
  purchaseToast.querySelector(".purchase-toast-icon").innerHTML = `<img src="./images/icons/${itemIcon}.svg" alt="" aria-hidden="true">`;
  purchaseToast.querySelector(".purchase-toast-name").textContent = itemName;
  purchaseToast.hidden = false;
  requestAnimationFrame(() => purchaseToast.classList.add("is-visible"));
  purchaseToastTimer = window.setTimeout(hidePurchaseToast, 4800);
}
purchaseToast.querySelector(".purchase-toast-close").addEventListener("click", hidePurchaseToast);
career.shopItems.addEventListener("click", (event) => {
  const button = event.target.closest("[data-buy-upgrade]");
  if (!button || !career.stats.purchasedUpgrades.includes(button.dataset.buyUpgrade)) return;
  const item = button.closest(".shop-item");
  const name = item?.querySelector(".shop-item-title strong")?.textContent.replace(/^\\d+\\.\\s*/, "") || "melhoria";
  const icon = item?.querySelector(".shop-item-icon img")?.getAttribute("src")?.split("/").pop()?.replace(".svg", "") || "gift";
  gameAudio.playUi("purchase");
  showPurchaseToast(name, icon);
});

const progressLabel = hud.querySelector("#progress-label");
const progressElement = hud.querySelector("#wash-progress");
const stepLabel = hud.querySelector("#wash-step");
const goalLabel = hud.querySelector("#mission-goal-text");
const message = hud.querySelector("#game-message");
const toolCursor = hud.querySelector("#tool-cursor");
const loadError = hud.querySelector("#load-error");
const completionPanel = hud.querySelector("#mission-complete");
const claimRewardButton = hud.querySelector("#claim-reward");
const completionReceived = hud.querySelector("#completion-received");
const completionMoney = hud.querySelector("#completion-money");
const completionCopy = hud.querySelector("#completion-copy");
const completionActions = hud.querySelector("#completion-actions");
const returnToMenuButton = hud.querySelector("#return-to-menu");
const nextWashButton = hud.querySelector("#next-wash");
const mainMenu=hud.querySelector("#main-menu"),playGameButton=hud.querySelector("#play-game"),menuProgress=hud.querySelector("#menu-progress"),menuInfoPanel=hud.querySelector("#menu-info-panel"),menuInfoTitle=hud.querySelector("#menu-info-title"),menuInfoContent=hud.querySelector("#menu-info-content"),customerDialogue=hud.querySelector("#customer-dialogue"),dialogueTitle=hud.querySelector("#dialogue-title"),dialogueText=hud.querySelector("#dialogue-text"),dialoguePortrait=hud.querySelector("#dialogue-portrait"),missionCustomerAvatar=hud.querySelector("#mission-customer-avatar"),dialogueNextButton=hud.querySelector("#dialogue-next"),acceptServiceButton=hud.querySelector("#accept-service"),declineServiceButton=hud.querySelector("#decline-service"),customerNameLabel=hud.querySelector(".customer-details strong"),customerSubtitleLabel=hud.querySelector(".customer-details > span"),customerRequestLabel=hud.querySelector(".customer-request");
// Background SVG da tela de diálogo: public/images/fundo-svg.svg
const dialogueBackgroundUrl = `${import.meta.env.BASE_URL}images/fundo-svg.svg`;
customerDialogue.style.setProperty("--dialogue-background-image", `url("${dialogueBackgroundUrl}")`);
const dialogueBackgroundPreload = new Image(); dialogueBackgroundPreload.decoding = "async"; dialogueBackgroundPreload.src = dialogueBackgroundUrl;
const sceneTransition = hud.querySelector("#scene-transition");
const sceneTransitionLabel = hud.querySelector("#scene-transition-label");
const toolButtons=[...hud.querySelectorAll("[data-tool]")];
function updateMenuProgress(){const jobs=career.stats.completedJobs;menuProgress.textContent="Carreira salva • "+jobs+" "+(jobs===1?"serviço concluído":"serviços concluídos");}
updateMenuProgress();
function closeMenuInfo(){
  menuInfoPanel.hidden=true;
}
function renderAchievements(){
  const { completedJobs, reputation, purchasedUpgrades } = career.stats;
  const level = career.getLevel();
  const totalUpgrades = 6;
  const achievements = [
    { icon:"car", title:"Primeiro atendimento", description:"Conclua seu primeiro serviço.", progress:Math.min(completedJobs,1), target:1, unlocked:completedJobs>=1 },
    { icon:"handshake", title:"Cliente recorrente", description:"Conclua 5 serviços.", progress:Math.min(completedJobs,5), target:5, unlocked:completedJobs>=5 },
    { icon:"star", title:"Referência no bairro", description:"Conclua 10 serviços.", progress:Math.min(completedJobs,10), target:10, unlocked:completedJobs>=10 },
    { icon:"tools", title:"Primeiro investimento", description:"Adquira sua primeira melhoria.", progress:Math.min(purchasedUpgrades.length,1), target:1, unlocked:purchasedUpgrades.length>=1 },
    { icon:"trophy", title:"Negócio completo", description:"Adquira todas as melhorias disponíveis.", progress:Math.min(purchasedUpgrades.length,totalUpgrades), target:totalUpgrades, unlocked:purchasedUpgrades.length>=totalUpgrades },
    { icon:"award", title:"Excelência", description:"Alcance reputação média de 4,5 após concluir um serviço.", progress:completedJobs>0?Math.min(reputation,4.5):0, target:4.5, unlocked:completedJobs>0&&reputation>=4.5, decimals:true }
  ];
  const unlocked = achievements.filter(item=>item.unlocked).length;
  menuInfoTitle.textContent="Conquistas";
  menuInfoContent.innerHTML=`
    <div class="achievement-overview">
      <div><strong>${unlocked}/${achievements.length}</strong><span>conquistas desbloqueadas</span></div>
      <div class="achievement-overview-track"><i style="width:${unlocked/achievements.length*100}%"></i></div>
      <p>Nível ${level.level} · ${level.name} · ${level.xp} XP</p>
    </div>
    <div class="achievement-list">
      ${achievements.map(item=>`
        <article class="achievement-card ${item.unlocked?"is-unlocked":"is-pending"}">
          <span class="achievement-card-icon" aria-hidden="true"><img src="./images/icons/${item.icon}.svg" alt=""></span>
          <div class="achievement-card-copy">
            <strong>${item.title}</strong>
            <p>${item.description}</p>
            <div class="achievement-progress"><i style="width:${Math.min(100,item.progress/item.target*100)}%"></i></div>
            <small>${item.decimals?item.progress.toFixed(1).replace(".",","):item.progress} / ${item.target}</small>
          </div>
          <span class="achievement-state">${item.unlocked?"Desbloqueada ✓":"Pendente"}</span>
        </article>`).join("")}
    </div>`;
}
function openMenuInfo(type){
  if(type==="shop"){
    closeMenuInfo();
    career.openShop();
    return;
  }
  if(type==="achievements"){
    renderAchievements();
  } else {
    menuInfoTitle.textContent="Como jogar";
    menuInfoContent.innerHTML=`
      <ol class="instruction-list">
        <li><strong>Atenda o cliente</strong><span>Toque em Começar a jogar e acompanhe o pedido durante a conversa.</span></li>
        <li><strong>Aceite ou recuse o serviço</strong><span>Aceite para iniciar a lavagem ou recuse para chamar o próximo cliente.</span></li>
        <li><strong>Respeite a sequência de lavagem</strong><span>Molhe o veículo, aplique sabão, esfregue com a bucha e enxágue para concluir.</span></li>
        <li><strong>Gire o carro livremente</strong><span>Sem ferramenta selecionada, arraste com mouse ou toque para girar. A roda do mouse também controla a rotação; use Centralizar carro para voltar à posição inicial.</span></li>
        <li><strong>Ganhe e evolua</strong><span>Conclua o serviço para receber dinheiro e reputação. A experiência libera melhorias.</span></li>
        <li><strong>Invista na loja</strong><span>Abra a Loja para comprar equipamentos e melhorias. As compras seguem os requisitos de saldo, XP e sequência.</span></li>
      </ol>`;
  }
  menuInfoPanel.hidden=false;
  menuInfoPanel.querySelector(".menu-info-close").focus();
}
hud.querySelectorAll("[data-menu-action]").forEach(button=>button.addEventListener("click",()=>openMenuInfo(button.dataset.menuAction)));
hud.querySelector(".menu-info-close").addEventListener("click",closeMenuInfo);
hud.querySelector("[data-menu-info-done]").addEventListener("click",closeMenuInfo);
menuInfoPanel.addEventListener("click",event=>{if(event.target===menuInfoPanel)closeMenuInfo();});
window.addEventListener("keydown",event=>{
  if(event.key==="Escape"){
    closeMenuInfo();
    if(career.shop && !career.shop.hidden) career.closeShop();
  }
});

function setMessage(text) {
  message.textContent = text;
}

function wait(milliseconds) {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

async function transitionTo(nextScene, label) {
  sceneTransitionLabel.textContent = label;
  sceneTransition.classList.add("is-visible");
  await wait(500);

  sceneManager.show(nextScene); activeScene=nextScene; carPivot.visible=nextScene==="wash"||nextScene==="delivery"; if(nextScene!=="wash"){toolCursor.style.display="none";renderer.domElement.style.cursor="grab";} if(nextScene==="menu")updateMenuProgress(); hud.classList.toggle("scene-menu",nextScene==="menu"); hud.classList.toggle("scene-dialogue",nextScene==="dialogue"); hud.classList.toggle("scene-wash",nextScene==="wash"); hud.classList.toggle("scene-reception",nextScene==="reception"); hud.classList.toggle("scene-delivery",nextScene==="delivery");

  await wait(120);
  sceneTransition.classList.remove("is-visible");
  await wait(500);
}

let customerBag = [];
function nextCustomer() {
  if (customerBag.length === 0) {
    customerBag = [...CUSTOMERS];
    for (let i = customerBag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [customerBag[i], customerBag[j]] = [customerBag[j], customerBag[i]];
    }
    if (customerBag.length > 1 && customerBag[customerBag.length - 1].id === currentCustomer?.id) {
      [customerBag[0], customerBag[customerBag.length - 1]] = [customerBag[customerBag.length - 1], customerBag[0]];
    }
  }
  return customerBag.pop();
}
let dialogueLine = 0;
let currentCustomer = null;
let currentCustomerAvatar = null;
function updateCustomer(){customerNameLabel.textContent=currentCustomer.name;customerSubtitleLabel.textContent=currentCustomer.age+" anos · "+currentCustomer.occupation;customerRequestLabel.textContent="“"+currentCustomer.request+"”";dialogueTitle.textContent=currentCustomer.name+" chegou!";currentCustomerAvatar=getCustomerAvatar(currentCustomer);const avatarUrl=import.meta.env.BASE_URL+"characters/"+currentCustomerAvatar;setCustomerAvatarImages({mission:missionCustomerAvatar,dialogue:dialoguePortrait},avatarUrl,"Retrato de "+currentCustomer.name);}
function showDialogue(){dialogueText.textContent=currentCustomer.lines[dialogueLine];const last=dialogueLine===currentCustomer.lines.length-1;dialogueNextButton.hidden=last;acceptServiceButton.hidden=!last;declineServiceButton.hidden=!last;}
function advanceDialogue(){if(dialogueLine<currentCustomer.lines.length-1){dialogueLine++;showDialogue();}}
async function openCustomerDialogue(){if(activeScene!=="menu")return;gameAudio.start();playGameButton.disabled=true;currentCustomer=nextCustomer();await transitionTo("dialogue","Um cliente está chegando...");mainMenu.hidden=true;customerDialogue.hidden=false;dialogueLine=0;updateCustomer();showDialogue();playGameButton.disabled=false;}
async function acceptCustomerService(){
  if(activeScene!=="dialogue")return;
  acceptServiceButton.disabled=true;declineServiceButton.disabled=true;
  await transitionTo("wash","Preparando o box de lavagem...");
  customerDialogue.hidden=true;
  missionCompleted=false;
  rewardClaimed=false;
  completionPanel.hidden=true;
  completionReceived.hidden=true;
  completionActions.hidden=true;
  claimRewardButton.hidden=false;
  claimRewardButton.disabled=false;
  claimRewardButton.textContent="Coletar recompensa";
  completionCopy.textContent="A lavagem foi finalizada. Sua recompensa está pronta para ser coletada.";
  setTool(null);
  const attached=surfaceEffects.attachModel(carModel);
  if(!attached) {
    showLoadError("Não foi possível preparar a lavagem deste serviço.");
  } else {
    
    updateMission(surfaceEffects.getProgress());
    setMessage("Serviço aceito! Selecione uma ferramenta para começar.");
  }
  acceptServiceButton.disabled=false;declineServiceButton.disabled=false;
}
async function declineCustomerService(){if(activeScene!=="dialogue")return;acceptServiceButton.disabled=true;declineServiceButton.disabled=true;await transitionTo("menu","Agradecendo ao cliente...");customerDialogue.hidden=true;currentCustomer=nextCustomer();await wait(650);await transitionTo("dialogue","Um novo cliente está chegando...");customerDialogue.hidden=false;dialogueLine=0;updateCustomer();showDialogue();acceptServiceButton.disabled=false;declineServiceButton.disabled=false;}
function showLoadError(text) {
  loadError.style.display = "block";
  loadError.textContent = text;
  stepLabel.textContent = "Não foi possível carregar o carro.";
  setMessage(text);
}

function updateMission(progress) {
  progressLabel.textContent = progress.percent + "%";
  progressElement.style.width = progress.percent + "%";

  if (missionCompleted) {
    stepLabel.textContent = "Missão concluída!";
    goalLabel.textContent = "Veículo limpo e enxaguado";
    return;
  }

  const foamCount = surfaceEffects ? surfaceEffects.getFoamCount() : 0;
  if (progress.remaining === 0 && foamCount === 0) {
    stepLabel.textContent = "Carro limpo e sem espuma";
    goalLabel.textContent = "Lavagem completa — pronto para entregar";
  } else {
    stepLabel.textContent = progress.remaining
      ? progress.remaining + " manchas restantes"
      : "Sujeira removida · retire a espuma";
    goalLabel.textContent = progress.remaining
      ? "Molhe, ensaboe, esfregue e enxágue cada região"
      : "Passe água nas áreas com espuma";
  }
}
async function finishMission() {
  if (missionCompleted || activeScene !== "wash") return;
  missionCompleted = true;
  gameAudio.playUi("complete");
  setTool(null);
  updateMission(surfaceEffects.getProgress());
  setMessage("Lavagem completa! Preparando a entrega.");
  await transitionTo("delivery", "Lavagem finalizada! Preparando a entrega...");
  completionCopy.textContent = currentCustomer.name + " vai receber o veículo limpo, sem espuma e brilhando.";
  completionPanel.hidden = false;
  setMessage("Veículo pronto para entrega.");
}

function setTool(tool) {
  if (selectedTool === "water" && tool !== "water") gameAudio.stopWaterFlow();
  selectedTool = tool;
  surfaceEffects?.resetBrushPath();

  for (const button of toolButtons) {
    button.classList.toggle("selected", button.dataset.tool === tool);
  }

  const icons = {
    water: "drop",
    soap: "soap",
    sponge: "sponge",
    cloth: "cloth",
    brush: "brush",
    pressure: "shower",
  };

  if (tool && icons[tool] && activeScene === "wash") {
    toolCursor.innerHTML = `<img src="./images/icons/${icons[tool]}.svg" alt="" aria-hidden="true">`;
    toolCursor.style.display = "block";
    renderer.domElement.style.cursor = "none";

    const texts = {
      water: "Água: molhe e enxágue o veículo.",
      soap: "Sabão: aplique espuma na lataria.",
      sponge: "Bucha: esfregue a espuma; a água remove a sujeira.",
      cloth: "Flanela: passe sobre a lataria para secar somente a região desejada.",
      brush: "Escova profissional selecionada. O equipamento está desbloqueado; sua ação de escovação será implementada em uma etapa futura.",
      pressure: "Lavadora de pressão: enxágue o veículo com jatos de água.",
    };

    setMessage(texts[tool]);
  } else {
    toolCursor.style.display = "none";
    renderer.domElement.style.cursor = "grab";
    setMessage("Sem ferramenta: arraste para girar o carro.");
  }
}

function setPointer(event) {
  const rect = renderer.domElement.getBoundingClientRect();

  if (!rect.width || !rect.height) return;

  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);
}

// Detecta a superfície real atingida no modelo.
function getCarHit(event) {
  if (!carModel || !surfaceEffects) return null;

  setPointer(event);

  const hits = raycaster.intersectObject(carModel, true);

  return hits.find(
    (hit) =>
      hit.object.isMesh &&
      hit.point &&
      hit.face &&
      surfaceEffects.surfaces.has(hit.object.uuid)
  ) || null;
}

function useTool(event) {
  if (activeScene !== "wash" || !selectedTool || !surfaceEffects || missionCompleted) return;
  const hit = getCarHit(event);
  if (!hit) return;
  if (selectedTool === "water") gameAudio.startWaterFlow();
  else gameAudio.playTool(selectedTool);

  if (selectedTool === "water") {
    surfaceEffects.applyTool(hit, "water");
    const progress = surfaceEffects.getProgress();
    updateMission(progress);
    if (progress.remaining === 0 && surfaceEffects.getFoamCount() === 0) {
      finishMission();
    } else {
      setMessage(progress.remaining < progress.total
        ? "A água removeu a sujeira esfregada e o sabão desta região. Continue nas outras partes."
        : "Região molhada/enxaguada. Aplique sabão, esfregue com a bucha e enxágue para remover a sujeira.");
    }
    return;
  }

  if (selectedTool === "cloth") {
    const dried = surfaceEffects.applyTool(hit, "cloth");
    setMessage(dried
      ? "Flanela passada! A lataria está seca nesta região. Continue onde preferir."
      : "Esta região já está seca.");
    return;
  }

  if (selectedTool === "soap") {
    const applied = surfaceEffects.applyTool(hit, "soap");
    updateMission(surfaceEffects.getProgress());
    setMessage(applied
      ? "Espuma aplicada nesta região. Passe a bucha para esfregar e depois enxágue com água."
      : "Molhe essa região antes de aplicar o sabão.");
    return;
  }

  if (selectedTool === "sponge") {
    const scrubbed = surfaceEffects.applyTool(hit, "sponge");
    updateMission(surfaceEffects.getProgress());
    setMessage(scrubbed
      ? "Bucha em ação! A espuma ficou mais visível; jogue água nesta região para remover a sujeira."
      : "Molhe e ensaboe essa região antes de esfregar com a bucha.");
  }
}

// Carregamento do modelo
function loadCar() {
  stepLabel.textContent = "Carregando veículo...";

  const loader = new GLTFLoader();

  loader.load(
  `${import.meta.env.BASE_URL}models/Nissan-gtr.glb`,

    (gltf) => {
      if (disposed) return;

      carModel = gltf.scene;
      carMeshes.length = 0;

      let shadowCount = 0;

      carModel.traverse((object) => {
        if (!object.isMesh) return;

        object.castShadow = shadowCount < 12;
        object.receiveShadow = false;
        shadowCount++;

        carMeshes.push(object);
      });

      const bounds = new THREE.Box3().setFromObject(carModel);
      const center = bounds.getCenter(new THREE.Vector3());
      const size = bounds.getSize(new THREE.Vector3());
      const maxDimension = Math.max(size.x, size.y, size.z);

      if (!Number.isFinite(maxDimension) || maxDimension <= 0) {
        showLoadError("O arquivo GLB não contém um modelo 3D válido.");
        return;
      }

      carModel.position.sub(center);
      carModel.scale.setScalar(5.5 / maxDimension);

      carPivot.add(carModel);
      carPivot.visible = activeScene === "wash" || activeScene === "delivery";
      carModel.updateMatrixWorld(true);

      const scaledBounds = new THREE.Box3().setFromObject(carModel);
      carModel.position.y += -scaledBounds.min.y + 0.2;
      carModel.updateMatrixWorld(true);

      surfaceEffects = new SurfaceEffects({
        onProgress: updateMission,
        onMessage: setMessage,
      });
      surfaceEffects.setUpgradeBonuses(career.getUpgradeBonuses());

      const attached = surfaceEffects.attachModel(carModel);

      if (!attached) {
        showLoadError(
          "O carro carregou, mas não foi possível preparar as texturas de limpeza."
        );
        return;
      }

      loadError.style.display = "none";
      
      updateMission(surfaceEffects.getProgress());
      setMessage("Selecione uma ferramenta para começar a lavagem.");

      console.info(
        `[CarWash] ${carMeshes.length} peças encontradas no modelo.`
      );
    },

    undefined,

    (error) => {
      console.error("Falha ao carregar /models/Nissan-gtr.glb:", error);

      showLoadError(
        "Não foi possível abrir Nissan-gtr.glb. Confira se o arquivo está em public/models/."
      );
    }
  );
}

loadCar();

// Interação com mouse e toque
window.addEventListener("wheel", (event) => {
  if (!carModel || event.deltaY === 0) return;
  // A rotação é independente da ferramenta selecionada e funciona mesmo
  // quando o cursor está sobre a interface do jogo.
  event.preventDefault();
  const rotation = Math.sign(event.deltaY) * 0.22;
  carPivot.rotation.y += rotation;
  platform.rotation.y = carPivot.rotation.y;
}, { passive: false, capture: true });

renderer.domElement.addEventListener("pointerdown", (event) => {
  if (!carModel) return;

  dragging = true;
  lastX = event.clientX;
  surfaceEffects?.resetBrushPath();

  try {
    renderer.domElement.setPointerCapture(event.pointerId);
  } catch {
    // A captura pode não estar disponível em alguns dispositivos.
  }

  if (selectedTool) {
    useTool(event);
  }
});

renderer.domElement.addEventListener("pointermove", (event) => {
  if (selectedTool && activeScene === "wash") {
    toolCursor.style.left = `${event.clientX}px`;
    toolCursor.style.top = `${event.clientY}px`;
  }

  if (!dragging || !carModel) return;

  const dx = event.clientX - lastX;

  if (!selectedTool) {
    carPivot.rotation.y += dx * 0.008;
    platform.rotation.y = carPivot.rotation.y;
  } else {
    // Um hit por evento: SurfaceEffects interpola o segmento em espaço 3D.
    useTool(event);
  }

  lastX = event.clientX;
});

function stopDragging() {
  dragging = false;
  gameAudio.stopWaterFlow();
  surfaceEffects?.resetBrushPath();
}

renderer.domElement.addEventListener("pointerup", stopDragging);
renderer.domElement.addEventListener("pointercancel", stopDragging);
renderer.domElement.addEventListener("lostpointercapture", stopDragging);

// Fluxo: menu, conversa com cliente e box.
playGameButton.addEventListener("click",openCustomerDialogue);
dialogueNextButton.addEventListener("click",advanceDialogue);
dialogueText.addEventListener("click",advanceDialogue);
acceptServiceButton.addEventListener("click",acceptCustomerService);
declineServiceButton.addEventListener("click",declineCustomerService);

// Ferramentas
toolButtons.forEach((button) => {
  button.addEventListener("click", () => {
    if (button.classList.contains("locked")) {
      setMessage("Essa ferramenta será desbloqueada posteriormente.");
      return;
    }

    const tool = button.dataset.tool;
    setTool(selectedTool === tool ? null : tool);
  });
});

claimRewardButton.addEventListener("click", () => {
  if (rewardClaimed || !missionCompleted) return;
  const rewardAmount = 80 * career.getUpgradeBonuses().rewardMultiplier;
  const credited = career.completeJob(80, 5);
  if (!credited) return;
  rewardClaimed = true;
  gameAudio.playUi("reward");
  claimRewardButton.hidden = true;
  completionCopy.textContent = "Seu trabalho foi concluído com sucesso. A recompensa já foi adicionada à sua carreira.";
  completionMoney.textContent = career.currency.format(rewardAmount);
  completionReceived.hidden = false;
  completionActions.hidden = false;
  updateMenuProgress();
});

async function returnToMainMenu(label = "Voltando ao lava-jato...") {
  // Restaura o mesmo estado visual e de interface usado na abertura do jogo.
  completionPanel.hidden = true;
  completionActions.hidden = true;
  customerDialogue.hidden = true;
  mainMenu.hidden = false;
  closeMenuInfo();
  if (career.shop && !career.shop.hidden) career.closeShop();
  await transitionTo("menu", label);
}

returnToMenuButton.addEventListener("click", async () => {
  if (!rewardClaimed) return;
  await returnToMainMenu("Voltando ao lava-jato...");
});

nextWashButton.addEventListener("click", async () => {
  if (!rewardClaimed) return;
  nextWashButton.disabled = true;
  await returnToMainMenu("Preparando o próximo atendimento...");
  nextWashButton.disabled = false;
  await openCustomerDialogue();
});

async function waitForPresentationAssets(timeout = 30000) {
  const started = Date.now();
  while ((!carModel || !surfaceEffects || !surfaceEffects.dirtMarks.length) && Date.now() - started < timeout) await wait(200);
  if (!carModel || !surfaceEffects || !surfaceEffects.dirtMarks.length) throw new Error("O veículo ou as superfícies de lavagem não ficaram prontos.");
}

async function presentDialogue({ decline = false } = {}) {
  await presentationDirector.click("#play-game", 1300);
  for (let i = 0; i < currentCustomer.lines.length - 1; i++) await presentationDirector.click(dialogueNextButton, 850);
  await presentationDirector.wait(900);
  if (decline) {
    await presentationDirector.click(declineServiceButton, 3300);
    for (let i = 0; i < currentCustomer.lines.length - 1; i++) await presentationDirector.click(dialogueNextButton, 850);
  }
  await presentationDirector.click(acceptServiceButton, 1600);
}

function buildPresentationWashPath(marks) {
  carModel.updateMatrixWorld(true);
  const rect = renderer.domElement.getBoundingClientRect();
  const projectedMarks = marks.map((mark) => {
    const worldPoint = mark.position.clone().applyMatrix4(carModel.matrixWorld);
    const projected = worldPoint.project(camera);
    return {
      mark,
      x: rect.left + ((projected.x + 1) / 2) * rect.width,
      y: rect.top + ((1 - projected.y) / 2) * rect.height,
    };
  }).sort((a, b) => a.y - b.y);

  // Agrupa amostras em faixas horizontais e alterna o sentido:
  // o cursor percorre a lataria em zigue-zague, em vez de saltar aleatoriamente.
  const rows = [];
  for (const item of projectedMarks) {
    let row = rows[rows.length - 1];
    if (!row || item.y - row.anchorY > 38) {
      row = { anchorY: item.y, items: [] };
      rows.push(row);
    }
    row.items.push(item);
  }

  return rows.flatMap((row, index) => {
    row.items.sort((a, b) => a.x - b.x);
    if (index % 2 === 1) row.items.reverse();
    return row.items;
  });
}

async function runPresentationWashPass(path, tool, brushRadius) {
  if (!path.length) return;
  if (tool === "water") gameAudio.startWaterFlow();

  try {
    const applyAt = async (mesh, point, normal) => {
      if (presentationDirector.cancelled) return;
      const worldPoint = point.clone().applyMatrix4(carModel.matrixWorld);
      const projected = worldPoint.project(camera);
      const rect = renderer.domElement.getBoundingClientRect();
      const x = rect.left + ((projected.x + 1) / 2) * rect.width;
      const y = rect.top + ((1 - projected.y) / 2) * rect.height;
      await presentationDirector.point(x, y, 22);
      if (tool !== "water") gameAudio.playTool(tool);
      surfaceEffects.applyToolAtPoint(mesh, point, normal, tool, brushRadius);
      updateMission(surfaceEffects.getProgress());
    };

    const first = path[0].mark;
    await applyAt(first.mesh, first.position, first.normal);
    for (let index = 1; index < path.length; index++) {
      if (presentationDirector.cancelled) return;
      const previous = path[index - 1].mark;
      const current = path[index].mark;
      if (previous.mesh !== current.mesh) {
        await applyAt(current.mesh, current.position, current.normal);
        continue;
      }

      const distance = previous.position.distanceTo(current.position);
      const spacing = Math.max(0.08, brushRadius * 0.32);
      const steps = Math.max(1, Math.ceil(distance / spacing));
      for (let step = 1; step <= steps; step++) {
        const t = step / steps;
        const point = previous.position.clone().lerp(current.position, t);
        const normal = previous.normal.clone().lerp(current.normal, t).normalize();
        await applyAt(current.mesh, point, normal);
      }
    }
  } finally {
    if (tool === "water") gameAudio.stopWaterFlow();
  }
}

async function presentWash() {
  if (activeScene !== "wash" || !surfaceEffects) throw new Error("A lavagem não está ativa.");
  // Mantém a região frontal escolhida pelo roteiro, mas percorre suas amostras
  // em faixas contínuas para evitar marcas circulares isoladas e áreas sem cobertura.
  const marksByMesh = new Map();
  for (const mark of surfaceEffects.dirtMarks) {
    const group = marksByMesh.get(mark.mesh) || [];
    group.push(mark);
    marksByMesh.set(mark.mesh, group);
  }
  const marks = [...marksByMesh.values()].sort((a, b) => b.length - a.length)[0] || [];
  if (!marks.length) throw new Error("Não foi encontrada uma região de lataria para demonstrar a lavagem.");
  surfaceEffects.dirtMarks = marks;
  surfaceEffects.totalDirt = marks.length;
  surfaceEffects.cleanedDirt = 0;
  updateMission(surfaceEffects.getProgress());

  const path = buildPresentationWashPath(marks);
  const toolIcons = { water: "bucket", soap: "soap", sponge: "sponge", cloth: "cloth" };
  const passes = [
    { tool: "water", radius: 0.72 },
    { tool: "soap", radius: 0.9 },
    { tool: "sponge", radius: 0.9 },
    { tool: "water", radius: 0.72 },
    { tool: "water", radius: 0.72 },
  ];

  for (const pass of passes) {
    if (presentationDirector.cancelled) return;
    const button = hud.querySelector('[data-tool="' + pass.tool + '"]');
    if (button) await presentationDirector.click(button, 450);
    presentationCursor.innerHTML = '<img src="./images/icons/' + toolIcons[pass.tool] + '.svg" alt="">';
    await runPresentationWashPass(path, pass.tool, pass.radius);
    await presentationDirector.wait(700);
  }

  updateMission(surfaceEffects.getProgress());
  const clothButton = hud.querySelector('[data-tool="cloth"]');
  if (clothButton && !clothButton.classList.contains("locked")) {
    await presentationDirector.click(clothButton, 450);
    presentationCursor.innerHTML = '<img src="./images/icons/cloth.svg" alt="">';
    await runPresentationWashPass(path, "cloth", 0.9);
  }
  surfaceEffects.clearDemoWashResidue();
  presentationCursor.innerHTML = "<span></span>";
  updateMission(surfaceEffects.getProgress());
  if (surfaceEffects.getProgress().remaining === 0 && surfaceEffects.getFoamCount() === 0) await finishMission();
  else throw new Error("A lavagem demonstrativa não atingiu 100% de limpeza.");
}

async function rotateCarForPresentation(duration = 8000) {
  const startRotation = carPivot.rotation.y;
  const startTime = performance.now();

  await new Promise((resolve) => {
    const rotateFrame = (now) => {
      if (presentationDirector.cancelled) {
        resolve();
        return;
      }

      const progress = Math.min(1, (now - startTime) / duration);
      carPivot.rotation.y = startRotation + Math.PI * 2 * progress;
      platform.rotation.y = carPivot.rotation.y;

      if (progress < 1) requestAnimationFrame(rotateFrame);
      else resolve();
    };

    requestAnimationFrame(rotateFrame);
  });

  if (!presentationDirector.cancelled) {
    await presentationDirector.click("#reset-car", 550);
  }
}

async function runPresentationDemo() {
  if (presentationDirector.running) return;
  gameAudio.start();
  presentationDirector.running = true;
  presentationDirector.cancelled = false;
  presentationStartButton.disabled = true;
  presentationStartButton.textContent = "APRESENTAÇÃO EM ANDAMENTO…";
  presentationCursor.hidden = false;
  try {
    await waitForPresentationAssets();
    await presentationDirector.click('[data-menu-action="instructions"]', 2200);
    await presentationDirector.click(".menu-info-close", 450);
    await presentationDirector.click('[data-menu-action="achievements"]', 2200);
    await presentationDirector.click(".menu-info-close", 450);
    await presentationDirector.click('[data-menu-action="shop"]', 2400);
    for (const upgrade of ["drying-cloth", "professional-brush", "pressure-washer", "second-bay", "support-team", "business-expansion"]) {
      const buy = career.shopItems.querySelector('[data-buy-upgrade="' + upgrade + '"]');
      if (buy && !buy.disabled) {
        await presentationDirector.click(buy, 850);
        await presentationDirector.click(".purchase-toast-close", 300);
      }
    }
    await presentationDirector.click(".shop-close", 600);
    for (const toolName of ["brush", "pressure"]) {
      const toolButton = hud.querySelector('[data-tool="' + toolName + '"]');
      if (toolButton) {
        await presentationDirector.moveTo(toolButton, { pulse: true });
        await presentationDirector.wait(900);
      }
    }

    await presentDialogue({ decline: true });
    carPivot.rotation.y = 0;
    platform.rotation.y = 0;
    await rotateCarForPresentation();
    await presentWash();
    await presentationDirector.click("#claim-reward", 1500);
    await presentationDirector.wait(1400);
    await presentationDirector.click("#next-wash", 2700);
    for (let i = 0; i < currentCustomer.lines.length - 1; i++) await presentationDirector.click(dialogueNextButton, 850);
    await presentationDirector.click(acceptServiceButton, 1600);
    await presentWash();
    await presentationDirector.click("#claim-reward", 1500);
    await presentationDirector.wait(1600);
    await presentationDirector.click("#return-to-menu", 1500);
    await presentationDirector.click('[data-menu-action="achievements"]', 2200);
    await presentationDirector.click(".menu-info-close", 500);
    await presentationDirector.click('[data-menu-action="shop"]', 2400);
    await presentationDirector.wait(3500);
    await presentationDirector.click(".shop-close", 500);
    setMessage("Demonstração concluída. O jogo está pronto para uma nova partida.");
  } catch (error) {
    console.error("[CarWash Presentation] Falha na demonstração:", error);
    setMessage("A demonstração foi interrompida: " + error.message);
  } finally {
    presentationDirector.running = false;
    presentationCursor.classList.remove("is-pulsing", "is-moving");
    presentationCursor.innerHTML = "<span></span>";
    presentationCursor.hidden = true;
    presentationStartButton.disabled = false;
    presentationStartButton.textContent = "▶ REINICIAR MODO APRESENTAÇÃO";
  }
}
presentationStartButton?.addEventListener("click", runPresentationDemo);

// Centralizar o carro
hud.querySelector("#reset-car").addEventListener("click", () => {
  carPivot.rotation.set(0, 0, 0);
  platform.rotation.y = 0;
});

// Redimensionamento
function resize() {
  const width = root.clientWidth;
  const height = root.clientHeight;

  if (!width || !height) return;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}

const resizeObserver = new ResizeObserver(resize);
resizeObserver.observe(root);
window.addEventListener("resize", resize);
resize();

function animate() {
  if (disposed) return;

  animationFrame = requestAnimationFrame(animate);
  surfaceEffects?.update();
  renderer.render(scene, camera);
}

setTool(null);
animate();

// Limpeza de recursos ao sair da página
window.addEventListener("pagehide", () => {
  disposed = true;
  gameAudio.dispose();

  cancelAnimationFrame(animationFrame);
  resizeObserver.disconnect();
  window.removeEventListener("resize", resize);

  surfaceEffects?.dispose();
  sceneManager.dispose();
  renderer.dispose();

  for (const material of Object.values(M)) {
    material.dispose();
  }
});