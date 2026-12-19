import * as THREE from "three";

export class Enemy {
    constructor(scene, config) {
        this.scene = scene;
        this.type = config.type;
        this.alive = true;
        this.spawnPos = new THREE.Vector3(config.x, config.y, config.z);
        this.position = this.spawnPos.clone();
        this.baseX = config.x;
        this.baseY = config.y;
        this.baseZ = config.z;
        this.range = config.range || 3;
        this.speed = config.speed || 2;
        this.time = Math.random() * Math.PI * 2;
        this.radius = 0.5;
        this.stompable = true;
        this.mesh = this.createMesh();
        this.mesh.position.copy(this.position);
        scene.add(this.mesh);
    }

    createMesh() {
        const group = new THREE.Group();
        if (this.type === "hopper") {
            const mat = new THREE.MeshStandardMaterial({ color: 0xff3a5c, emissive: 0xff0022, emissiveIntensity: 1.2, roughness: 0.4 });
            const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 12), mat);
            body.scale.y = 0.7;
            group.add(body);
            const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
            for (const sx of [-0.18, 0.18]) {
                const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), eyeMat);
                eye.position.set(sx, 0.15, 0.42);
                group.add(eye);
            }
            this.glow = new THREE.PointLight(0xff2244, 12, 4, 2);
            group.add(this.glow);
        } else if (this.type === "flyer") {
            const mat = new THREE.MeshStandardMaterial({ color: 0xffa020, emissive: 0xff6600, emissiveIntensity: 1.2, roughness: 0.4 });
            const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), mat);
            group.add(body);
            const wingMat = new THREE.MeshBasicMaterial({ color: 0xffcc66, transparent: true, opacity: 0.6 });
            for (const sx of [-0.8, 0.8]) {
                const wing = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.4), wingMat);
                wing.position.set(sx, 0, 0);
                group.add(wing);
            }
            this.glow = new THREE.PointLight(0xff8800, 12, 4, 2);
            group.add(this.glow);
        } else {
            const mat = new THREE.MeshStandardMaterial({ color: 0xaa33ff, emissive: 0x6600cc, emissiveIntensity: 1.0, roughness: 0.4 });
            const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), mat);
            group.add(body);
            const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
            for (const sx of [-0.2, 0.2]) {
                const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), eyeMat);
                eye.position.set(sx, 0.15, 0.48);
                group.add(eye);
            }
            this.glow = new THREE.PointLight(0xaa33ff, 12, 4, 2);
            group.add(this.glow);
        }
        return group;
    }

    update(dt) {
        if (!this.alive) return;
        this.time += dt;
        if (this.type === "hopper") {
            this.position.y = this.baseY + Math.abs(Math.sin(this.time * 3)) * 1.6;
        } else if (this.type === "flyer") {
            this.position.x = this.baseX + Math.cos(this.time * 1.6) * this.range;
            this.position.z = this.baseZ + Math.sin(this.time * 1.6) * this.range;
            this.position.y = this.baseY + Math.sin(this.time * 3) * 0.9;
        } else {
            this.position.x = this.baseX + Math.sin(this.time * this.speed) * this.range;
        }
        this.mesh.position.copy(this.position);
        this.mesh.rotation.y += dt * 1.5;
    }

    checkPlayerCollision(player) {
        if (!this.alive) return { hit: false, stomp: false };
        const dx = player.position.x - this.position.x;
        const dy = (player.position.y + 1) - this.position.y;
        const dz = player.position.z - this.position.z;
        const distSq = dx * dx + dy * dy + dz * dz;
        const r = this.radius + 0.7;
        if (distSq > r * r) return { hit: false, stomp: false };
        const isStomp = player.velocity.y < 0 && (player.position.y - this.position.y) > 0.55;
        return { hit: true, stomp: isStomp && this.stompable };
    }

    kill() {
        this.alive = false;
        this.mesh.visible = false;
        if (this.glow) this.glow.visible = false;
    }

    dispose() {
        this.scene.remove(this.mesh);
        this.mesh.traverse((o) => {
            if (o.geometry) o.geometry.dispose();
            if (o.material) {
                if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
                else o.material.dispose();
            }
        });
    }
}