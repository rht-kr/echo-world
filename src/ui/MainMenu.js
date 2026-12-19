export class MainMenu {
    constructor(game) {
        this.game = game;
        this.el = document.createElement("div");
        this.el.className = "screen hidden";
        this.renderMain();
        game.uiRoot.appendChild(this.el);
    }

    renderMain() {
        this.el.innerHTML = `
      <div class="logo">ECHO WORLD</div>
      <div class="subtitle">THE LAST DIMENSION</div>
      <button class="btn" id="mm-play">▶ CONTINUE</button>
      <button class="btn secondary" id="mm-worlds">SELECT WORLD</button>
      <button class="btn secondary" id="mm-settings">SETTINGS</button>
      <button class="btn secondary" id="mm-credits">CREDITS</button>
      <div class="disclaimer">Original 3D browser game · 5 worlds · 50 levels</div>
    `;

        this.el.querySelector("#mm-play").addEventListener("click", () => {
            const n = this.game.save.data.unlockedLevel || 1;
            this.game.startLevel(n);
        });
        this.el.querySelector("#mm-worlds").addEventListener("click", () => this.game.showLevelSelect());
        this.el.querySelector("#mm-settings").addEventListener("click", () => this.game.showSettings());
        this.el.querySelector("#mm-credits").addEventListener("click", () => this.showCredits());
    }

    showCredits() {
        this.el.innerHTML = `
      <div class="panel">
        <h2>CREDITS</h2>
        <div class="credits-body">
          <strong>ECHO WORLD — THE LAST DIMENSION</strong><br><br>
          An original 3D browser game<br>
          Built with Three.js + Vite<br>
          50 levels across 5 dimensions<br><br>
          <em>You are the last Echo Guardian.</em><br>
          <em>Collect the cores. Restore the worlds.</em>
        </div>
        <div style="text-align:center; margin-top:20px;">
          <button class="btn secondary small" id="credits-back">← BACK</button>
        </div>
      </div>
    `;
        this.el.querySelector("#credits-back").addEventListener("click", () => this.renderMain());
    }

    show() { this.el.classList.remove("hidden"); }
    hide() { this.el.classList.add("hidden"); }
}