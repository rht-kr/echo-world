import * as THREE from "three";

export class ParticleSystem {
    constructor(scene, poolSize = 180) {
        this.scene = scene;
        this.pool = [];
        this.active = [];
        this.geometry = new THREE.SphereGeometry(0.15, 6, 6);
        for (let i = 0; i < poolSize; i++) {
            const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 });
            const mesh = new THREE.Mesh(this.geometry, mat);
            mesh.visible = false;
            scene.add(mesh);
            this.pool.push({ mesh, mat });
        }
    }

    burst(position, options = {}) {
        const { count = 8, color = 0x21c9ff, speed = 4, gravity = 12, life = 0.6, size = 1 } = options;
        for (let i = 0; i < count; i++) {
            if (this.pool.length === 0) return;
            const p = this.pool.pop();
            p.mesh.position.copy(position);
            p.mesh.position.y += 0.5;
            p.mesh.scale.setScalar(size);
            p.mat.color.setHex(color);
            p.mat.opacity = 1;
            p.mesh.visible = true;
            const angle = Math.random() * Math.PI * 2;
            const up = Math.random() * 0.6 + 0.4;
            const vx = Math.cos(angle) * speed * (0.4 + Math.random() * 0.6);
            const vz = Math.sin(angle) * speed * (0.4 + Math.random() * 0.6);
            const vy = up * speed;
            this.active.push({ ...p, vx, vy, vz, life: life * (0.7 + Math.random() * 0.3), maxLife: life, gravity });
        }
    }

    update(dt) {
        for (let i = this.active.length - 1; i >= 0; i--) {
            const p = this.active[i];
            p.life -= dt;
            if (p.life <= 0) {
                p.mesh.visible = false;
                this.pool.push({ mesh: p.mesh, mat: p.mat });
                this.active.splice(i, 1);
                continue;
            }
            p.vy -= p.gravity * dt;
            p.mesh.position.x += p.vx * dt;
            p.mesh.position.y += p.vy * dt;
            p.mesh.position.z += p.vz * dt;
            p.mat.opacity = p.life / p.maxLife;
        }
    }

    dispose() {
        for (const p of [...this.pool, ...this.active]) {
            this.scene.remove(p.mesh);
            p.mat.dispose();
        }
        this.geometry.dispose();
        this.pool = [];
        this.active = [];
    }
}