import * as THREE from "three";

const cache = {};
let globalAnisotropy = 4;

export function setTextureAnisotropy(a) { globalAnisotropy = a; }

function makeCanvas(size = 256) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    return c;
}

function canvasToTex(canvas, repeatX = 2, repeatY = 2, isColor = true) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = globalAnisotropy;
    return tex;
}

function heightToNormal(heightCanvas, strength = 2) {
    const size = heightCanvas.width;
    const hctx = heightCanvas.getContext("2d");
    const src = hctx.getImageData(0, 0, size, size).data;
    const out = makeCanvas(size);
    const octx = out.getContext("2d");
    const img = octx.createImageData(size, size);
    const d = img.data;

    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const i = (y * size + x) * 4;
            const left = ((y * size + ((x - 1 + size) % size)) * 4);
            const right = ((y * size + ((x + 1) % size)) * 4);
            const top = (((y - 1 + size) % size) * size + x) * 4;
            const bottom = (((y + 1) % size) * size + x) * 4;

            const dx = (src[left] - src[right]) / 255 * strength;
            const dy = (src[top] - src[bottom]) / 255 * strength;

            const nx = dx;
            const ny = dy;
            const nz = 1;
            const len = Math.sqrt(nx * nx + ny * ny + nz * nz);

            d[i] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
            d[i + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
            d[i + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
            d[i + 3] = 255;
        }
    }
    octx.putImageData(img, 0, 0);
    return out;
}

function drawHeight(type, canvas) {
    const ctx = canvas.getContext("2d");
    const s = canvas.width;

    if (type === "wood") {
        ctx.fillStyle = "#808080";
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 30; i++) {
            ctx.strokeStyle = `rgba(${Math.random() > 0.5 ? 255 : 0},${Math.random() > 0.5 ? 255 : 0},${Math.random() > 0.5 ? 255 : 0},0.4)`;
            ctx.lineWidth = 1 + Math.random() * 3;
            ctx.beginPath();
            const y = Math.random() * s;
            ctx.moveTo(0, y);
            ctx.bezierCurveTo(s / 3, y + Math.random() * 10 - 5, 2 * s / 3, y + Math.random() * 10 - 5, s, y);
            ctx.stroke();
        }
    } else if (type === "rock") {
        ctx.fillStyle = "#808080";
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 500; i++) {
            const v = 100 + Math.random() * 100;
            ctx.fillStyle = `rgb(${v},${v},${v})`;
            ctx.beginPath();
            ctx.arc(Math.random() * s, Math.random() * s, 2 + Math.random() * 6, 0, Math.PI * 2);
            ctx.fill();
        }
    } else if (type === "grass") {
        ctx.fillStyle = "#808080";
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 800; i++) {
            const v = 140 + Math.random() * 100;
            ctx.fillStyle = `rgb(${v},${v},${v})`;
            ctx.fillRect(Math.random() * s, Math.random() * s, 1, 4 + Math.random() * 8);
        }
    } else if (type === "metal") {
        ctx.fillStyle = "#909090";
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 16; i++) {
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc((i % 4) * 64 + 32, Math.floor(i / 4) * 64 + 32, 4, 0, Math.PI * 2);
            ctx.fill();
        }
    } else if (type === "lava") {
        ctx.fillStyle = "#202020";
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 25; i++) {
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 3 + Math.random() * 5;
            ctx.beginPath();
            let x = Math.random() * s, y = Math.random() * s;
            ctx.moveTo(x, y);
            for (let j = 0; j < 5; j++) {
                x += Math.random() * 40 - 20;
                y += Math.random() * 40 - 20;
                ctx.lineTo(x, y);
            }
            ctx.stroke();
        }
    } else {
        ctx.fillStyle = "#808080";
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 200; i++) {
            const v = 120 + Math.random() * 80;
            ctx.fillStyle = `rgb(${v},${v},${v})`;
            ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2);
        }
    }
}

export function makeTexture(type, options = {}) {
    const key = type + JSON.stringify(options);
    if (cache[key]) return cache[key];

    const size = 256;
    const canvas = makeCanvas(size);
    const ctx = canvas.getContext("2d");

    if (type === "wood") {
        ctx.fillStyle = "#6a4a2a";
        ctx.fillRect(0, 0, size, size);
        for (let i = 0; i < 50; i++) {
            ctx.strokeStyle = `rgba(${Math.random() > 0.5 ? 30 : 60},${Math.random() > 0.5 ? 20 : 40},10,${0.15 + Math.random() * 0.25})`;
            ctx.lineWidth = 1 + Math.random() * 2.5;
            ctx.beginPath();
            const y = Math.random() * size;
            ctx.moveTo(0, y);
            ctx.bezierCurveTo(size / 3, y + Math.random() * 12 - 6, 2 * size / 3, y + Math.random() * 12 - 6, size, y);
            ctx.stroke();
        }
        for (let i = 0; i < 8; i++) {
            ctx.fillStyle = "rgba(30,15,5,0.35)";
            ctx.beginPath();
            ctx.ellipse(Math.random() * size, Math.random() * size, 4 + Math.random() * 5, 2 + Math.random() * 3, 0, 0, Math.PI * 2);
            ctx.fill();
        }
    } else if (type === "rock") {
        ctx.fillStyle = "#7a7a88";
        ctx.fillRect(0, 0, size, size);
        for (let i = 0; i < 900; i++) {
            const shade = Math.random() * 60 - 30;
            ctx.fillStyle = `rgba(${122 + shade},${122 + shade},${136 + shade},0.55)`;
            ctx.fillRect(Math.random() * size, Math.random() * size, 2 + Math.random() * 5, 2 + Math.random() * 5);
        }
        for (let i = 0; i < 15; i++) {
            ctx.strokeStyle = "rgba(20,20,30,0.4)";
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(Math.random() * size, Math.random() * size);
            ctx.lineTo(Math.random() * size, Math.random() * size);
            ctx.stroke();
        }
    } else if (type === "grass") {
        ctx.fillStyle = "#2f7a42";
        ctx.fillRect(0, 0, size, size);
        for (let i = 0; i < 1600; i++) {
            const g = 90 + Math.random() * 130;
            ctx.fillStyle = `rgba(${25 + Math.random() * 40},${g},${30 + Math.random() * 40},0.75)`;
            ctx.fillRect(Math.random() * size, Math.random() * size, 1 + Math.random() * 2, 3 + Math.random() * 6);
        }
        for (let i = 0; i < 10; i++) {
            ctx.fillStyle = `rgba(80,50,25,${0.2 + Math.random() * 0.2})`;
            ctx.beginPath();
            ctx.arc(Math.random() * size, Math.random() * size, 8 + Math.random() * 15, 0, Math.PI * 2);
            ctx.fill();
        }
    } else if (type === "metal") {
        ctx.fillStyle = "#4a525a";
        ctx.fillRect(0, 0, size, size);
        for (let i = 0; i < 400; i++) {
            ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.1})`;
            ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
        }
        for (let i = 0; i < 16; i++) {
            const cx = (i % 4) * 64 + 32;
            const cy = Math.floor(i / 4) * 64 + 32;
            ctx.fillStyle = "rgba(200,200,210,0.7)";
            ctx.beginPath();
            ctx.arc(cx, cy, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "rgba(15,15,20,0.6)";
            ctx.beginPath();
            ctx.arc(cx, cy, 2, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.strokeStyle = "rgba(20,20,25,0.7)";
        ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
            ctx.beginPath();
            ctx.moveTo(0, i * 64);
            ctx.lineTo(size, i * 64);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(i * 64, 0);
            ctx.lineTo(i * 64, size);
            ctx.stroke();
        }
    } else if (type === "lava") {
        ctx.fillStyle = "#1a0500";
        ctx.fillRect(0, 0, size, size);
        for (let i = 0; i < 25; i++) {
            ctx.strokeStyle = `rgba(255,${60 + Math.random() * 130},0,${0.5 + Math.random() * 0.5})`;
            ctx.lineWidth = 2 + Math.random() * 5;
            ctx.beginPath();
            let x = Math.random() * size, y = Math.random() * size;
            ctx.moveTo(x, y);
            for (let j = 0; j < 7; j++) {
                x += Math.random() * 45 - 22;
                y += Math.random() * 45 - 22;
                ctx.lineTo(x, y);
            }
            ctx.stroke();
        }
        for (let i = 0; i < 5; i++) {
            const cx = Math.random() * size;
            const cy = Math.random() * size;
            const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, 30);
            rg.addColorStop(0, "rgba(255,200,50,0.8)");
            rg.addColorStop(1, "rgba(255,100,0,0)");
            ctx.fillStyle = rg;
            ctx.fillRect(cx - 30, cy - 30, 60, 60);
        }
    } else if (type === "water") {
        ctx.fillStyle = "#0a3a5a";
        ctx.fillRect(0, 0, size, size);
        for (let i = 0; i < 250; i++) {
            ctx.fillStyle = `rgba(100,${150 + Math.random() * 90},${200 + Math.random() * 55},${Math.random() * 0.4})`;
            ctx.beginPath();
            ctx.arc(Math.random() * size, Math.random() * size, 2 + Math.random() * 5, 0, Math.PI * 2);
            ctx.fill();
        }
        for (let i = 0; i < 10; i++) {
            ctx.strokeStyle = `rgba(150,220,255,${0.2 + Math.random() * 0.3})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            const y = Math.random() * size;
            ctx.moveTo(0, y);
            for (let x = 0; x < size; x += 20) {
                ctx.lineTo(x, y + Math.sin(x * 0.05) * 5);
            }
            ctx.stroke();
        }
    } else if (type === "snow") {
        ctx.fillStyle = "#dde8f5";
        ctx.fillRect(0, 0, size, size);
        for (let i = 0; i < 500; i++) {
            ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.9})`;
            ctx.fillRect(Math.random() * size, Math.random() * size, 1 + Math.random() * 2, 1 + Math.random() * 2);
        }
    } else if (type === "fabric") {
        ctx.fillStyle = options.color || "#21c9ff";
        ctx.fillRect(0, 0, size, size);
        for (let y = 0; y < size; y += 3) {
            for (let x = 0; x < size; x += 3) {
                if ((x + y) % 6 === 0) {
                    ctx.fillStyle = "rgba(0,0,0,0.08)";
                    ctx.fillRect(x, y, 2, 2);
                }
            }
        }
        for (let i = 0; i < 500; i++) {
            ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.06})`;
            ctx.fillRect(Math.random() * size, Math.random() * size, 4, 4);
        }
    } else if (type === "skin") {
        ctx.fillStyle = options.color || "#f5c896";
        ctx.fillRect(0, 0, size, size);
        for (let i = 0; i < 800; i++) {
            ctx.fillStyle = `rgba(${240 + Math.random() * 15},${190 + Math.random() * 20},${140 + Math.random() * 20},${Math.random() * 0.08})`;
            ctx.fillRect(Math.random() * size, Math.random() * size, 3, 3);
        }
    } else if (type === "hair") {
        ctx.fillStyle = options.color || "#2a1a0a";
        ctx.fillRect(0, 0, size, size);
        for (let i = 0; i < 500; i++) {
            ctx.strokeStyle = `rgba(${40 + Math.random() * 40},${25 + Math.random() * 25},${10 + Math.random() * 15},0.6)`;
            ctx.lineWidth = 0.5 + Math.random() * 1.5;
            ctx.beginPath();
            const x = Math.random() * size;
            const y = Math.random() * size;
            ctx.moveTo(x, y);
            ctx.lineTo(x + Math.random() * 4 - 2, y + 8 + Math.random() * 8);
            ctx.stroke();
        }
    } else {
        ctx.fillStyle = options.color || "#ffffff";
        ctx.fillRect(0, 0, size, size);
    }

    const albedo = canvasToTex(canvas, options.repeatX || 2, options.repeatY || 2, true);

    const heightCanvas = makeCanvas(size);
    drawHeight(type, heightCanvas);
    const normalCanvas = heightToNormal(heightCanvas, 1.5);
    const normal = canvasToTex(normalCanvas, options.repeatX || 2, options.repeatY || 2, false);

    const roughCanvas = makeCanvas(size);
    const rctx = roughCanvas.getContext("2d");
    rctx.fillStyle = type === "metal" ? "#404040" : type === "water" ? "#202020" : "#c0c0c0";
    rctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 600; i++) {
        const v = 100 + Math.random() * 100;
        rctx.fillStyle = `rgba(${v},${v},${v},0.3)`;
        rctx.fillRect(Math.random() * size, Math.random() * size, 3, 3);
    }
    const roughness = canvasToTex(roughCanvas, options.repeatX || 2, options.repeatY || 2, false);

    const result = { map: albedo, normalMap: normal, roughnessMap: roughness };
    cache[key] = result;
    return result;
}

export function makeSimpleTexture(type, options = {}) {
    return makeTexture(type, options).map;
}

export function disposeTextures() {
    Object.values(cache).forEach((set) => {
        Object.values(set).forEach((t) => t && t.dispose && t.dispose());
    });
    Object.keys(cache).forEach((k) => delete cache[k]);
}