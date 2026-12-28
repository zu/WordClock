function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

// Map lux to a brightness factor logarithmically so both dim rooms (~1-10 lux)
// and daylight (~100-1000 lux) produce useful changes.
function brightnessFromLux(lux, settings = {}) {
    const minLux = settings.minLux ?? 1;
    const maxLux = settings.maxLux ?? 500;
    const minBrightness = settings.minBrightness ?? 0.1;
    const maxBrightness = settings.maxBrightness ?? 1;

    if (lux === null || lux === undefined || !Number.isFinite(lux)) {
        return null;
    }
    if (maxLux <= minLux) {
        return clamp(maxBrightness, 0, 1);
    }

    const lower = Math.log10(Math.max(minLux, 0.0001));
    const upper = Math.log10(maxLux);
    const t = (Math.log10(Math.max(lux, minLux)) - lower) / (upper - lower);
    return clamp(minBrightness + clamp(t, 0, 1) * (maxBrightness - minBrightness), 0, 1);
}

function createAutoBrightness() {
    let current = null;

    return {
        update(lux, settings = {}) {
            const target = brightnessFromLux(lux, settings);
            if (target === null) {
                return null;
            }
            const smoothing = clamp(settings.smoothing ?? 0.2, 0, 1);
            current = current === null ? target : current + (target - current) * smoothing;
            return current;
        },
        get value() {
            return current;
        }
    };
}

module.exports = { brightnessFromLux, createAutoBrightness, clamp };
