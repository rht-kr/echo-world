import * as THREE from "three";
import { generateLevel } from "../levels/levelData.js";
import { worldForLevel } from "../worlds/index.js";
import { Enemy } from "./Enemies.js";
import { makeTexture } from "./Textures.js";

export class LevelManager {
    constructor(scene) {
        this.scene = scene;
        this.objects = [];
        this.level = null;
        this.worldConfig = null;
        this.platforms = [];
        this.crystals = [];
        this.checkpoints = [];
        this.hazards = [];
        this.enemies = [];
        this.goal = null;
        this.boss = null;
        this.lastCheckpoint = { x: 0, y: 1, z: 0 };
        this.totalCrystals = 0;
        this.collectedCrystals = 0;
        this.quality = null;
    }

    setQuality(q) { this.quality = q; }

    dispose() {
        for (const obj of this.objects) {
            this.scene.remove(obj);
            obj.traverse && obj.traverse((o) => {
                if (o.geometry) o.geometry.dispose();
                if (o.material) {
                    const mats = Array.isArray(o.material) ? o.material : [o.material];
                    mats.forEach((m) => m.dispose());
                }
            });
        }
        for (const e of this.enemies) e.dispose();
        this.objects = [];
        this.platforms = [];
        this.crystals = [];
        this.checkpoints = [];
        this.hazards = [];
        this.enemies = [];
        this.goal = null;
        this.boss = null;
        this.level = null;
    }

    platformTextureType(worldId) {
        return ["wood", "grass", "lava", "water", "metal"][worldId] || "wood";
    }

    makePBR(textureType, options = {}) {
        const set = makeTexture(textureType, options);
        return {
            map: set.map,
            normalMap: set.normalMap,
            roughnessMap: set.roughnessMap
        };
    }

    makeDecor(type, worldId) {
        const g = new THREE.Group();
        if (type === "tree") {
            const trunkTex = this.makePBR("wood", { repeatX: 1, repeatY: 2 });
            const trunkMat = new THREE.MeshStandardMaterial({ ...trunkTex, roughness: 0.9, metalness: 0.05 });
            const leafMat = new THREE.MeshStandardMaterial({
                color: worldId === 1 ? 0x2a8a3a : worldId === 4 ? 0x8a4aaa : 0x2a8a3a,
                roughness: 0.85, flatShading: true
            });
            const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 1.2, 8), trunkMat);
            trunk.position.y = 0.6;
            trunk.castShadow = true;
            g.add(trunk);
            const leaf1 = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.2, 8), leafMat);
            leaf1.position.y = 1.5;
            leaf1.castShadow = true;
            g.add(leaf1);
            const leaf2 = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.9, 8), leafMat);
            leaf2.position.y = 2.2;
            leaf2.castShadow = true;
            g.add(leaf2);
        } else {
            const rockTex = this.makePBR("rock", { repeatX: 1, repeatY: 1 });
            const rockMat = new THREE.MeshStandardMaterial({ ...rockTex, roughness: 1, metalness: 0.05, flatShading: true });
            const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), rockMat);
            rock.position.y = 0.4;
            rock.scale.set(1, 0.7, 1);
            rock.rotation.y = Math.random() * Math.PI * 2;
            rock.castShadow = true;
            g.add(rock);
        }
        return g;
    }

    build(levelNumber) {
        this.dispose();
        this.level = generateLevel(levelNumber);
        this.worldConfig = worldForLevel(levelNumber);
        const lvl = this.level;
        const worldId = this.worldConfig.id;

        for (const p of lvl.platforms) {
            const texType = this.platformTextureType(worldId);
            const pbr = this.makePBR(texType, {
                repeatX: Math.max(1, Math.round(p.w / 4)),
                repeatY: Math.max(1, Math.round(p.d / 4))
            });
            const mat = new THREE.MeshStandardMaterial({
                ...pbr,
                color: this.worldConfig.platformColor,
                emissive: this.worldConfig.platformEmissive,
                emissiveIntensity: 0.15,
                roughness: worldId === 2 ? 0.95 : 0.6,
                metalness: worldId === 4 ? 0.4 : 0.1
            });
            const mesh = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), mat);
            mesh.position.set(p.x, p.y, p.z);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            this.scene.add(mesh);
            this.objects.push(mesh);
            this.platforms.push({ ...p, mesh, baseX: p.x, baseY: p.y, baseZ: p.z });

            if (!p.moving && p.w > 4 && p.d > 4 && Math.random() > 0.4) {
                const decor = this.makeDecor(Math.random() > 0.5 ? "tree" : "rock", worldId);
                decor.position.set(
                    p.x + (Math.random() - 0.5) * (p.w - 2.5),
                    p.y + p.h / 2,
                    p.z + (Math.random() - 0.5) * (p.d - 2.5)
                );
                this.scene.add(decor);
                this.objects.push(decor);
            }
        }

        for (const c of lvl.crystals) {
            const color = c.isBossCrystal ? 0xff4d6a : 0xffd94a;
            const emissive = c.isBossCrystal ? 0xff2244 : 0xffaa00;
            const mat = new THREE.MeshStandardMaterial({
                color, emissive, emissiveIntensity: 2.2,
                roughness: 0.15, metalness: 0.95
            });
            const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), mat);
            mesh.position.set(c.x, c.y, c.z);
            mesh.castShadow = true;
            this.scene.add(mesh);
            this.objects.push(mesh);
            const glow = new THREE.PointLight(emissive, 18, 5, 2);
            glow.position.copy(mesh.position);
            this.scene.add(glow);
            this.objects.push(glow);
            this.crystals.push({
                mesh, glow, x: c.x, y: c.y, z: c.z, baseY: c.y,
                collected: false, isBossCrystal: c.isBossCrystal,
                phase: Math.random() * Math.PI * 2
            });
        }
        this.totalCrystals = this.crystals.length;
        this.collectedCrystals = 0;

        for (const cp of lvl.checkpoints) {
            const mat = new THREE.MeshBasicMaterial({ color: this.worldConfig.accent, transparent: true, opacity: 0.4 });
            const mesh = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.08, 8, 24), mat);
            mesh.position.set(cp.x, cp.y, cp.z);
            mesh.rotation.x = Math.PI / 2;
            this.scene.add(mesh);
            this.objects.push(mesh);
            this.checkpoints.push({ x: cp.x, y: cp.y, z: cp.z, reached: false, mesh });
        }
        if (this.checkpoints[0]) this.checkpoints[0].reached = true;

        for (const h of lvl.hazards) {
            const mat = new THREE.MeshStandardMaterial({
                color: 0xff2244, emissive: 0xff2244, emissiveIntensity: 1.8, roughness: 0.3, metalness: 0.5
            });
            const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(h.size, 0), mat);
            mesh.position.set(h.x, h.y, h.z);
            mesh.castShadow = true;
            this.scene.add(mesh);
            this.objects.push(mesh);
            this.hazards.push({ mesh, ...h });
        }

        for (const e of (lvl.enemies || [])) {
            this.enemies.push(new Enemy(this.scene, e));
        }

        if (lvl.boss) {
            const bMat = new THREE.MeshStandardMaterial({
                color: 0xff2244, emissive: 0xff2244, emissiveIntensity: 2.2,
                roughness: 0.2, metalness: 0.85
            });
            const bMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(lvl.boss.radius, 1), bMat);
            bMesh.position.set(lvl.boss.x, lvl.boss.y, lvl.boss.z);
            bMesh.castShadow = true;
            this.scene.add(bMesh);
            this.objects.push(bMesh);
            const bGlow = new THREE.PointLight(0xff2244, 100, 25, 2);
            bGlow.position.copy(bMesh.position);
            this.scene.add(bGlow);
            this.objects.push(bGlow);
            this.boss = {
                ...lvl.boss, mesh: bMesh, glow: bGlow, phase: 0,
                projectiles: [], state: "idle", stateTimer: 0,
                initialY: lvl.boss.y, arenaHalf: 8
            };
        }

        if (lvl.goal) {
            const gMat = new THREE.MeshStandardMaterial({
                color: 0xffffff, emissive: this.worldConfig.accent, emissiveIntensity: 3.5, roughness: 0.2, metalness: 0.3
            });
            const gMesh = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.25, 16, 32), gMat);
            gMesh.position.set(lvl.goal.x, lvl.goal.y, lvl.goal.z);
            this.scene.add(gMesh);
            this.objects.push(gMesh);
            const gGlow = new THREE.PointLight(this.worldConfig.accent, 120, 25, 2);
            gGlow.position.copy(gMesh.position);
            this.scene.add(gGlow);
            this.objects.push(gGlow);
            this.goal = {
                mesh: gMesh, glow: gGlow,
                x: lvl.goal.x, y: lvl.goal.y, z: lvl.goal.z,
                requiresBossDefeat: !!lvl.goal.requiresBossDefeat
            };
        }

        this.lastCheckpoint = { x: lvl.startPos.x, y: lvl.startPos.y, z: lvl.startPos.z };
        return lvl;
    }

    update(dt, player, time) {
        for (const p of this.platforms) {
            if (p.moving) {
                const t = time * p.speed + p.phase;
                if (p.axis === "x") {
                    p.x = p.baseX + Math.sin(t) * p.range;
                    p.mesh.position.x = p.x;
                } else {
                    p.y = p.baseY + Math.sin(t) * p.range * 0.6;
                    p.mesh.position.y = p.y;
                }
            }
        }
        for (const c of this.crystals) {
            if (c.collected) continue;
            c.mesh.rotation.y += dt * 2;
            c.mesh.rotation.x += dt * 1.2;
            const bobY = c.baseY + Math.sin(time * 2 + c.phase) * 0.3;
            c.mesh.position.y = bobY;
            c.glow.position.y = bobY;
        }
        for (const h of this.hazards) {
            if (h.axis === "y") h.mesh.rotation.y += dt * h.spin;
            else h.mesh.rotation.x += dt * h.spin;
        }
        for (const e of this.enemies) e.update(dt);
        if (this.boss && !this.boss.defeated) this.updateBoss(dt, player);
        if (this.goal) {
            this.goal.mesh.rotation.z += dt * 1.5;
            this.goal.mesh.rotation.y += dt * 0.5;
        }
        for (const cp of this.checkpoints) {
            cp.mesh.rotation.z += dt * 0.8;
            cp.mesh.material.opacity = cp.reached ? 0.8 : 0.4;
        }
    }

    updateBoss(dt, player) {
        const b = this.boss;
        b.stateTimer += dt;
        if (b.state === "idle") {
            const dx = player.position.x - b.x;
            const dz = player.position.z - b.z;
            b.mesh.rotation.y = Math.atan2(dx, dz);
            b.mesh.rotation.x += dt * 0.4;
            if (b.stateTimer > 1.4) {
                const phase = 3 - b.hp;
                if (phase === 0) {
                    b.state = "charge"; b.stateTimer = 0;
                    const len = Math.hypot(dx, dz) || 1;
                    b.chargeDirX = dx / len; b.chargeDirZ = dz / len;
                } else if (phase === 1) {
                    b.state = "slam"; b.stateTimer = 0;
                } else {
                    b.state = "burst"; b.stateTimer = 0; b.projectiles = [];
                    for (let i = 0; i < 8; i++) {
                        const angle = (i / 8) * Math.PI * 2;
                        b.projectiles.push({
                            x: b.x, y: b.y, z: b.z,
                            vx: Math.cos(angle) * 6, vy: 3, vz: Math.sin(angle) * 6, life: 2.5
                        });
                    }
                }
            }
        } else if (b.state === "charge") {
            const speed = 8 + (3 - b.hp) * 2;
            b.x += b.chargeDirX * speed * dt;
            b.z += b.chargeDirZ * speed * dt;
            const h = b.arenaHalf;
            b.x = Math.max(b.arenaX - h, Math.min(b.arenaX + h, b.x));
            b.z = Math.max(b.arenaZ - h, Math.min(b.arenaZ + h, b.z));
            b.mesh.position.x = b.x; b.mesh.position.z = b.z;
            b.glow.position.x = b.x; b.glow.position.z = b.z;
            if (b.stateTimer > 1.1) { b.state = "idle"; b.stateTimer = 0; }
        } else if (b.state === "slam") {
            if (b.stateTimer < 0.6) b.y += 10 * dt;
            else if (b.stateTimer < 1.3) b.y -= 22 * dt;
            else { b.y = b.initialY; b.state = "idle"; b.stateTimer = 0; }
            b.mesh.position.y = b.y; b.glow.position.y = b.y;
        } else if (b.state === "burst") {
            for (const p of b.projectiles) {
                p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
                p.vy -= 8 * dt; p.life -= dt;
            }
            b.projectiles = b.projectiles.filter((p) => p.life > 0);
            if (b.stateTimer > 1.6) { b.state = "idle"; b.stateTimer = 0; b.projectiles = []; }
        }
    }

    damageBoss(amount) {
        if (!this.boss || this.boss.defeated) return false;
        this.boss.hp -= amount;
        this.boss.state = "idle";
        this.boss.stateTimer = 0;
        if (this.boss.hp <= 0) { this.boss.hp = 0; this.defeatBoss(); return true; }
        return false;
    }

    defeatBoss() {
        if (!this.boss || this.boss.defeated) return;
        this.boss.defeated = true;
        this.boss.mesh.visible = false;
        this.boss.glow.visible = false;
    }

    collectedBossCrystals() {
        return this.crystals.filter((c) => c.isBossCrystal && c.collected).length;
    }

    checkCollisions(player, callbacks) {
        for (const c of this.crystals) {
            if (c.collected) continue;
            const dx = player.position.x - c.x;
            const dy = (player.position.y + 1) - c.mesh.position.y;
            const dz = player.position.z - c.z;
            if (dx * dx + dy * dy + dz * dz < 1.2 * 1.2) {
                c.collected = true; c.mesh.visible = false; c.glow.visible = false;
                this.collectedCrystals++;
                if (callbacks.onCrystal) callbacks.onCrystal(c);
            }
        }
        for (const cp of this.checkpoints) {
            if (cp.reached) continue;
            const dx = player.position.x - cp.x;
            const dz = player.position.z - cp.z;
            if (dx * dx + dz * dz < 1.5 * 1.5 && Math.abs(player.position.y - cp.y) < 2) {
                cp.reached = true;
                this.lastCheckpoint = { x: cp.x, y: cp.y + 0.3, z: cp.z };
                if (callbacks.onCheckpoint) callbacks.onCheckpoint(cp);
            }
        }
        for (const h of this.hazards) {
            const dx = player.position.x - h.x;
            const dy = (player.position.y + 1) - h.y;
            const dz = player.position.z - h.z;
            const r = h.size + 0.7;
            if (dx * dx + dy * dy + dz * dz < r * r) {
                if (callbacks.onHazard) callbacks.onHazard(h);
            }
        }
        for (const e of this.enemies) {
            if (!e.alive) continue;
            const result = e.checkPlayerCollision(player);
            if (!result.hit) continue;
            if (result.stomp) { e.kill(); if (callbacks.onEnemyKilled) callbacks.onEnemyKilled(e); }
            else if (callbacks.onEnemyHit) callbacks.onEnemyHit(e);
        }
        if (this.boss && !this.boss.defeated) {
            const dx = player.position.x - this.boss.x;
            const dy = (player.position.y + 1) - this.boss.y;
            const dz = player.position.z - this.boss.z;
            const r = this.boss.radius + 0.8;
            if (dx * dx + dy * dy + dz * dz < r * r) {
                const isStomp = player.velocity.y < 0 && (player.position.y - this.boss.y) > 0.55;
                if (isStomp && callbacks.onBossStomp) callbacks.onBossStomp(this.boss);
                else if (callbacks.onBossHit) callbacks.onBossHit(this.boss);
            }
            for (const p of this.boss.projectiles) {
                const pdx = player.position.x - p.x;
                const pdy = (player.position.y + 1) - p.y;
                const pdz = player.position.z - p.z;
                if (pdx * pdx + pdy * pdy + pdz * pdz < 0.9 * 0.9) {
                    if (callbacks.onBossProjectile) callbacks.onBossProjectile(p);
                }
            }
        }
        if (this.goal) {
            const dx = player.position.x - this.goal.x;
            const dz = player.position.z - this.goal.z;
            if (dx * dx + dz * dz < 2.2 * 2.2 && Math.abs(player.position.y - this.goal.y) < 3) {
                const can = !this.goal.requiresBossDefeat || (this.boss && this.boss.defeated);
                if (can && callbacks.onGoal) callbacks.onGoal();
            }
        }
    }
}