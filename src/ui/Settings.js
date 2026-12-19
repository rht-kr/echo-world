import { QUALITY_PRESETS, detectQuality } from "../game/GraphicsQuality.js";

export class Settings {
    constructor(game) {
        this.game = game;
        this.el = document.createElement("div");
        this.el.className = "screen hidden";
        this.el.innerHTML = `
      <div class="panel">
        <h2>SETTINGS</h2>
        <div class="slider-row">
          <label>VOLUME</label>
          <input type="range" id="set-vol" min="0" max="1" step="0.05" value="0.5" />
        </div>
        <div class="slider-row">
          <label>MUTE</label>
          <input type="checkbox" id="set-mute" />
        </div>
        <div class="slider-row">
          <label>QUALITY</label>
          <select id="set-quality" style="flex:1; padding:8px; background:#0a1e3a; color:#a6d5f0; border:1px solid #2c5c7c; border-radius:6px; font-size:13px;">
            <option value="auto">Auto (detect)</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="ultra">Ultra</option>
          </select>
        </div>
        <div class="slider-row">
          <small id="quality-info" style="color:#7290ae; font-size:11px; letter-spacing:1px;"></small>
        </div>
        <div style="text-align:center; margin-top:16px;">
          <button class="btn secondary small" id="set-back">← BACK</button>
        </div>
      </div>
    `;
        game.uiRoot.appendChild(this.el);

        const vol = this.el.querySelector("#set-vol");
        const mute = this.el.querySelector("#set-mute");
        const quality = this.el.querySelector("#set-quality");

        vol.addEventListener("input", () => {
            const v = parseFloat(vol.value);
            this.game.save.setVolume(v);
            this.game.audio.setVolume(v);
        });

        mute.addEventListener("change", () => {
            this.game.save.setMuted(mute.checked);
            this.game.audio.setMuted(mute.checked);
        });

        quality.addEventListener("change", () => {
            const q = quality.value;
            this.game.applyQuality(q);
            this.updateQualityInfo();
        });

        this.el.querySelector("#set-back").addEventListener("click", () => this.game.showMenu());
    }

    updateQualityInfo() {
        const info = this.el.querySelector("#quality-info");
        const cur = this.game.save.getQuality();
        if (cur === "auto") {
            const detected = detectQuality();
            info.textContent = `Auto-detected: ${QUALITY_PRESETS[detected].label}`;
        } else {
            const q = QUALITY_PRESETS[cur];
            info.textContent = q ? `${q.label} quality active` : "";
        }
    }

    show() {
        const vol = this.el.querySelector("#set-vol");
        const mute = this.el.querySelector("#set-mute");
        const quality = this.el.querySelector("#set-quality");
        vol.value = this.game.save.getVolume();
        mute.checked = this.game.save.isMuted();
        quality.value = this.game.save.getQuality();
        this.updateQualityInfo();
        this.el.classList.remove("hidden");
    }

    hide() { this.el.classList.add("hidden"); }
}