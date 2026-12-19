import * as THREE from "three";
import { makeTexture } from "./Textures.js";

export class Player {
    constructor(scene, options = {}) {
        this.scene = scene;
        this.group = new THREE.Group();
        scene.add(this.group);
        this.root = new THREE.Group();
        this.group.add(this.root);

        this.useGLB = false;
        this.glbMixer = null;
        this.glbActions = {};

        if (options.glbPath) {
            this.loadGLB(options.glbPath);
        }

        this.buildProceduralModel();

        this.velocity = new THREE.Vector3();
        this.position = this.group.position;
        this.grounded = true;
        this.jumpActive = false;
        this.coyoteTimer = 0;
        this.groundedPlatform = null;
        this.jumpsUsed = 0;
        this.maxJumps = 2;

        this.dashCooldown = 0;
        this.dashCooldownMax = 0.85;
        this.dashTimer = 0;
        this.dashDuration = 0.16;
        this.dashSpeed = 26;
        this.dashDir = new THREE.Vector3(0, 0, -1);
        this.dashing = false;
        this.dashInvincible = false;

        this.state = "idle";
        this.stateTime = 0;
        this.animTime = 0;
        this.hurtCooldown = 0;

        this.radius = 0.5;
        this.height = 1.9;

        this.scaleY = 1;
        this.scaleXZ = 1;
        this.targetScaleY = 1;
        this.targetScaleXZ = 1;
    }

    async loadGLB(path) {
        try {
            const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
            const loader = new GLTFLoader();
            loader.load(
                path,
                (gltf) => {
                    this.group.remove(this.root);
                    this.root = gltf.scene;
                    this.root.traverse((o) => {
                        if (o.isMesh) {
                            o.castShadow = true;
                            o.receiveShadow = true;
                        }
                    });
                    this.group.add(this.root);
                    this.useGLB = true;
                    if (gltf.animations.length > 0) {
                        this.glbMixer = new THREE.AnimationMixer(this.root);
                        gltf.animations.forEach((clip) => {
                            const name = clip.name.toLowerCase();
                            for (const key of ["idle", "walk", "run", "jump", "fall", "dash", "hurt", "victory"]) {
                                if (name.includes(key)) this.glbActions[key] = this.glbMixer.clipAction(clip);
                            }
                        });
                        if (this.glbActions.idle) this.glbActions.idle.play();
                    }
                    console.log("[Player] GLB loaded:", path);
                },
                undefined,
                () => {
                    console.log("[Player] No GLB at", path, "- using procedural model");
                }
            );
        } catch (e) {
            console.log("[Player] GLB loader unavailable, procedural mode");
        }
    }

    buildProceduralModel() {
        const skinTex = makeTexture("skin", { color: "#f5c896" });
        const hairTex = makeTexture("hair", { color: "#2a1a0a" });
        const shirtTex = makeTexture("fabric", { color: "#21c9ff", repeatX: 2, repeatY: 2 });
        const pantsTex = makeTexture("fabric", { color: "#1a3a5c", repeatX: 2, repeatY: 2 });

        const skinMat = new THREE.MeshStandardMaterial({
            map: skinTex.map, normalMap: skinTex.normalMap,
            roughnessMap: skinTex.roughnessMap,
            roughness: 0.6, metalness: 0.05
        });
        const hairMat = new THREE.MeshStandardMaterial({
            map: hairTex.map, normalMap: hairTex.normalMap,
            roughness: 0.5, metalness: 0.2
        });
        const shirtMat = new THREE.MeshStandardMaterial({
            map: shirtTex.map, normalMap: shirtTex.normalMap,
            roughnessMap: shirtTex.roughnessMap,
            roughness: 0.8, metalness: 0.05,
            emissive: 0x0a3a5c, emissiveIntensity: 0.15
        });
        const pantsMat = new THREE.MeshStandardMaterial({
            map: pantsTex.map, normalMap: pantsTex.normalMap,
            roughnessMap: pantsTex.roughnessMap,
            roughness: 0.85, metalness: 0.05
        });
        const shoeMat = new THREE.MeshStandardMaterial({
            color: 0x0a0a0a, roughness: 0.55, metalness: 0.3
        });
        const packMat = new THREE.MeshStandardMaterial({
            map: makeTexture("fabric", { color: "#8b5a2b" }).map,
            roughness: 0.9, metalness: 0.05
        });
        const eyeWhiteMat = new THREE.MeshStandardMaterial({
            color: 0xffffff, roughness: 0.4, metalness: 0.0
        });
        const irisMat = new THREE.MeshStandardMaterial({
            color: 0x4a7a5c, roughness: 0.3, metalness: 0.1
        });
        const pupilMat = new THREE.MeshStandardMaterial({
            color: 0x0a0a0a, roughness: 0.3, metalness: 0.0
        });
        const lipMat = new THREE.MeshStandardMaterial({
            color: 0xc47878, roughness: 0.6, metalness: 0.0
        });

        this.headGroup = new THREE.Group();
        this.headGroup.position.y = 1.83;
        this.root.add(this.headGroup);

        const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.26, 24, 24), skinMat);
        cranium.scale.set(1, 1.15, 1.05);
        cranium.castShadow = true;
        this.headGroup.add(cranium);

        const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 16), skinMat);
        jaw.position.set(0, -0.1, 0.04);
        jaw.scale.set(1, 0.8, 1);
        jaw.castShadow = true;
        this.headGroup.add(jaw);

        for (const sx of [-1, 1]) {
            const ear = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), skinMat);
            ear.position.set(sx * 0.26, -0.02, 0);
            ear.scale.set(0.6, 1, 1);
            ear.castShadow = true;
            this.headGroup.add(ear);
        }

        const nose = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.08, 6), skinMat);
        nose.rotation.x = -Math.PI / 2;
        nose.position.set(0, -0.02, 0.26);
        this.headGroup.add(nose);

        for (const sx of [-1, 1]) {
            const eyeWhite = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), eyeWhiteMat);
            eyeWhite.position.set(sx * 0.09, 0.02, 0.21);
            eyeWhite.scale.set(1, 1.2, 0.6);
            this.headGroup.add(eyeWhite);

            const iris = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 12), irisMat);
            iris.position.set(sx * 0.09, 0.02, 0.24);
            iris.scale.set(1, 1.1, 0.5);
            this.headGroup.add(iris);

            const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), pupilMat);
            pupil.position.set(sx * 0.09, 0.02, 0.255);
            this.headGroup.add(pupil);

            const brow = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.025, 0.02), hairMat);
            brow.position.set(sx * 0.09, 0.11, 0.23);
            brow.rotation.z = sx * -0.15;
            this.headGroup.add(brow);
        }

        const lipUpper = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.02), lipMat);
        lipUpper.position.set(0, -0.13, 0.24);
        this.headGroup.add(lipUpper);
        const lipLower = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.02, 0.02), lipMat);
        lipLower.position.set(0, -0.155, 0.24);
        this.headGroup.add(lipLower);

        const hairGroup = new THREE.Group();
        this.headGroup.add(hairGroup);

        const cap = new THREE.Mesh(
            new THREE.SphereGeometry(0.29, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
            hairMat
        );
        cap.position.y = 0.03;
        cap.castShadow = true;
        hairGroup.add(cap);

        for (let i = 0; i < 9; i++) {
            const angle = (i / 9) * Math.PI - Math.PI / 2;
            const strand = new THREE.Mesh(
                new THREE.ConeGeometry(0.055, 0.16 + Math.random() * 0.05, 6),
                hairMat
            );
            strand.position.set(
                Math.sin(angle) * 0.24,
                0.14 - Math.abs(Math.sin(angle)) * 0.04,
                0.2 + Math.cos(angle) * 0.08
            );
            strand.rotation.x = 0.3;
            strand.rotation.z = -Math.sin(angle) * 0.3;
            strand.castShadow = true;
            hairGroup.add(strand);
        }

        for (const sx of [-1, 1]) {
            for (let i = 0; i < 4; i++) {
                const strand = new THREE.Mesh(
                    new THREE.ConeGeometry(0.05, 0.18 + Math.random() * 0.05, 6),
                    hairMat
                );
                strand.position.set(sx * (0.26 + Math.random() * 0.03), 0.05 - i * 0.03, (i - 1.5) * 0.06);
                strand.rotation.z = sx * (0.6 + Math.random() * 0.3);
                strand.rotation.x = Math.random() * 0.3 - 0.15;
                strand.castShadow = true;
                hairGroup.add(strand);
            }
        }

        for (let i = 0; i < 6; i++) {
            const spike = new THREE.Mesh(
                new THREE.ConeGeometry(0.06, 0.16, 6),
                hairMat
            );
            const a = (i / 6) * Math.PI - Math.PI / 2;
            spike.position.set(Math.sin(a) * 0.16, 0.1, -0.22);
            spike.rotation.x = -0.5;
            spike.castShadow = true;
            hairGroup.add(spike);
        }

        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.12, 12), skinMat);
        neck.position.y = 1.53;
        neck.castShadow = true;
        this.root.add(neck);

        const chestGeo = new THREE.CylinderGeometry(0.28, 0.24, 0.42, 12, 1, false);
        this.torso = new THREE.Mesh(chestGeo, shirtMat);
        this.torso.position.y = 1.28;
        this.torso.scale.set(1, 1, 0.75);
        this.torso.castShadow = true;
        this.root.add(this.torso);

        const absGeo = new THREE.CylinderGeometry(0.24, 0.22, 0.35, 12);
        const abs = new THREE.Mesh(absGeo, shirtMat);
        abs.position.y = 0.9;
        abs.scale.set(1, 1, 0.75);
        abs.castShadow = true;
        this.root.add(abs);

        const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.09, 12), pantsMat);
        belt.position.y = 0.73;
        belt.scale.set(1, 1, 0.78);
        this.root.add(belt);

        const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.45, 0.18), packMat);
        pack.position.set(0, 1.15, -0.22);
        pack.castShadow = true;
        this.root.add(pack);

        const packTop = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.2), packMat);
        packTop.position.set(0, 1.38, -0.22);
        this.root.add(packTop);

        for (const sx of [-0.12, 0.12]) {
            const strap = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.5, 0.04), packMat);
            strap.position.set(sx, 1.15, -0.14);
            this.root.add(strap);
            const buckle = new THREE.Mesh(
                new THREE.BoxGeometry(0.06, 0.06, 0.05),
                new THREE.MeshStandardMaterial({ color: 0x4a4a4a, metalness: 0.8, roughness: 0.3 })
            );
            buckle.position.set(sx, 0.92, -0.14);
            this.root.add(buckle);
        }

        this.armL = this.makeArm(-1, shirtMat, skinMat);
        this.root.add(this.armL);
        this.armR = this.makeArm(1, shirtMat, skinMat);
        this.root.add(this.armR);

        this.legL = this.makeLeg(-1, pantsMat, shoeMat);
        this.root.add(this.legL);
        this.legR = this.makeLeg(1, pantsMat, shoeMat);
        this.root.add(this.legR);

        this.glow = new THREE.PointLight(0x21c9ff, 25, 8, 2);
        this.glow.position.y = 1.2;
        this.root.add(this.glow);
    }

    makeArm(side, shirtMat, skinMat) {
        const g = new THREE.Group();

        const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), shirtMat);
        shoulder.castShadow = true;
        g.add(shoulder);

        const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.2, 4, 8), shirtMat);
        sleeve.position.y = -0.18;
        sleeve.castShadow = true;
        g.add(sleeve);

        const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.06, 10), shirtMat);
        cuff.position.y = -0.32;
        g.add(cuff);

        const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.16, 4, 8), skinMat);
        forearm.position.y = -0.45;
        forearm.castShadow = true;
        g.add(forearm);

        const palm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.08), skinMat);
        palm.position.y = -0.62;
        palm.castShadow = true;
        g.add(palm);

        for (let i = 0; i < 4; i++) {
            const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.06, 4, 6), skinMat);
            finger.position.set(-0.045 + i * 0.03, -0.72, 0);
            g.add(finger);
        }

        const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.05, 4, 6), skinMat);
        thumb.position.set(side * 0.08, -0.63, 0.03);
        thumb.rotation.z = side * -0.5;
        g.add(thumb);

        g.position.set(side * 0.34, 1.42, 0);
        return g;
    }

    makeLeg(side, pantsMat, shoeMat) {
        const g = new THREE.Group();

        const hip = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), pantsMat);
        hip.castShadow = true;
        g.add(hip);

        const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.32, 4, 8), pantsMat);
        thigh.position.y = -0.28;
        thigh.castShadow = true;
        g.add(thigh);

        const knee = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), pantsMat);
        knee.position.y = -0.48;
        g.add(knee);

        const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.28, 4, 8), pantsMat);
        shin.position.y = -0.62;
        shin.castShadow = true;
        g.add(shin);

        const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.11, 0.32), shoeMat);
        shoe.position.set(0, -0.82, 0.08);
        shoe.castShadow = true;
        g.add(shoe);

        const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), shoeMat);
        toeCap.position.set(0, -0.82, 0.22);
        toeCap.scale.set(1, 0.7, 0.6);
        g.add(toeCap);

        const lace = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.1), new THREE.MeshStandardMaterial({ color: 0x333333 }));
        lace.position.set(0, -0.77, 0.1);
        g.add(lace);

        g.position.set(side * 0.13, 0.85, 0);
        return g;
    }

    tryJump() {
        if (this.grounded || this.coyoteTimer > 0) {
            if (this.jumpsUsed === 0) { this.jumpsUsed = 1; return true; }
        }
        if (!this.grounded && this.jumpsUsed < this.maxJumps) {
            this.jumpsUsed = this.maxJumps;
            return true;
        }
        return false;
    }

    tryDash(dirX, dirZ) {
        if (this.dashCooldown > 0 || this.dashing) return false;
        if (dirX === 0 && dirZ === 0) {
            dirX = Math.sin(this.group.rotation.y);
            dirZ = Math.cos(this.group.rotation.y);
        }
        const len = Math.hypot(dirX, dirZ) || 1;
        this.dashDir.set(dirX / len, 0, dirZ / len);
        this.dashTimer = this.dashDuration;
        this.dashCooldown = this.dashCooldownMax;
        this.dashing = true;
        this.dashInvincible = true;
        return true;
    }

    onLand() { this.jumpsUsed = 0; this.targetScaleY = 0.75; this.targetScaleXZ = 1.15; }
    onJump() { this.targetScaleY = 1.25; this.targetScaleXZ = 0.85; }
    onDashStart() { this.targetScaleY = 0.8; this.targetScaleXZ = 1.2; }

    setState(s) {
        if (this.state === s) return;
        this.state = s;
        this.stateTime = 0;
        if (this.useGLB && this.glbMixer) {
            Object.values(this.glbActions).forEach((a) => { if (a.isRunning()) a.fadeOut(0.15); });
            const act = this.glbActions[s];
            if (act) act.reset().fadeIn(0.15).play();
        }
    }

    update(dt) {
        if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
        if (this.dashing) {
            this.dashTimer -= dt;
            if (this.dashTimer <= 0) {
                this.dashing = false;
                this.dashInvincible = false;
                this.velocity.x *= 0.6;
                this.velocity.z *= 0.6;
            } else {
                this.velocity.x = this.dashDir.x * this.dashSpeed;
                this.velocity.z = this.dashDir.z * this.dashSpeed;
                this.velocity.y = 0;
            }
        }

        if (this.useGLB && this.glbMixer) {
            this.glbMixer.update(dt);
            return;
        }

        this.scaleY += (this.targetScaleY - this.scaleY) * Math.min(1, dt * 14);
        this.scaleXZ += (this.targetScaleXZ - this.scaleXZ) * Math.min(1, dt * 14);
        this.root.scale.set(this.scaleXZ, this.scaleY, this.scaleXZ);
        this.targetScaleY += (1 - this.targetScaleY) * Math.min(1, dt * 4);
        this.targetScaleXZ += (1 - this.targetScaleXZ) * Math.min(1, dt * 4);

        this.stateTime += dt;
        this.animTime += dt;
        this.hurtCooldown = Math.max(0, this.hurtCooldown - dt);

        const t = this.animTime;
        let legL = 0, legR = 0, armL = 0, armR = 0, bob = 0, tilt = 0, headBob = 0;

        switch (this.state) {
            case "idle":
                bob = Math.sin(t * 2) * 0.03;
                armL = Math.sin(t * 2) * 0.05;
                armR = -Math.sin(t * 2) * 0.05;
                headBob = Math.sin(t * 1.5) * 0.03;
                break;
            case "walk":
                legL = Math.sin(t * 9) * 0.55;
                legR = -Math.sin(t * 9) * 0.55;
                armL = -Math.sin(t * 9) * 0.45;
                armR = Math.sin(t * 9) * 0.45;
                bob = Math.abs(Math.sin(t * 9)) * 0.06;
                break;
            case "run":
                legL = Math.sin(t * 14) * 0.95;
                legR = -Math.sin(t * 14) * 0.95;
                armL = -Math.sin(t * 14) * 0.85;
                armR = Math.sin(t * 14) * 0.85;
                bob = Math.abs(Math.sin(t * 14)) * 0.1;
                tilt = 0.18;
                break;
            case "jump":
                legL = 0.4; legR = -0.3;
                armL = -1.4; armR = -1.4;
                break;
            case "dash":
                legL = -0.5; legR = 0.4;
                armL = -1.3; armR = -1.3;
                tilt = 0.4;
                break;
            case "hurt":
                tilt = Math.sin(t * 30) * 0.2;
                armL = Math.sin(t * 30) * 0.6;
                armR = -Math.sin(t * 30) * 0.6;
                break;
            case "victory":
                bob = Math.abs(Math.sin(t * 4)) * 0.15;
                armL = -1.4 + Math.sin(t * 4) * 0.3;
                armR = -1.4 - Math.sin(t * 4) * 0.3;
                break;
        }

        this.legL.rotation.x = legL;
        this.legR.rotation.x = legR;
        this.armL.rotation.x = armL;
        this.armR.rotation.x = armR;
        this.root.position.y = bob;
        this.root.rotation.z = tilt * 0.3;
        this.torso.rotation.z = tilt;
        this.headGroup.position.y = 1.83 + headBob * 0.5;

        if (this.state === "hurt") {
            const flash = Math.sin(t * 30) > 0 ? 0xff4444 : 0x0a3a5c;
            this.torso.material.emissive.setHex(flash);
            this.glow.color.setHex(flash === 0xff4444 ? 0xff4444 : 0x21c9ff);
        } else {
            this.torso.material.emissive.setHex(0x0a3a5c);
            this.glow.color.setHex(0x21c9ff);
        }
    }
}