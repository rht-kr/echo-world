import * as THREE from "three";

export class WorldManager {
    constructor(scene) {
        this.scene = scene;
        this.currentObjects = [];
        this.weather = null;
        this.clouds = null;
        this.dust = null;
        this.quality = null;
        this.envMap = null;
    }

    setQuality(quality) { this.quality = quality; }

    dispose() {
        for (const obj of this.currentObjects) {
            this.scene.remove(obj);
            obj.traverse && obj.traverse((o) => {
                if (o.geometry) o.geometry.dispose();
                if (o.material) {
                    const mats = Array.isArray(o.material) ? o.material : [o.material];
                    mats.forEach((m) => m.dispose());
                }
            });
        }
        if (this.envMap) this.envMap.dispose();
        this.currentObjects = [];
        this.weather = null;
        this.clouds = null;
        this.dust = null;
        this.envMap = null;
    }

    generateEnvMap(worldConfig) {
        const size = 64;
        const faces = [];
        for (let f = 0; f < 6; f++) {
            const canvas = document.createElement("canvas");
            canvas.width = canvas.height = size;
            const ctx = canvas.getContext("2d");
            const baseCol = new THREE.Color(worldConfig.bg);
            let topCol, botCol;
            if (f === 2) { topCol = baseCol.clone().multiplyScalar(2); botCol = baseCol.clone().multiplyScalar(1.5); }
            else if (f === 3) { topCol = baseCol.clone().multiplyScalar(0.3); botCol = baseCol.clone().multiplyScalar(0.2); }
            else { topCol = baseCol.clone().multiplyScalar(1.6); botCol = baseCol.clone().multiplyScalar(0.5); }
            const grad = ctx.createLinearGradient(0, 0, 0, size);
            grad.addColorStop(0, "#" + topCol.getHexString());
            grad.addColorStop(1, "#" + botCol.getHexString());
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, size, size);
            if (f === 4 || f === 5) {
                const acc = new THREE.Color(worldConfig.accent || 0x21c9ff);
                const rg = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
                rg.addColorStop(0, "rgba(" + Math.round(acc.r * 255) + "," + Math.round(acc.g * 255) + "," + Math.round(acc.b * 255) + ",0.4)");
                rg.addColorStop(1, "rgba(0,0,0,0)");
                ctx.fillStyle = rg;
                ctx.fillRect(0, 0, size, size);
            }
            faces.push(canvas);
        }
        const tex = new THREE.CubeTexture(faces);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        return tex;
    }

    apply(worldConfig) {
        this.dispose();
        const q = this.quality || { envMap: true, dustEnabled: true, weatherScale: 1, particleScale: 1 };

        this.scene.background = new THREE.Color(worldConfig.bg);
        this.scene.fog = new THREE.Fog(worldConfig.fog, worldConfig.fogNear, worldConfig.fogFar);

        if (q.envMap) {
            this.envMap = this.generateEnvMap(worldConfig);
            this.scene.environment = this.envMap;
        }

        const skyGeo = new THREE.SphereGeometry(400, 24, 12);
        const skyCanvas = document.createElement("canvas");
        skyCanvas.width = 8; skyCanvas.height = 256;
        const sctx = skyCanvas.getContext("2d");
        const grad = sctx.createLinearGradient(0, 0, 0, 256);
        const topCol = new THREE.Color(worldConfig.bg).multiplyScalar(1.6);
        const midCol = new THREE.Color(worldConfig.bg);
        const botCol = new THREE.Color(worldConfig.bg).multiplyScalar(0.4);
        grad.addColorStop(0, "#" + topCol.getHexString());
        grad.addColorStop(0.5, "#" + midCol.getHexString());
        grad.addColorStop(1, "#" + botCol.getHexString());
        sctx.fillStyle = grad;
        sctx.fillRect(0, 0, 8, 256);
        const skyTex = new THREE.CanvasTexture(skyCanvas);
        skyTex.colorSpace = THREE.SRGBColorSpace;
        const skyDome = new THREE.Mesh(
            skyGeo,
            new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, depthWrite: false })
        );
        skyDome.renderOrder = -1;
        this.scene.add(skyDome);
        this.currentObjects.push(skyDome);

        const hemi = new THREE.HemisphereLight(
            worldConfig.ambientColor || 0x88ccff, 0x1a1a2a,
            (worldConfig.ambientIntensity || 1.2) * 0.8
        );
        this.scene.add(hemi);
        this.currentObjects.push(hemi);

        const ambient = new THREE.AmbientLight(
            worldConfig.ambientColor || 0xffffff,
            (worldConfig.ambientIntensity || 1.2) * 0.4
        );
        this.scene.add(ambient);
        this.currentObjects.push(ambient);

        const sun = new THREE.DirectionalLight(
            worldConfig.sunColor || 0xffffff,
            worldConfig.sunIntensity || 3
        );
        sun.position.set(15, 45, 20);
        if (this.quality && this.quality.shadows) {
            sun.castShadow = true;
            sun.shadow.mapSize.width = this.quality.shadowMapSize;
            sun.shadow.mapSize.height = this.quality.shadowMapSize;
            sun.shadow.camera.left = -30;
            sun.shadow.camera.right = 30;
            sun.shadow.camera.top = 30;
            sun.shadow.camera.bottom = -30;
            sun.shadow.camera.near = 0.1;
            sun.shadow.camera.far = 120;
            sun.shadow.bias = -0.0005;
        }
        this.scene.add(sun);
        this.currentObjects.push(sun);
        this.sun = sun;

        const sunTarget = new THREE.Object3D();
        this.scene.add(sunTarget);
        sun.target = sunTarget;
        this.currentObjects.push(sunTarget);

        const rim = new THREE.PointLight(worldConfig.accent || 0x21c9ff, 80, 40, 2);
        rim.position.set(0, 12, -10);
        this.scene.add(rim);
        this.currentObjects.push(rim);

        const mountains = new THREE.Group();
        const mountainPalette = [
            new THREE.Color(worldConfig.bg).multiplyScalar(2.5).getHex(),
            new THREE.Color(worldConfig.bg).multiplyScalar(3.2).getHex(),
            new THREE.Color(worldConfig.bg).multiplyScalar(1.8).getHex(),
            new THREE.Color(worldConfig.accent || 0x557799).multiplyScalar(0.8).getHex()
        ];
        for (let i = 0; i < 16; i++) {
            const angle = (i / 16) * Math.PI * 2 + Math.random() * 0.25;
            const dist = 55 + Math.random() * 35;
            const height = 22 + Math.random() * 28;
            const radius = 8 + Math.random() * 7;
            const mat = new THREE.MeshStandardMaterial({
                color: mountainPalette[Math.floor(Math.random() * mountainPalette.length)],
                roughness: 1, metalness: 0, flatShading: true
            });
            const mountain = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 5), mat);
            mountain.position.set(Math.cos(angle) * dist, height / 2 - 5, Math.sin(angle) * dist);
            mountain.rotation.y = Math.random() * Math.PI;
            mountains.add(mountain);
        }
        this.scene.add(mountains);
        this.currentObjects.push(mountains);

        const clouds = new THREE.Group();
        const cloudMat = new THREE.MeshStandardMaterial({
            color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false
        });
        for (let i = 0; i < 10; i++) {
            const cloud = new THREE.Group();
            for (let j = 0; j < 5; j++) {
                const puff = new THREE.Mesh(
                    new THREE.SphereGeometry(1.8 + Math.random() * 1.6, 8, 8),
                    cloudMat.clone()
                );
                puff.position.set((j - 2) * 2.2 + Math.random(), Math.random() * 0.6, Math.random() * 2.5 - 1.2);
                cloud.add(puff);
            }
            cloud.position.set((Math.random() - 0.5) * 120, 24 + Math.random() * 18, (Math.random() - 0.5) * 120);
            clouds.add(cloud);
        }
        this.scene.add(clouds);
        this.currentObjects.push(clouds);
        this.clouds = clouds;

        const wid = worldConfig.id !== undefined ? worldConfig.id : 0;
        this.addWeather(wid, worldConfig.accent || 0x21c9ff, q.weatherScale || 1);

        if (q.dustEnabled) {
            const dustCount = Math.floor(150 * (q.particleScale || 1));
            const dustPos = new Float32Array(dustCount * 3);
            for (let i = 0; i < dustCount; i++) {
                dustPos[i * 3] = (Math.random() - 0.5) * 120;
                dustPos[i * 3 + 1] = Math.random() * 40;
                dustPos[i * 3 + 2] = (Math.random() - 0.5) * 120;
            }
            const dustGeo = new THREE.BufferGeometry();
            dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
            const dustMat = new THREE.PointsMaterial({
                color: worldConfig.accent || 0x21c9ff,
                size: 0.12, transparent: true, opacity: 0.6, depthWrite: false, sizeAttenuation: true
            });
            const dust = new THREE.Points(dustGeo, dustMat);
            this.scene.add(dust);
            this.currentObjects.push(dust);
            this.dust = dust;
        }
    }

    addWeather(worldId, accentColor, scale = 1) {
        const mul = (n) => Math.max(10, Math.floor(n * scale));
        if (worldId === 0) {
            this.makeParticles({ count: mul(200), color: 0xffffff, size: 0.15, spread: 80, height: 45, opacity: 0.5, mode: "drift" });
        } else if (worldId === 1) {
            this.makeParticles({ count: mul(250), color: 0x5aa03a, size: 0.3, spread: 70, height: 40, opacity: 0.8, mode: "fall", fallSpeed: 1.2, sway: true });
            this.makeParticles({ count: mul(150), color: 0x88cc55, size: 0.25, spread: 70, height: 40, opacity: 0.7, mode: "fall", fallSpeed: 0.8, sway: true });
        } else if (worldId === 2) {
            this.makeParticles({ count: mul(300), color: 0xff5522, size: 0.25, spread: 80, height: 40, opacity: 0.9, mode: "rise", riseSpeed: 2.0 });
            this.makeParticles({ count: mul(150), color: 0xffaa00, size: 0.15, spread: 80, height: 40, opacity: 0.8, mode: "rise", riseSpeed: 1.5 });
        } else if (worldId === 3) {
            this.makeParticles({ count: mul(200), color: 0x88ddff, size: 0.3, spread: 80, height: 45, opacity: 0.6, mode: "rise", riseSpeed: 1.4, sway: true });
            this.makeParticles({ count: mul(100), color: 0xffffff, size: 0.2, spread: 60, height: 40, opacity: 0.5, mode: "drift" });
        } else if (worldId === 4) {
            this.makeParticles({ count: mul(400), color: 0xddaaff, size: 0.2, spread: 100, height: 50, opacity: 0.9, mode: "twinkle" });
            this.makeParticles({ count: mul(100), color: 0xffffff, size: 0.35, spread: 100, height: 50, opacity: 0.7, mode: "drift" });
        }
    }

    makeParticles({ count, color, size, spread, height, opacity, mode, fallSpeed = 1, riseSpeed = 1, sway = false }) {
        const positions = new Float32Array(count * 3);
        const data = [];
        for (let i = 0; i < count; i++) {
            positions[i * 3] = (Math.random() - 0.5) * spread;
            positions[i * 3 + 1] = Math.random() * height;
            positions[i * 3 + 2] = (Math.random() - 0.5) * spread;
            data.push({
                baseX: positions[i * 3],
                baseY: positions[i * 3 + 1],
                baseZ: positions[i * 3 + 2],
                phase: Math.random() * Math.PI * 2,
                speed: 0.5 + Math.random() * 1.5,
                amp: 0.5 + Math.random() * 1.5
            });
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        const mat = new THREE.PointsMaterial({
            color, size, transparent: true, opacity, depthWrite: false, sizeAttenuation: true
        });
        const points = new THREE.Points(geo, mat);
        this.scene.add(points);
        this.currentObjects.push(points);
        this.weather = this.weather || [];
        this.weather.push({ points, geo, mat, data, mode, height, fallSpeed, riseSpeed, sway, color, size, opacity });
    }

    update(dt, time = 0) {
        if (this.clouds) this.clouds.rotation.y += dt * 0.008;
        if (this.dust) {
            const pos = this.dust.geometry.attributes.position;
            for (let i = 0; i < pos.count; i++) pos.array[i * 3 + 1] += Math.sin(time + i) * dt * 0.3;
            pos.needsUpdate = true;
        }
        if (!this.weather) return;
        for (const w of this.weather) {
            const pos = w.geo.attributes.position;
            for (let i = 0; i < w.data.length; i++) {
                const d = w.data[i];
                if (w.mode === "fall") {
                    d.baseY -= w.fallSpeed * d.speed * dt;
                    if (d.baseY < 0) d.baseY = w.height;
                    pos.array[i * 3] = d.baseX + Math.sin(time * 0.5 + d.phase) * d.amp;
                    pos.array[i * 3 + 1] = d.baseY;
                    pos.array[i * 3 + 2] = d.baseZ + Math.cos(time * 0.4 + d.phase) * d.amp * 0.7;
                } else if (w.mode === "rise") {
                    d.baseY += w.riseSpeed * d.speed * dt;
                    if (d.baseY > w.height) d.baseY = 0;
                    pos.array[i * 3] = d.baseX + (w.sway ? Math.sin(time * 0.8 + d.phase) * d.amp : 0);
                    pos.array[i * 3 + 1] = d.baseY;
                    pos.array[i * 3 + 2] = d.baseZ + (w.sway ? Math.cos(time * 0.6 + d.phase) * d.amp * 0.7 : 0);
                } else if (w.mode === "drift") {
                    pos.array[i * 3] = d.baseX + Math.sin(time * 0.3 + d.phase) * d.amp;
                    pos.array[i * 3 + 1] = d.baseY + Math.cos(time * 0.2 + d.phase) * d.amp * 0.5;
                    pos.array[i * 3 + 2] = d.baseZ + Math.sin(time * 0.25 + d.phase) * d.amp;
                } else if (w.mode === "twinkle") {
                    w.mat.opacity = w.opacity * (0.5 + Math.sin(time * 3 + d.phase) * 0.5);
                    pos.array[i * 3] = d.baseX + Math.sin(time * 0.1 + d.phase) * 0.5;
                    pos.array[i * 3 + 1] = d.baseY + Math.cos(time * 0.15 + d.phase) * 0.5;
                    pos.array[i * 3 + 2] = d.baseZ;
                }
            }
            pos.needsUpdate = true;
        }
    }
}