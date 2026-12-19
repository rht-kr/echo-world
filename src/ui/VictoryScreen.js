export class VictoryScreen {
    constructor(game) {
        this.game = game;
        this.el = document.createElement("div");
        this.el.className = "screen hidden";
        game.uiRoot.appendChild(this.el);
    }

    showVictory({ levelNumber, stars, score, time, crystalsCollected, totalCrystals }) {
        const starsHtml = [1, 2, 3].map((i) =>
            `<span class="${i <= stars ? "on" : "off"}">★</span>`
        ).join("");

        this.el.innerHTML = `
      <div class="panel">
        <h2>LEVEL COMPLETE</h2>
        <div class="victory-stars">${starsHtml}</div>
        <div class="stat-row"><span>Level</span><span>${levelNumber}</span></div>
        <div class="stat-row"><span>Crystals</span><span>${crystalsCollected} / ${totalCrystals}</span></div>
        <div class="stat-row"><span>Time</span><span>${time}s</span></div>
        <div class="stat-row"><span>Score</span><span>${score}</span></div>
        <div style="text-align:center; margin-top:20px;">
          ${levelNumber < 50
                ? `<button class="btn" id="v-next">NEXT LEVEL →</button>`
                : `<button class="btn" id="v-end">FINISH ADVENTURE</button>`}
          <button class="btn secondary small" id="v-replay">REPLAY</button>
          <button class="btn secondary small" id="v-menu">MENU</button>
        </div>
      </div>
    `;

        const next = this.el.querySelector("#v-next");
        const end = this.el.querySelector("#v-end");
        const replay = this.el.querySelector("#v-replay");
        const menu = this.el.querySelector("#v-menu");

        if (next) next.addEventListener("click", () => this.game.startLevel(levelNumber + 1));
        if (end) end.addEventListener("click", () => this.showFinale());
        replay.addEventListener("click", () => this.game.restartLevel());
        menu.addEventListener("click", () => this.game.showMenu());

        this.el.classList.remove("hidden");
    }

    showFinale() {
        this.el.innerHTML = `
      <div class="panel">
        <h2>THE DIMENSION IS SAVED</h2>
        <div class="credits-body" style="margin:20px 0;">
          <strong>You restored all five dimensions.</strong><br><br>
          The Echo Guardian's journey ends here.<br>
          The worlds shimmer with light once more.<br><br>
          <em>Thank you for playing.</em>
        </div>
        <div style="text-align:center;">
          <button class="btn" id="f-menu">MAIN MENU</button>
        </div>
      </div>
    `;
        this.el.querySelector("#f-menu").addEventListener("click", () => this.game.showMenu());
    }

    showDefeat(levelNumber) {
        this.el.innerHTML = `
      <div class="panel">
        <h2 style="color:#ff4d6a;">DIMENSION LOST</h2>
        <p class="credits-body">The guardian has fallen. Try again.</p>
        <div style="text-align:center; margin-top:20px;">
          <button class="btn" id="d-replay">↻ RESTART LEVEL</button>
          <button class="btn secondary small" id="d-menu">MENU</button>
        </div>
      </div>
    `;
        this.el.querySelector("#d-replay").addEventListener("click", () => this.game.restartLevel());
        this.el.querySelector("#d-menu").addEventListener("click", () => this.game.showMenu());
        this.el.classList.remove("hidden");
    }

    showPause() {
        this.el.innerHTML = `
      <div class="panel">
        <h2>PAUSED</h2>
        <div style="text-align:center; margin-top:16px;">
          <button class="btn" id="p-resume">▶ RESUME</button>
          <button class="btn secondary small" id="p-restart">↻ RESTART</button>
          <button class="btn secondary small" id="p-menu">MENU</button>
        </div>
      </div>
    `;
        this.el.querySelector("#p-resume").addEventListener("click", () => this.game.resume());
        this.el.querySelector("#p-restart").addEventListener("click", () => this.game.restartLevel());
        this.el.querySelector("#p-menu").addEventListener("click", () => this.game.showMenu());
        this.el.classList.remove("hidden");
    }

    hide() {
        this.el.classList.add("hidden");
    }
}