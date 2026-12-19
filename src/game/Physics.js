export class Physics {
    constructor(worldConfig) {
        this.gravity = worldConfig.gravity;
        this.jumpPower = worldConfig.jumpPower;
        this.coyoteTime = 0.13;
        this.jumpCutFactor = 0.45;
        this.maxFallSpeed = 30;
        this.terminalGravityMultiplier = 1.6;
    }

    update(player, platforms, dt, jumpHeld) {
        if (!jumpHeld && player.velocity.y > 0 && player.jumpActive) {
            player.velocity.y *= this.jumpCutFactor;
            player.jumpActive = false;
        }
        const gravMult = player.velocity.y < 0 ? this.terminalGravityMultiplier : 1.0;
        if (!player.dashing) player.velocity.y += this.gravity * gravMult * dt;
        if (player.velocity.y < -this.maxFallSpeed) player.velocity.y = -this.maxFallSpeed;

        const prevY = player.position.y;
        player.position.x += player.velocity.x * dt;
        player.position.y += player.velocity.y * dt;
        player.position.z += player.velocity.z * dt;

        if (player.groundedPlatform && player.groundedPlatform.moving) {
            const p = player.groundedPlatform;
            if (p._lastX !== undefined && p._lastY !== undefined) {
                player.position.x += p.x - p._lastX;
                player.position.y += p.y - p._lastY;
            }
        }

        let groundY = -Infinity;
        let onPlatform = null;
        for (const p of platforms) {
            const topY = p.y + p.h / 2;
            const inXZ =
                player.position.x > p.x - p.w / 2 - player.radius &&
                player.position.x < p.x + p.w / 2 + player.radius &&
                player.position.z > p.z - p.d / 2 - player.radius &&
                player.position.z < p.z + p.d / 2 + player.radius;
            if (!inXZ) continue;
            const nearTop = player.position.y >= topY - 0.15 && player.position.y <= topY + 0.15;
            const swept = prevY >= topY - 0.05 && player.position.y <= topY;
            if ((nearTop || swept) && player.velocity.y <= 0) {
                if (topY > groundY) { groundY = topY; onPlatform = p; }
            }
        }

        const wasGrounded = player.grounded;
        if (onPlatform) {
            player.position.y = groundY;
            if (player.velocity.y <= 0) {
                player.velocity.y = 0;
                player.grounded = true;
                player.jumpActive = false;
                player.jumpsUsed = 0;
            }
            player.groundedPlatform = onPlatform;
        } else {
            player.grounded = false;
            player.groundedPlatform = null;
        }

        for (const p of platforms) { p._lastX = p.x; p._lastY = p.y; }

        if (player.grounded) player.coyoteTimer = this.coyoteTime;
        else player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);

        return {
            landed: !wasGrounded && player.grounded,
            fell: player.position.y < -25
        };
    }

    jump(player) {
        const canGround = player.grounded || player.coyoteTimer > 0;
        const canAir = !player.grounded && player.jumpsUsed < player.maxJumps;
        if (!canGround && !canAir) return false;
        player.velocity.y = this.jumpPower;
        player.grounded = false;
        player.jumpActive = true;
        player.jumpsUsed = Math.min(player.maxJumps, player.jumpsUsed + 1);
        if (canGround) player.coyoteTimer = 0;
        return true;
    }
}