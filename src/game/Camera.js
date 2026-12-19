import * as THREE from "three";

export class Camera {
    constructor() {
        this.camera = new THREE.PerspectiveCamera(65, 1, 0.1, 500);
        this.camera.position.set(0, 8, 12);
        this.target = new THREE.Vector3(0, 1, 0);
        this.distance = 10;
        this.heightBase = 4.5;
        this.shakeAmount = 0;
        this.shakeDecay = 7;
    }

    resize(w, h) {
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
    }

    shake(amount) { this.shakeAmount = Math.max(this.shakeAmount, amount); }

    update(playerPos, yaw, pitch, dt) {
        const height = this.heightBase + pitch * 4;
        const dist = this.distance + pitch * 2;
        const camX = playerPos.x + Math.sin(yaw) * dist;
        const camZ = playerPos.z + Math.cos(yaw) * dist;
        const camY = playerPos.y + height;
        const desired = new THREE.Vector3(camX, camY, camZ);

        if (this.shakeAmount > 0) {
            desired.x += (Math.random() - 0.5) * this.shakeAmount;
            desired.y += (Math.random() - 0.5) * this.shakeAmount;
            desired.z += (Math.random() - 0.5) * this.shakeAmount;
            this.shakeAmount = Math.max(0, this.shakeAmount - this.shakeDecay * dt);
        }

        const lerpFactor = this.shakeAmount > 0 ? 0.85 : Math.min(1, dt * 5);
        this.camera.position.lerp(desired, lerpFactor);
        this.target.set(playerPos.x, playerPos.y + 1.4, playerPos.z);
        this.camera.lookAt(this.target);
    }
}