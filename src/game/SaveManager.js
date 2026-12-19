const KEY = "echo-world-save-v2";

export class SaveManager {
    constructor() { this.data = this.load(); }

    load() {
        try {
            const raw = localStorage.getItem(KEY);
            if (!raw) return this.defaults();
            const parsed = JSON.parse(raw);
            return { ...this.defaults(), ...parsed };
        } catch { return this.defaults(); }
    }

    defaults() {
        return {
            unlockedLevel: 1,
            bestScores: {},
            volume: 0.5,
            muted: false,
            quality: "auto"
        };
    }

    save() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch { } }

    unlockLevel(n) {
        if (n > this.data.unlockedLevel) {
            this.data.unlockedLevel = Math.min(50, n);
            this.save();
        }
    }

    completeLevel(levelNumber, result) {
        const key = String(levelNumber);
        const prev = this.data.bestScores[key];
        if (!prev || result.score > prev.score) {
            this.data.bestScores[key] = result;
            this.save();
        }
        this.unlockLevel(levelNumber + 1);
    }

    getLevelResult(n) { return this.data.bestScores[String(n)] || null; }
    isUnlocked(n) { return n <= this.data.unlockedLevel; }
    setVolume(v) { this.data.volume = v; this.save(); }
    setMuted(m) { this.data.muted = m; this.save(); }
    getVolume() { return this.data.volume; }
    isMuted() { return this.data.muted; }
    setQuality(q) { this.data.quality = q; this.save(); }
    getQuality() { return this.data.quality || "auto"; }
}