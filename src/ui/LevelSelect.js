import { WORLDS } from "../worlds/index.js";

export class LevelSelect {
    constructor(game) {
        this.game = game;
        this.el = document.createElement("div");
        this.el.className = "screen hidden";
        this.el.innerHTML = `
      <div class="panel" style="max-width:900px;">
        <h2>SELECT LEVEL</h2>
        <div class="scroll-wrap">
          <div class="world-grid" id="world-grid"></div>
        </div>
        <div style="text-align:center; margin-top:16px;">
          <button class="btn secondary small" id="ls-back">← BACK</button>
        </div>
      </div>
    `;
        game.uiRoot.appendChild(this.el);
        this.el.querySelector("#ls-back").addEventListener("click", () => this.game.showMenu());
        this.render();
    }

    render() {
        const grid = this.el.querySelector("#world-grid");
        grid.innerHTML = "";
        const save = this.game.save;
        WORLDS.forEach((world, wi) => {
            const tab = document.createElement("div");
            tab.className = "world-tab";
            const first = wi * 10 + 1;
            const last = wi * 10 + 10;
            tab.innerHTML = `<h3>${world.name}</h3><div class="level-buttons"></div>`;
            const btnWrap = tab.querySelector(".level-buttons");
            for (let n = first; n <= last; n++) {
                const isBoss = n % 10 === 0;
                const unlocked = save.isUnlocked(n);
                const result = save.getLevelResult(n);
                const btn = document.createElement("button");
                btn.className = "level-btn" + (isBoss ? " boss" : "");
                btn.disabled = !unlocked;
                const stars = result ? "★".repeat(result.stars) + "☆".repeat(3 - result.stars) : "";
                btn.innerHTML = `${n}${isBoss ? "<br>☠" : ""}${stars ? `<div class="stars">${stars}</div>` : ""}`;
                btn.addEventListener("click", () => this.game.startLevel(n));
                btnWrap.appendChild(btn);
            }
            grid.appendChild(tab);
        });
    }

    show() { this.render(); this.el.classList.remove("hidden"); }
    hide() { this.el.classList.add("hidden"); }
}