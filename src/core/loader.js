// Step-based loading screen. Each step may be sync or async and may report sub-progress (0..1).
export class Loader {
  constructor(root, bar, txt) { this.root = root; this.bar = bar; this.txt = txt; }
  set(p, t) { if (this.bar) this.bar.style.width = Math.round(p * 100) + '%'; if (this.txt && t) this.txt.textContent = t; }
  async run(steps) {
    for (let i = 0; i < steps.length; i++) {
      this.set(i / steps.length, steps[i][0] + '...');
      await new Promise((r) => setTimeout(r, 16)); // let the browser paint the bar
      try { await steps[i][1]((p) => this.set((i + p) / steps.length)); }
      catch (e) { e.message = '[' + steps[i][0] + '] ' + e.message; throw e; }
    }
    this.set(1, 'Ready');
    if (this.root) this.root.style.display = 'none';
  }
}
