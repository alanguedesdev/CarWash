// Mantém a identidade visual do cliente coerente com o gênero cadastrado.
// Os SVGs são os quatro retratos novos presentes em public/characters/.
export const CUSTOMER_AVATARS_BY_GENDER = Object.freeze({
  male: Object.freeze(["gemini-svg (3).svg", "gemini-svg (1).svg"]),
  female: Object.freeze(["gemini-svg (2).svg", "gemini-svg.svg"]),
});

export function getCustomerAvatar(customer, random = Math.random) {
  const avatars = CUSTOMER_AVATARS_BY_GENDER[customer?.gender];
  if (!avatars) {
    throw new Error(`Gênero inválido ou ausente para o cliente "${customer?.id ?? "desconhecido"}".`);
  }

  const value = random();
  const normalized = Number.isFinite(value) ? Math.min(Math.max(value, 0), 0.999999999) : 0;
  return avatars[Math.floor(normalized * avatars.length)];
}

/** Aplica o mesmo retrato e texto alternativo a todas as representações do cliente. */
export function setCustomerAvatarImages({ mission, dialogue }, src, alt) {
  for (const image of [mission, dialogue]) {
    if (!image) continue;
    image.src = src;
    image.alt = alt;
  }
}
