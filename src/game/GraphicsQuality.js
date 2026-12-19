export const QUALITY_PRESETS = {
    low: {
        label: "Low",
        pixelRatio: 1,
        antialias: false,
        shadows: false,
        shadowMapSize: 512,
        envMap: false,
        toneMapping: true,
        toneExposure: 0.85,
        postProcess: false,
        particleScale: 0.5,
        weatherScale: 0.5,
        dustEnabled: false,
        maxLights: 2,
        anisotropy: 1
    },
    medium: {
        label: "Medium",
        pixelRatio: 1.5,
        antialias: true,
        shadows: false,
        shadowMapSize: 1024,
        envMap: true,
        toneMapping: true,
        toneExposure: 1.0,
        postProcess: true,
        particleScale: 0.75,
        weatherScale: 0.75,
        dustEnabled: true,
        maxLights: 4,
        anisotropy: 4
    },
    high: {
        label: "High",
        pixelRatio: 2,
        antialias: true,
        shadows: true,
        shadowMapSize: 2048,
        envMap: true,
        toneMapping: true,
        toneExposure: 1.0,
        postProcess: true,
        particleScale: 1.0,
        weatherScale: 1.0,
        dustEnabled: true,
        maxLights: 6,
        anisotropy: 8
    },
    ultra: {
        label: "Ultra",
        pixelRatio: 2,
        antialias: true,
        shadows: true,
        shadowMapSize: 4096,
        envMap: true,
        toneMapping: true,
        toneExposure: 1.1,
        postProcess: true,
        particleScale: 1.25,
        weatherScale: 1.25,
        dustEnabled: true,
        maxLights: 8,
        anisotropy: 16
    }
};

export function detectQuality() {
    try {
        const ua = navigator.userAgent;
        const isMobile = /iPhone|iPad|iPod|Android/i.test(ua);
        if (isMobile) return "low";
        const cores = navigator.hardwareConcurrency || 4;
        const ram = navigator.deviceMemory || 4;
        if (cores >= 8 && ram >= 8) return "high";
        if (cores >= 4 && ram >= 4) return "medium";
        return "low";
    } catch {
        return "medium";
    }
}

export function getQuality(name) {
    return QUALITY_PRESETS[name] || QUALITY_PRESETS.medium;
}