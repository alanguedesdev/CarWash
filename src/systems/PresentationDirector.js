/**
 * Orquestrador da demonstração automática.
 * Não altera a lógica do jogo: aciona os mesmos elementos e callbacks da interface.
 */
export default class PresentationDirector {
  constructor({ root, cursor, speed = 1 } = {}) {
    this.root = root;
    this.cursor = cursor;
    this.speed = Math.max(0.25, Number(speed) || 1);
    this.cancelled = false;
    this.running = false;
  }

  wait(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, ms * this.speed));
  }

  async moveTo(element, { pulse = false } = {}) {
    if (!element || !this.cursor) return false;
    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    this.cursor.innerHTML = "<span></span>";
    this.cursor.classList.add("is-moving");
    this.cursor.style.left = `${x}px`;
    this.cursor.style.top = `${y}px`;
    this.cursor.classList.toggle("is-pulsing", pulse);
    await this.wait(520);
    this.cursor.classList.remove("is-moving");
    return true;
  }

  async click(target, pause = 700) {
    const element = typeof target === "string" ? this.root?.querySelector(target) : target;
    if (!element || element.disabled || element.hidden) return false;
    await this.moveTo(element, { pulse: true });
    if (this.cancelled) return false;
    element.click();
    await this.wait(pause);
    this.cursor.classList.remove("is-pulsing");
    return true;
  }

  async point(x, y, pause = 85) {
    if (!this.cursor) return;
    this.cursor.classList.remove("is-moving");
    this.cursor.style.left = `${x}px`;
    this.cursor.style.top = `${y}px`;
    this.cursor.classList.add("is-pulsing");
    await this.wait(pause);
    this.cursor.classList.remove("is-pulsing");
  }

  async run(steps) {
    if (this.running) return false;
    this.running = true;
    this.cancelled = false;
    try {
      for (const step of steps) {
        if (this.cancelled) break;
        await step();
      }
      return !this.cancelled;
    } finally {
      this.running = false;
      this.cursor?.classList.remove("is-pulsing");
    }
  }

  cancel() {
    this.cancelled = true;
  }
}
