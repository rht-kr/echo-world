export class Controls {
    constructor(canvasRoot, uiRoot) {
        this.canvasRoot = canvasRoot;
        this.uiRoot = uiRoot;
        this.keys = { w: false, a: false, s: false, d: false, space: false, shift: false };
        this.jumpBufferTimer = 0;
        this.jumpBufferTime = 0.15;
        this.jumpHeld = false;
        this.dashEdge = false;
        this.yaw = 0;
        this.yawDelta = 0;
        this.pitch = 0.35;
        this.joystick = { x: 0, y: 0 };
        this.touchJump = false;
        this.touchRun = false;
        this.isTouch = false;
        this._pointerActive = false;
        this._pointerId = null;
        this._lastPointer = { x: 0, y: 0 };
        this.setupKeyboard();
        this.setupMouse();
        this.setupTouch();
    }

    setupKeyboard() {
        window.addEventListener("keydown", (e) => {
            const k = e.key.toLowerCase();
            if (k === "w" || e.code === "ArrowUp") this.keys.w = true;
            else if (k === "s" || e.code === "ArrowDown") this.keys.s = true;
            else if (k === "a" || e.code === "ArrowLeft") this.keys.a = true;
            else if (k === "d" || e.code === "ArrowRight") this.keys.d = true;
            else if (e.code === "Space") {
                if (!this.jumpHeld) this.jumpBufferTimer = this.jumpBufferTime;
                this.jumpHeld = true;
                this.keys.space = true;
                e.preventDefault();
            } else if (e.key === "Shift") this.keys.shift = true;
            else if (e.code === "KeyE" || e.code === "KeyF") this.dashEdge = true;
        });

        window.addEventListener("keyup", (e) => {
            const k = e.key.toLowerCase();
            if (k === "w" || e.code === "ArrowUp") this.keys.w = false;
            else if (k === "s" || e.code === "ArrowDown") this.keys.s = false;
            else if (k === "a" || e.code === "ArrowLeft") this.keys.a = false;
            else if (k === "d" || e.code === "ArrowRight") this.keys.d = false;
            else if (e.code === "Space") { this.jumpHeld = false; this.keys.space = false; }
            else if (e.key === "Shift") this.keys.shift = false;
        });
    }

    setupMouse() {
        const el = this.canvasRoot;
        el.addEventListener("pointerdown", (e) => {
            if (e.pointerType === "touch") return;
            this._pointerActive = true;
            this._pointerId = e.pointerId;
            this._lastPointer = { x: e.clientX, y: e.clientY };
            try { el.setPointerCapture(e.pointerId); } catch { }
        });
        el.addEventListener("pointermove", (e) => {
            if (!this._pointerActive || e.pointerId !== this._pointerId) return;
            const dx = e.clientX - this._lastPointer.x;
            const dy = e.clientY - this._lastPointer.y;
            this._lastPointer = { x: e.clientX, y: e.clientY };
            this.yawDelta += dx * 0.005;
            this.pitch = Math.max(-0.2, Math.min(0.9, this.pitch + dy * 0.003));
        });
        el.addEventListener("pointerup", (e) => {
            if (e.pointerId === this._pointerId) { this._pointerActive = false; this._pointerId = null; }
        });
    }

    setupTouch() {
        const el = this.canvasRoot;
        let camPointer = null;
        let camLast = null;
        el.addEventListener("pointerdown", (e) => {
            if (e.pointerType !== "touch") return;
            if (e.clientX > window.innerWidth / 2 && camPointer === null) {
                camPointer = e.pointerId;
                camLast = { x: e.clientX, y: e.clientY };
            }
        });
        el.addEventListener("pointermove", (e) => {
            if (e.pointerId !== camPointer) return;
            const dx = e.clientX - camLast.x;
            const dy = e.clientY - camLast.y;
            camLast = { x: e.clientX, y: e.clientY };
            this.yawDelta += dx * 0.006;
            this.pitch = Math.max(-0.2, Math.min(0.9, this.pitch + dy * 0.004));
        });
        el.addEventListener("pointerup", (e) => {
            if (e.pointerId === camPointer) { camPointer = null; camLast = null; }
        });
        el.addEventListener("pointercancel", (e) => {
            if (e.pointerId === camPointer) { camPointer = null; camLast = null; }
        });
        window.addEventListener("touchstart", () => { this.isTouch = true; }, { once: true, passive: true });
    }

    attachMobileElements({ joystickZone, joystickKnob, jumpBtn, runBtn, dashBtn }) {
        let joyPointer = null;
        const setJoy = (e) => {
            const r = joystickZone.getBoundingClientRect();
            let dx = e.clientX - (r.left + r.width / 2);
            let dy = e.clientY - (r.top + r.height / 2);
            const max = r.width / 2 - 26;
            const d = Math.hypot(dx, dy);
            if (d > max) { dx = (dx / d) * max; dy = (dy / d) * max; }
            joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
            this.joystick.x = dx / max;
            this.joystick.y = dy / max;
        };
        const resetJoy = () => {
            joystickKnob.style.transform = "translate(0,0)";
            this.joystick.x = 0; this.joystick.y = 0;
        };
        joystickZone.addEventListener("pointerdown", (e) => {
            e.preventDefault();
            joyPointer = e.pointerId;
            try { joystickZone.setPointerCapture(e.pointerId); } catch { }
            setJoy(e);
        });
        joystickZone.addEventListener("pointermove", (e) => {
            if (e.pointerId !== joyPointer) return;
            setJoy(e);
        });
        const joyEnd = (e) => {
            if (e.pointerId !== joyPointer) return;
            joyPointer = null; resetJoy();
        };
        joystickZone.addEventListener("pointerup", joyEnd);
        joystickZone.addEventListener("pointercancel", joyEnd);

        let jumpPointer = null;
        jumpBtn.addEventListener("pointerdown", (e) => {
            e.preventDefault();
            jumpPointer = e.pointerId;
            this.touchJump = true;
            this.jumpBufferTimer = this.jumpBufferTime;
            this.jumpHeld = true;
        });
        const jumpEnd = (e) => {
            if (e.pointerId !== jumpPointer) return;
            jumpPointer = null;
            this.touchJump = false;
            this.jumpHeld = false;
        };
        jumpBtn.addEventListener("pointerup", jumpEnd);
        jumpBtn.addEventListener("pointercancel", jumpEnd);

        runBtn.addEventListener("pointerdown", (e) => {
            e.preventDefault();
            this.touchRun = !this.touchRun;
            runBtn.classList.toggle("active", this.touchRun);
        });

        if (dashBtn) {
            dashBtn.addEventListener("pointerdown", (e) => {
                e.preventDefault();
                this.dashEdge = true;
            });
        }
    }

    getMoveVector() {
        let x = 0, z = 0;
        if (this.keys.w) z -= 1;
        if (this.keys.s) z += 1;
        if (this.keys.a) x -= 1;
        if (this.keys.d) x += 1;
        x += this.joystick.x;
        z += this.joystick.y;
        const len = Math.hypot(x, z);
        if (len > 1) { x /= len; z /= len; }
        return { x, z };
    }

    isRunning() { return this.keys.shift || this.touchRun; }

    consumeJump() {
        if (this.jumpBufferTimer > 0) { this.jumpBufferTimer = 0; return true; }
        return false;
    }

    consumeDash() { if (this.dashEdge) { this.dashEdge = false; return true; } return false; }

    consumeYawDelta() { const d = this.yawDelta; this.yawDelta = 0; return d; }

    update(dt) { this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt); }

    reset() {
        this.keys = { w: false, a: false, s: false, d: false, space: false, shift: false };
        this.jumpBufferTimer = 0;
        this.jumpHeld = false;
        this.dashEdge = false;
        this.touchJump = false;
        this.joystick = { x: 0, y: 0 };
    }
}