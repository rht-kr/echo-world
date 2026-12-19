import { SkyRealm } from "./SkyRealm.js";
import { MysticForest } from "./MysticForest.js";
import { Inferno } from "./Inferno.js";
import { AquaDimension } from "./AquaDimension.js";
import { FinalDimension } from "./FinalDimension.js";

export const WORLDS = [SkyRealm, MysticForest, Inferno, AquaDimension, FinalDimension];

export function worldForLevel(levelNumber) {
    const idx = Math.min(4, Math.floor((levelNumber - 1) / 10));
    return WORLDS[idx];
}