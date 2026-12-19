export class HUD {
    constructor(game) {
        this.game = game;
        this.el = document.createElement("div");
        this.el.className = "hud hidden";
        this.el.innerHTML = `
      <div class="hud-group">
        <div class="hud-card">
          <small>LEVEL</small>
          <strong id="hud-level">01 <span>/ 50</span></strong>
        </div>
        <div class="hud-card">
          <small>CRYSTALS</small>
          <strong id="hud-crystals">0 <span>/ 0</span></strong>
        </div>
        <div class="hud-card" id="hud-boss-card" style="display:none;">
          <small>BOSS CORES</small>
          <strong id="hud-boss">0 <span>/ 5</span></strong>
        </div>
      </div>
      <div class="hud-group">
        <div class="hud-card">
          <small>HEALTH</small>
          <div class="hearts" id="hud-hearts"></div>
        </div>
        <button class="hud-btn" id="hud-pause" title="Pause">❚❚</button>
      </div>
    `;
        game.uiRoot.appendChild(this.el);
        this.el.querySelector("#hud-pause").addEventListener("click", () => this.game.pause());
    }

    show() { this.el.classList.remove("hidden"); }
    hide() { this.el.classList.add("hidden"); }

    update({ health, maxHealth, crystals, totalCrystals, level, boss, bossCrystals }) {
        this.el.querySelector("#hud-level").innerHTML = `${String(level).padStart(2, "0")} <span>/ 50</span>`;
        this.el.querySelector("#hud-crystals").innerHTML = `${crystals} <span>/ ${totalCrystals}</span>`;
        const hearts = [];
        for (let i = 0; i < maxHealth; i++) {
            hearts.push(`<span class="${i < health ? "heart-full" : "heart-empty"}">♥</span>`);
        }
        this.el.querySelector("#hud-hearts").innerHTML = hearts.join("");
        const bossCard = this.el.querySelector("#hud-boss-card");
        if (boss) {
            bossCard.style.display = "";
            this.el.querySelector("#hud-boss").innerHTML = `${bossCrystals} <span>/ 5</span>`;
        } else {
            bossCard.style.display = "none";
        }
    }
}