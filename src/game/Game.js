import * as THREE from "three";
import { SaveManager } from "./SaveManager.js";
import { AudioManager } from "./AudioManager.js";
import { Controls } from "./Controls.js";
import { Camera } from "./Camera.js";
import { Player } from "./Player.js";
import { Physics } from "./Physics.js";
import { LevelManager } from "./LevelManager.js";
import { WorldManager } from "./WorldManager.js";
import { detectQuality, getQuality } from "./GraphicsQuality.js";
import { setTextureAnisotropy } from "./Textures.js";
import { MainMenu } from "../ui/MainMenu.js";
import { HUD } from "../ui/HUD.js";
import { LevelSelect } from "../ui/LevelSelect.js";
import { Settings } from "../ui/Settings.js";
import { VictoryScreen } from "../ui/VictoryScreen.js";

export class Game {
    constructor({ canvasRoot, uiRoot }) {
        this.canvasRoot = canvasRoot;
        this.uiRoot = uiRoot;
        this.save = new SaveManager();
        this.audio = new AudioManager(this.save);
        this.controls = new Controls(canvasRoot, uiRoot);
        this.camera = new Camera();
        this.levelManager = new LevelManager(null);
        this.worldManager = null;
        this.scene = null;
        this.renderer = null;
        this.player = null;
        this.physics = null;
        this.state = "menu";
        this.currentLevel = 1;
        this.levelTime = 0;
        this.score = 0;
        this.health = 3;
        this.maxHealth = 3;
        this.clock = new THREE.Clock();
        this.running = false;
        this.ui = {};

        this.qualityName = this.save.getQuality();
        if (this.qualityName === "auto") this.qualityName = detectQuality();
        this.quality = getQuality(this.qualityName);
        setTextureAnisotropy(this.quality.anisotropy);
        document.body.dataset.quality = this.qualityName;
    }

    boot() {
        this.initRenderer();
        this.initScene();
        this.initUI();
        this.loop();
        this.showMenu();
    }

    initRenderer() {
        const q = this.quality;
        this.renderer = new THREE.WebGLRenderer({
            antialias: q.antialias,
            powerPreference: "high-performance"
        });
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, q.pixelRatio));
        this.renderer.setSize(window.innerWidth, window.innerHeight);

        if (q.toneMapping) {
            this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
            this.renderer.toneMappingExposure = q.toneExposure;
        }

        if (q.shadows) {
            this.renderer.shadowMap.enabled = true;
            this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        }

        this.canvasRoot.appendChild(this.renderer.domElement);
        window.addEventListener("resize", () => {
            const w = window.innerWidth, h = window.innerHeight;
            this.renderer.setSize(w, h);
            this.camera.resize(w, h);
        });
    }

    initScene() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x030610);
        this.worldManager = new WorldManager(this.scene);
        this.worldManager.setQuality(this.quality);
        this.levelManager = new LevelManager(this.scene);
        this.levelManager.setQuality(this.quality);
        this.camera.resize(window.innerWidth, window.innerHeight);
    }

    initUI() {
        this.ui.menu = new MainMenu(this);
        this.ui.hud = new HUD(this);
        this.ui.levelSelect = new LevelSelect(this);
        this.ui.settings = new Settings(this);
        this.ui.victory = new VictoryScreen(this);
        this.ui.mobile = this.buildMobileControls();

        const vignette = document.createElement("div");
        vignette.id = "cinematic-vignette";
        this.uiRoot.appendChild(vignette);
    }

    buildMobileControls() {
        const wrap = document.createElement("div");
        wrap.id = "mobile-controls";
        wrap.innerHTML = `
      <div id="joystick-zone">
        <div class="joystick-base"></div>
        <div class="joystick-knob"></div>
      </div>
      <div id="action-buttons">
        <button class="action-btn run" id="btn-run"><span class="icon">⏩</span>RUN</button>
        <button class="action-btn jump" id="btn-jump"><span class="icon">↑</span>JUMP</button>
      </div>
    `;
        this.uiRoot.appendChild(wrap);
        const joyZone = wrap.querySelector("#joystick-zone");
        const joyKnob = wrap.querySelector(".joystick-knob");
        const jumpBtn = wrap.querySelector("#btn-jump");
        const runBtn = wrap.querySelector("#btn-run");
        this.controls.attachMobileElements({ joystickZone: joyZone, joystickKnob: joyKnob, jumpBtn, runBtn });
        return wrap;
    }

    showMobileControls(show) {
        if (show) this.ui.mobile.classList.add("active");
        else this.ui.mobile.classList.remove("active");
    }

    hideAllScreens() {
        this.ui.menu.hide();
        this.ui.levelSelect.hide();
        this.ui.settings.hide();
        this.ui.victory.hide();
        this.ui.hud.hide();
    }

    showMenu() {
        this.state = "menu";
        this.hideAllScreens();
        this.showMobileControls(false);
        this.ui.menu.show();
        if (!this.player) this.setupIdleScene();
    }

    setupIdleScene() {
        this.worldManager.apply({
            id: 0,
            bg: 0x0a1a3a, fog: 0x0a1a3a, fogNear: 30, fogFar: 100,
            accent: 0x21c9ff, ambientColor: 0x88ccff, ambientIntensity: 1.2,
            sunColor: 0xffffff, sunIntensity: 2.5
        });
    }

    showLevelSelect() {
        this.hideAllScreens();
        this.ui.levelSelect.show();
    }

    showSettings() {
        this.hideAllScreens();
        this.ui.settings.show();
    }

    startLevel(n) {
        if (!n || n < 1 || n > 50) n = 1;
        this.currentLevel = n;
        this.audio.init();
        this.audio.resume();

        const lvl = this.levelManager.build(n);
        this.worldManager.apply(this.levelManager.worldConfig);
        this.physics = new Physics(this.levelManager.worldConfig);

        if (this.player) this.scene.remove(this.player.group);
        this.player = new Player(this.scene, { glbPath: "/assets/character.glb" });
        this.player.position.copy(lvl.startPos);
        this.player.velocity.set(0, 0, 0);

        this.levelTime = 0;
        this.score = 0;
        this.health = this.maxHealth;
        this.controls.reset();
        this.controls.yaw = 0;

        this.hideAllScreens();
        this.ui.hud.show();
        this.showMobileControls(true);
        this.state = "playing";
    }

    pause() {
        if (this.state !== "playing") return;
        this.state = "paused";
        this.ui.victory.showPause();
    }

    resume() {
        if (this.state !== "paused") return;
        this.state = "playing";
        this.ui.victory.hide();
    }

    restartLevel() { this.startLevel(this.currentLevel); }

    respawn() {
        const cp = this.levelManager.lastCheckpoint;
        this.player.position.set(cp.x, cp.y, cp.z);
        this.player.velocity.set(0, 0, 0);
        this.takeDamage(1, true);
    }

    takeDamage(amount, silent = false) {
        if (this.player.hurtCooldown > 0) return;
        this.health -= amount;
        this.player.hurtCooldown = 1.2;
        this.player.setState("hurt");
        if (!silent) this.audio.hurt();
        if (this.health <= 0) {
            this.health = 0;
            this.levelFailed();
        }
    }

    levelFailed() {
        this.state = "defeat";
        this.audio.defeat();
        this.ui.hud.hide();
        this.showMobileControls(false);
        this.ui.victory.showDefeat(this.currentLevel);
    }

    levelComplete() {
        this.state = "victory";
        this.player.setState("victory");
        this.audio.victory();

        const lvl = this.levelManager;
        const totalCrystals = lvl.totalCrystals;
        const collected = lvl.collectedCrystals;
        const collectedRatio = totalCrystals > 0 ? collected / totalCrystals : 1;
        let stars = 1;
        if (collectedRatio >= 0.7) stars = 2;
        if (collectedRatio >= 0.95 && this.health === this.maxHealth) stars = 3;
        const timeBonus = Math.max(0, 60 - this.levelTime);
        const score = Math.round(collected * 100 + stars * 500 + timeBonus * 10);

        this.save.completeLevel(this.currentLevel, { stars, score, time: Math.round(this.levelTime) });
        this.ui.hud.hide();
        this.showMobileControls(false);
        this.ui.victory.showVictory({
            levelNumber: this.currentLevel, stars, score,
            time: Math.round(this.levelTime),
            crystalsCollected: collected, totalCrystals
        });
    }

    loop() {
        if (!this.running) {
            this.running = true;
            const tick = () => {
                this.update();
                this.render();
                requestAnimationFrame(tick);
            };
            tick();
        }
    }

    update() {
        const dt = Math.min(this.clock.getDelta(), 0.05);
        const yawDelta = this.controls.consumeYawDelta();
        this.controls.yaw += yawDelta;

        if (this.state === "playing" && this.player && this.physics) {
            this.levelTime += dt;

            const move = this.controls.getMoveVector();
            const running = this.controls.isRunning();
            const speed = running ? 12 : 7;

            const forwardX = -Math.sin(this.controls.yaw);
            const forwardZ = -Math.cos(this.controls.yaw);
            const rightX = Math.cos(this.controls.yaw);
            const rightZ = -Math.sin(this.controls.yaw);

            let vx = 0, vz = 0;
            if (move.z !== 0) { vx += forwardX * -move.z; vz += forwardZ * -move.z; }
            if (move.x !== 0) { vx += rightX * move.x; vz += rightZ * move.x; }
            const mag = Math.hypot(vx, vz);
            if (mag > 1) { vx /= mag; vz /= mag; }

            this.player.velocity.x = vx * speed;
            this.player.velocity.z = vz * speed;

            if (this.controls.consumeJump()) {
                if (this.physics.jump(this.player)) {
                    this.audio.jump();
                    this.player.onJump();
                }
            }

            const result = this.physics.update(this.player, this.levelManager.platforms, dt, this.controls.jumpHeld);

            if (result.landed) {
                this.player.onLand();
                this.camera.shake(0.15);
            }
            if (result.fell) this.respawn();

            if (mag > 0.1) {
                const targetAngle = Math.atan2(vx, vz);
                let diff = targetAngle - this.player.group.rotation.y;
                while (diff > Math.PI) diff -= Math.PI * 2;
                while (diff < -Math.PI) diff += Math.PI * 2;
                this.player.group.rotation.y += diff * Math.min(1, dt * 12);
            }

            if (!this.player.grounded) this.player.setState("jump");
            else if (mag > 0.1) this.player.setState(running ? "run" : "walk");
            else this.player.setState("idle");

            this.levelManager.update(dt, this.player, this.levelTime);
            if (this.worldManager.update) this.worldManager.update(dt, this.levelTime);

            this.levelManager.checkCollisions(this.player, {
                onCrystal: (c) => {
                    this.score += c.isBossCrystal ? 200 : 100;
                    this.audio.collect();
                },
                onCheckpoint: () => this.audio.checkpoint(),
                onHazard: () => this.takeDamage(1),
                onEnemyKilled: () => {
                    this.score += 150;
                    this.audio.collect();
                    this.camera.shake(0.2);
                },
                onEnemyHit: () => this.takeDamage(1),
                onBossStomp: (boss) => {
                    this.levelManager.damageBoss(1);
                    this.audio.collect();
                    this.camera.shake(0.4);
                    this.score += 500;
                },
                onBossHit: () => this.takeDamage(1),
                onBossProjectile: () => this.takeDamage(1),
                onGoal: () => this.levelComplete()
            });

            this.camera.update(this.player.position, this.controls.yaw, this.controls.pitch, dt);
            this.player.update(dt);

            this.ui.hud.update({
                health: this.health,
                maxHealth: this.maxHealth,
                crystals: this.levelManager.collectedCrystals,
                totalCrystals: this.levelManager.totalCrystals,
                level: this.currentLevel,
                boss: this.levelManager.boss,
                bossCrystals: this.levelManager.collectedBossCrystals()
            });
        } else if (this.state === "victory" && this.player) {
            this.player.update(dt);
            this.camera.update(this.player.position, this.controls.yaw, this.controls.pitch, dt);
        }
    }

    render() {
        if (this.renderer && this.scene && this.camera.camera) {
            this.renderer.render(this.scene, this.camera.camera);
        }
    }

    applyQuality(name) {
        this.qualityName = name === "auto" ? detectQuality() : name;
        this.quality = getQuality(this.qualityName);
        setTextureAnisotropy(this.quality.anisotropy);
        this.save.setQuality(name);
        document.body.dataset.quality = this.qualityName;

        if (this.renderer) {
            const canvas = this.renderer.domElement;
            if (canvas.parentNode === this.canvasRoot) this.canvasRoot.removeChild(canvas);
            this.renderer.dispose();
        }
        this.initRenderer();
        this.worldManager.setQuality(this.quality);
        this.levelManager.setQuality(this.quality);

        if (this.state === "playing" && this.levelManager.worldConfig) {
            this.worldManager.apply(this.levelManager.worldConfig);
        } else if (this.state === "menu") {
            this.setupIdleScene();
        }
        console.log("[Game] Quality:", this.qualityName);
    }
}