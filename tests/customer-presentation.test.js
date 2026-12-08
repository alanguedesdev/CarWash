import test from "node:test";
import assert from "node:assert/strict";
import { CUSTOMERS } from "../src/data/customers.js";
import { CUSTOMER_AVATARS_BY_GENDER, getCustomerAvatar, setCustomerAvatarImages } from "../src/data/customerPresentation.js";

const MALE_CUSTOMERS = CUSTOMERS.filter((customer) => customer.gender === "male");
const FEMALE_CUSTOMERS = CUSTOMERS.filter((customer) => customer.gender === "female");

test("todos os clientes possuem gênero cadastrado e válido", () => {
  assert.equal(MALE_CUSTOMERS.length + FEMALE_CUSTOMERS.length, CUSTOMERS.length);
  assert.ok(MALE_CUSTOMERS.length > 0);
  assert.ok(FEMALE_CUSTOMERS.length > 0);
  for (const customer of CUSTOMERS) {
    assert.ok(["male", "female"].includes(customer.gender), `gênero inválido: ${customer.id}`);
  }
});

test("clientes masculinos recebem exclusivamente SVGs masculinos", () => {
  for (const customer of MALE_CUSTOMERS) {
    for (const random of [() => 0, () => 0.49, () => 0.5, () => 0.99]) {
      assert.ok(CUSTOMER_AVATARS_BY_GENDER.male.includes(getCustomerAvatar(customer, random)), customer.id);
    }
  }
});

test("clientes femininos recebem exclusivamente SVGs femininos", () => {
  for (const customer of FEMALE_CUSTOMERS) {
    for (const random of [() => 0, () => 0.49, () => 0.5, () => 0.99]) {
      assert.ok(CUSTOMER_AVATARS_BY_GENDER.female.includes(getCustomerAvatar(customer, random)), customer.id);
    }
  }
});

test("a seleção continua aleatória dentro do grupo correto", () => {
  const male = MALE_CUSTOMERS[0];
  const female = FEMALE_CUSTOMERS[0];
  assert.equal(getCustomerAvatar(male, () => 0), CUSTOMER_AVATARS_BY_GENDER.male[0]);
  assert.equal(getCustomerAvatar(male, () => 0.75), CUSTOMER_AVATARS_BY_GENDER.male[1]);
  assert.equal(getCustomerAvatar(female, () => 0), CUSTOMER_AVATARS_BY_GENDER.female[0]);
  assert.equal(getCustomerAvatar(female, () => 0.75), CUSTOMER_AVATARS_BY_GENDER.female[1]);
});

test("cliente sem gênero não recebe avatar arbitrário", () => {
  assert.throws(() => getCustomerAvatar({ id: "sem-genero" }, () => 0), /Gênero inválido/);
});


test("tela de lavagem e diálogo recebem exatamente o mesmo retrato do cliente", () => {
  const missionAvatar = { src: "", alt: "" };
  const dialogueAvatar = { src: "", alt: "" };
  const customer = FEMALE_CUSTOMERS.find((item) => item.id === "patricia");
  const avatarFile = getCustomerAvatar(customer, () => 0.75);
  const avatarUrl = "/characters/" + avatarFile;
  const alt = "Retrato de " + customer.name;

  setCustomerAvatarImages({ mission: missionAvatar, dialogue: dialogueAvatar }, avatarUrl, alt);

  assert.equal(missionAvatar.src, dialogueAvatar.src);
  assert.equal(missionAvatar.src, avatarUrl);
  assert.equal(missionAvatar.alt, alt);
  assert.equal(dialogueAvatar.alt, alt);
});
