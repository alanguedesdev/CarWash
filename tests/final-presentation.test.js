import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import SurfaceEffects from "../src/systems/SurfaceEffects.js";
import CareerSystem from "../src/systems/CareerSystem.js";
import { DEMO_PRESENTATION_MODE, prepareDemoCareer } from "../src/config/DemoPresentationPreset.js";

class MemoryStorage {
  constructor() { this.values = new Map(); }
  getItem(key) { return this.values.has(key) ? this.values.get(key) : null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}

beforeEach(() => {
  globalThis.localStorage = new MemoryStorage();
});

test("preset prepara R$ 500, dois serviços e 160 XP sem upgrades comprados", () => {
  assert.equal(DEMO_PRESENTATION_MODE, true);
  prepareDemoCareer();

  const career = JSON.parse(localStorage.getItem("carwash-business-progress-v1"));
  assert.deepEqual(career, {
    balance: 500,
    completedJobs: 2,
    reputation: 5,
    purchasedUpgrades: [],
  });
  assert.equal(career.completedJobs * 80, 160);
});

test("preset preserva o backup original entre recargas", () => {
  const original = {
    balance: 137,
    completedJobs: 4,
    reputation: 4.5,
    purchasedUpgrades: ["professional-brush"],
  };
  localStorage.setItem("carwash-business-progress-v1", JSON.stringify(original));

  prepareDemoCareer();
  const backupKey = "carwash-demo-original-save-v1";
  const firstBackup = localStorage.getItem(backupKey);
  assert.deepEqual(JSON.parse(firstBackup), {
    original: JSON.stringify(original),
  });

  localStorage.setItem("carwash-business-progress-v1", JSON.stringify({ balance: 999 }));
  prepareDemoCareer();

  assert.equal(localStorage.getItem(backupKey), firstBackup);
  assert.equal(JSON.parse(localStorage.getItem("carwash-business-progress-v1")).balance, 500);
});

function createTestVehicle() {
  const model = new THREE.Group();
  const parts = [
    { name: "Body", size: [2.2, 0.65, 0.9], position: [0, 0.65, 0] },
    { name: "Roof", size: [1.1, 0.55, 0.8], position: [0, 1.2, 0] },
    { name: "Rear", size: [0.65, 0.45, 0.85], position: [-1.35, 0.55, 0] },
  ];

  for (const part of parts) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(...part.size),
      new THREE.MeshStandardMaterial({ color: "#397fbd" })
    );
    mesh.name = part.name;
    mesh.position.set(...part.position);
    model.add(mesh);
  }

  model.updateMatrixWorld(true);
  return model;
}

test("nova lavagem inicia 100% suja e distribui sujeira pelas partes do veículo", () => {
  const model = createTestVehicle();
  const effects = new SurfaceEffects();

  try {
    assert.equal(effects.attachModel(model), true);
    assert.equal(effects.demoWashPreset, false);
    assert.equal(effects.surfaces.size, 3);
    assert.ok(effects.totalDirt > 0);
    assert.equal(effects.getProgress().percent, 0);
    assert.equal(effects.getProgress().cleaned, 0);
    assert.equal(effects.getProgress().remaining, effects.totalDirt);

    const affectedParts = new Set(effects.dirtMarks.map((mark) => mark.mesh.name));
    assert.deepEqual([...affectedParts].sort(), ["Body", "Rear", "Roof"]);

    for (const mark of effects.dirtMarks) {
      assert.equal(mark.removed, false);
      assert.equal(mark.wet, false);
      assert.equal(mark.soapy, false);
      assert.equal(mark.scrubbed, false);
      const shader = effects.materials.get(mark.mesh.uuid);
      assert.ok(shader.sample(mark.position, mark.normal).clean < 0.05);
    }
  } finally {
    effects.dispose();
    model.traverse((object) => {
      if (object.isMesh) {
        object.geometry.dispose();
        object.material.dispose();
      }
    });
  }
});

test("amostragem distribui a sujeira pela área real das superfícies laterais", () => {
  const model = createTestVehicle();
  const effects = new SurfaceEffects();

  try {
    assert.equal(effects.attachModel(model), true);
    assert.equal(effects.totalDirt, 90);

    // A face lateral +Z do corpo tem área conhecida de 2,2 x 0,65.
    const body = model.children.find((mesh) => mesh.name === "Body");
    const surface = effects.surfaces.get(body.uuid);
    const lateralArea = effects.calculateMeshSurfaceArea(
      new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.65), new THREE.MeshBasicMaterial()),
      new THREE.Matrix4()
    );
    assert.ok(lateralArea > 1.42 && lateralArea < 1.44);

    const lateralSamples = effects.dirtMarks.filter((mark) =>
      mark.mesh === body && mark.normal.z > 0.99
    ).length;
    const lateralShare = lateralSamples / effects.totalDirt;

    assert.ok(
      lateralShare >= 0.10 && lateralShare <= 0.27,
      `uma face lateral deve receber amostras proporcionais à sua área; recebeu ${lateralSamples}/${effects.totalDirt} (${Math.round(lateralShare * 100)}%)`
    );
    assert.ok(surface.area > 0, "a área física da malha deve ser positiva");
  } finally {
    effects.dispose();
    model.traverse((object) => {
      if (object.isMesh) {
        object.geometry.dispose();
        object.material.dispose();
      }
    });
  }
});

test("sequência água, sabão, bucha e enxágue conclui a limpeza de uma região", () => {
  const model = createTestVehicle();
  const effects = new SurfaceEffects();

  try {
    assert.equal(effects.attachModel(model), true);
    // Usa a progressão determinística das amostras de demonstração para
    // testar a regra da barra sem depender dos limiares visuais do shader.
    effects.demoWashPreset = true;
    const mark = effects.dirtMarks[0];
    const point = mark.position.clone();
    const normal = mark.normal.clone();
    const mesh = mark.mesh;

    effects.applyToolAtPoint(mesh, point, normal, "water", 0.62);
    assert.equal(mark.wet, true, "água deve molhar a região");

    effects.applyToolAtPoint(mesh, point, normal, "soap", 0.62);
    assert.equal(mark.soapy, true, "sabão deve aderir após molhar");

    effects.applyToolAtPoint(mesh, point, normal, "sponge", 0.62);
    assert.equal(mark.scrubbed, true, "bucha deve esfregar após sabão");

    effects.applyToolAtPoint(mesh, point, normal, "water", 0.62);
    assert.equal(mark.removed, true, "enxágue deve finalizar a sujeira esfregada");
    assert.ok(effects.getProgress().cleaned > 0);
  } finally {
    effects.dispose();
    model.traverse((object) => {
      if (object.isMesh) {
        object.geometry.dispose();
        object.material.dispose();
      }
    });
  }
});


test("loja libera a escova com 160 XP e a lavadora após alcançar 250 XP", () => {
  const career = Object.create(CareerSystem.prototype);
  career.stats = {
    balance: 500,
    completedJobs: 2,
    reputation: 5,
    purchasedUpgrades: [],
  };
  career.currency = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 2,
  });
  career.save = () => {};
  career.render = () => {};
  career.renderShop = () => {};
  career.onUpgradeChange = () => {};

  assert.equal(career.getLevel().xp, 160);
  const cloth = career.purchaseUpgrade("drying-cloth");
  assert.equal(cloth.ok, true);
  assert.equal(career.stats.balance, 450);
  assert.deepEqual(career.stats.purchasedUpgrades, ["drying-cloth"]);
  assert.equal(career.getUpgradeBonuses().dryingClothUnlocked, true);

  const brush = career.purchaseUpgrade("professional-brush");
  assert.equal(brush.ok, true);
  assert.equal(career.stats.balance, 330);
  assert.deepEqual(career.stats.purchasedUpgrades, ["drying-cloth", "professional-brush"]);
  assert.equal(career.getUpgradeBonuses().cleaningRadiusMultiplier, 1.3);

  const pressureTooEarly = career.purchaseUpgrade("pressure-washer");
  assert.equal(pressureTooEarly.ok, false);
  assert.match(pressureTooEarly.message, /250 XP/);

  career.stats.completedJobs = 4; // 4 serviços = 320 XP.
  const pressure = career.purchaseUpgrade("pressure-washer");
  assert.equal(pressure.ok, true);
  assert.equal(career.stats.balance, 80);
  assert.equal(career.getUpgradeBonuses().rinseRadiusMultiplier, 1.3);
});


test("porcentagem contabiliza a sujeira removida sem exigir flanela", () => {
  const model = createTestVehicle();
  const progressUpdates = [];
  const effects = new SurfaceEffects({ onProgress: (progress) => progressUpdates.push(progress) });

  try {
    assert.equal(effects.attachModel(model), true);
    const mark = effects.dirtMarks[0];
    const point = mark.position.clone();
    const normal = mark.normal.clone();
    const mesh = mark.mesh;
    const hit = {
      object: mesh,
      point: mesh.localToWorld(point.clone()),
      face: { normal: normal.clone() },
    };

    const initial = effects.getProgress();
    assert.equal(initial.percent, 0);

    effects.applyTool(hit, "water");
    effects.applyTool(hit, "soap");
    effects.applyTool(hit, "sponge");
    effects.applyTool(hit, "water");

    const afterRinse = effects.getProgress();
    assert.ok(afterRinse.cleaned > 0, "a sujeira removida deve ser contabilizada sem secagem");
    assert.ok(afterRinse.percent > 0, "a porcentagem deve aumentar após remover sujeira");
    assert.equal(afterRinse.percent, Math.round(afterRinse.cleaned / afterRinse.total * 100));

    const progressBeforeCloth = afterRinse.percent;
    effects.applyTool(hit, "cloth");
    assert.equal(effects.getProgress().percent, progressBeforeCloth, "a flanela não altera a porcentagem");

    assert.ok(progressUpdates.some((progress) => progress.percent > 0), "a interface deve receber atualização quando a sujeira for removida");
  } finally {
    effects.dispose();
    model.traverse((object) => {
      if (object.isMesh) {
        object.geometry.dispose();
        object.material.dispose();
      }
    });
  }
});
