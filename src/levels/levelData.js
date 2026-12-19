import * as THREE from "three";

function mulberry32(a) {
    return function () {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export function generateLevel(levelNumber) {
    const worldIndex = Math.floor((levelNumber - 1) / 10);
    const levelInWorld = ((levelNumber - 1) % 10) + 1;
    const isBoss = levelInWorld === 10;
    const rng = mulberry32(levelNumber * 7919 + 1337);

    const level = {
        number: levelNumber, worldIndex, levelInWorld, isBoss,
        platforms: [], crystals: [], checkpoints: [], hazards: [], enemies: [],
        startPos: new THREE.Vector3(0, 0.3, 0), goal: null, boss: null
    };

    level.platforms.push({ x: 0, y: 0, z: 0, w: 7, h: 0.6, d: 7 });
    level.checkpoints.push({ x: 0, y: 0.3, z: 0 });

    const difficulty = levelInWorld / 10;
    const numPlatforms = Math.floor(7 + difficulty * 5 + worldIndex);
    let prevX = 0, prevY = 0, prevZ = 0, prevD = 7;

    for (let i = 0; i < numPlatforms; i++) {
        const gap = 1.5 + rng() * (1.5 + difficulty * 1.5);
        const step = prevD / 2 + gap + 2;
        const newX = prevX + (rng() - 0.5) * (3 + difficulty * 4);
        const newY = Math.max(0, prevY + (rng() - 0.4) * (1.5 + difficulty * 2));
        const newZ = prevZ - step;
        const w = 4 + rng() * 2;
        const d = 4 + rng() * 2;

        const platform = { x: newX, y: newY, z: newZ, w, h: 0.6, d };

        if (rng() > 0.65 && i > 0 && difficulty > 0.25 && !isBoss) {
            platform.moving = true;
            platform.axis = rng() > 0.5 ? "x" : "y";
            platform.range = 1.5 + rng() * (1 + difficulty * 2);
            platform.speed = 0.6 + rng() * 0.6;
            platform.phase = rng() * Math.PI * 2;
        }

        level.platforms.push(platform);

        if (rng() > 0.25) {
            level.crystals.push({
                x: newX + (rng() - 0.5) * 2,
                y: newY + 1.5,
                z: newZ + (rng() - 0.5) * 2,
                collected: false, isBossCrystal: false
            });
        }

        if (i % 3 === 2 || (i === numPlatforms - 1 && !isBoss)) {
            level.checkpoints.push({ x: newX, y: newY + 0.3, z: newZ });
        }

        if (rng() > 0.55 && i > 0 && difficulty > 0.2 && !isBoss) {
            level.hazards.push({
                x: newX + (rng() - 0.5) * 2,
                y: newY + 1.2,
                z: newZ + (rng() - 0.5) * 2,
                size: 0.45, spin: 1 + rng() * 3, axis: rng() > 0.5 ? "y" : "x"
            });
        }

        if (i > 1 && rng() > 0.5 - worldIndex * 0.05 && !isBoss) {
            const types = worldIndex >= 3 ? ["flyer", "patrol", "hopper"] : ["hopper", "patrol"];
            const type = types[Math.floor(rng() * types.length)];
            level.enemies.push({
                type, x: newX, y: newY + 0.9, z: newZ,
                range: 2 + rng() * 2, speed: 1.4 + rng() * 1.4
            });
        }

        prevX = newX; prevY = newY; prevZ = newZ; prevD = d;
    }

    if (isBoss) {
        const arenaX = prevX;
        const arenaY = Math.max(0, prevY);
        const arenaZ = prevZ - prevD / 2 - 10;
        level.platforms.push({ x: arenaX, y: arenaY, z: arenaZ, w: 18, h: 0.6, d: 18 });
        level.checkpoints.push({ x: arenaX, y: arenaY + 0.3, z: arenaZ + 7 });
        level.boss = {
            x: arenaX, y: arenaY + 2, z: arenaZ,
            hp: 3, maxHp: 3, radius: 1.5, defeated: false,
            state: "idle", stateTimer: 0, initialY: arenaY + 2,
            arenaX, arenaY, arenaZ, arenaHalf: 8
        };
        for (let i = 0; i < 4; i++) {
            const angle = (i / 4) * Math.PI * 2 + 0.4;
            level.crystals.push({
                x: arenaX + Math.cos(angle) * 6,
                y: arenaY + 1.5,
                z: arenaZ + Math.sin(angle) * 6,
                collected: false, isBossCrystal: true
            });
        }
        level.goal = { x: arenaX, y: arenaY + 1, z: arenaZ, requiresBossDefeat: true };
    } else {
        const goalZ = prevZ - prevD / 2 - 4;
        level.platforms.push({ x: prevX, y: prevY, z: goalZ, w: 5, h: 0.6, d: 5 });
        level.goal = { x: prevX, y: prevY + 1, z: goalZ, requiresBossDefeat: false };
    }

    return level;
}