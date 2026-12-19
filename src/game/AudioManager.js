export class AudioManager {
    constructor(saveManager) {
        this.save = saveManager;
        this.ctx = null;
        this.master = null;
        this.initialized = false;
        this.musicPlaying = false;
        this.musicGain = null;
        this._musicTimer = null;
        this._musicStep = 0;
    }

    init() {
        if (this.initialized) return;
        try {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            this.ctx = new Ctx();
            this.master = this.ctx.createGain();
            this.master.gain.value = this.save.isMuted() ? 0 : this.save.getVolume();
            this.master.connect(this.ctx.destination);
            this.initialized = true;
            this.startMusic();
        } catch (e) { console.warn("Audio init failed", e); }
    }

    resume() { if (this.ctx && this.ctx.state === "suspended") this.ctx.resume(); }
    setVolume(v) { if (this.master) this.master.gain.value = this.save.isMuted() ? 0 : v; }
    setMuted(m) { if (this.master) this.master.gain.value = m ? 0 : this.save.getVolume(); }

    startMusic() {
        if (!this.ctx || this.musicPlaying) return;
        this.musicPlaying = true;
        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = 0.12;
        this.musicGain.connect(this.master);
        this._musicStep = 0;
        this._scheduleMusic();
    }

    _scheduleMusic() {
        if (!this.musicPlaying || !this.ctx) return;
        const now = this.ctx.currentTime;
        const chords = [
            [220, 261.63, 329.63],
            [174.61, 220, 261.63],
            [196, 246.94, 293.66],
            [261.63, 329.63, 392],
        ];
        const chord = chords[this._musicStep % 4];
        chord.forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = i === 0 ? "triangle" : "sine";
            osc.frequency.value = freq;
            g.gain.setValueAtTime(0.001, now);
            g.gain.linearRampToValueAtTime(0.4, now + 0.4);
            g.gain.setValueAtTime(0.4, now + 2.6);
            g.gain.linearRampToValueAtTime(0.001, now + 3.2);
            osc.connect(g).connect(this.musicGain);
            osc.start(now);
            osc.stop(now + 3.3);
        });
        const arp = chord[Math.floor(Math.random() * 3)] * 2;
        const arpOsc = this.ctx.createOscillator();
        const arpGain = this.ctx.createGain();
        arpOsc.type = "sine";
        arpOsc.frequency.value = arp;
        arpGain.gain.setValueAtTime(0.001, now + 1.4);
        arpGain.gain.linearRampToValueAtTime(0.15, now + 1.6);
        arpGain.gain.linearRampToValueAtTime(0.001, now + 2.8);
        arpOsc.connect(arpGain).connect(this.musicGain);
        arpOsc.start(now + 1.4);
        arpOsc.stop(now + 2.9);
        this._musicStep++;
        this._musicTimer = setTimeout(() => this._scheduleMusic(), 3200);
    }

    stopMusic() {
        this.musicPlaying = false;
        if (this._musicTimer) clearTimeout(this._musicTimer);
    }

    tone(freq, duration, type = "sine", gain = 0.2, endFreq = null) {
        if (!this.ctx || !this.master) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(endFreq, t + duration);
        g.gain.setValueAtTime(gain, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + duration);
        osc.connect(g).connect(this.master);
        osc.start(t);
        osc.stop(t + duration);
    }

    jump() { this.tone(400, 0.15, "square", 0.15, 800); }
    doubleJump() { this.tone(600, 0.1, "square", 0.18, 1100); setTimeout(() => this.tone(900, 0.12, "triangle", 0.15, 1400), 40); }
    dash() { this.tone(300, 0.12, "sawtooth", 0.2, 900); }
    collect() { this.tone(880, 0.1, "sine", 0.25); setTimeout(() => this.tone(1320, 0.15, "sine", 0.2), 60); }
    checkpoint() { this.tone(523, 0.12, "triangle", 0.2); setTimeout(() => this.tone(784, 0.2, "triangle", 0.2), 100); }
    hurt() { this.tone(200, 0.25, "sawtooth", 0.3, 60); }
    victory() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, 0.2, "triangle", 0.3), i * 100)); }
    defeat() { [400, 300, 200].forEach((f, i) => setTimeout(() => this.tone(f, 0.25, "sawtooth", 0.25), i * 120)); }
}