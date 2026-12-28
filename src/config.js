const fs = require('fs');
const path = require('path');

const CONFIG_PATH = process.env.WORDCLOCK_CONFIG_PATH || path.join(__dirname, '..', 'config.json');

const DEFAULTS = {
    color: { r: 255, g: 255, b: 255 },
    brightness: 1,       // 0-1, applied to the word LEDs
    dotBrightness: 0.2,  // 0-1, applied to the minute-dot LEDs
    timezone: null,       // IANA zone e.g. "Europe/Zurich"; null = system local time
    events: [],           // special-day events, see src/events.js
    effectCadence: { mode: 'interval', minutes: 30 }, // or { mode: 'random', averageMinutes }
    ambientLight: {
        enabled: false,         // adjust LED brightness based on measured lux
        path: null,             // optional file containing a lux reading
        command: null,          // optional command printing a lux reading
        minLux: 1,              // lux mapped to minBrightness
        maxLux: 500,            // lux mapped to maxBrightness
        minBrightness: 0.1,     // 0-1 lower bound of the auto brightness factor
        maxBrightness: 1,       // 0-1 upper bound of the auto brightness factor
        smoothing: 0.2          // 0-1 exponential smoothing per tick
    }
};

function readConfigFile() {
    try {
        return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
    } catch (err) {
        return {};
    }
}

function readEnvOverrides() {
    const overrides = {};

    if (process.env.WORDCLOCK_COLOR) {
        const [r, g, b] = process.env.WORDCLOCK_COLOR.split(',').map(Number);
        overrides.color = { r, g, b };
    }
    if (process.env.WORDCLOCK_BRIGHTNESS) {
        overrides.brightness = Number(process.env.WORDCLOCK_BRIGHTNESS);
    }
    if (process.env.WORDCLOCK_DOT_BRIGHTNESS) {
        overrides.dotBrightness = Number(process.env.WORDCLOCK_DOT_BRIGHTNESS);
    }
    if (process.env.WORDCLOCK_TIMEZONE) {
        overrides.timezone = process.env.WORDCLOCK_TIMEZONE;
    }

    const ambientLight = {};
    if (process.env.WORDCLOCK_AMBIENT_LIGHT_ENABLED !== undefined) {
        ambientLight.enabled = /^(1|true|yes)$/i.test(process.env.WORDCLOCK_AMBIENT_LIGHT_ENABLED);
    }
    if (process.env.WORDCLOCK_AMBIENT_LIGHT_FILE) {
        ambientLight.path = process.env.WORDCLOCK_AMBIENT_LIGHT_FILE;
    }
    if (process.env.WORDCLOCK_AMBIENT_LIGHT_COMMAND) {
        ambientLight.command = process.env.WORDCLOCK_AMBIENT_LIGHT_COMMAND;
    }
    if (Object.keys(ambientLight).length > 0) {
        overrides.ambientLight = ambientLight;
    }

    return overrides;
}

// Precedence: env vars > config.json > defaults.
function loadConfig() {
    const fileConfig = readConfigFile();
    const envOverrides = readEnvOverrides();
    const config = { ...DEFAULTS, ...fileConfig, ...envOverrides };
    if (envOverrides.ambientLight) {
        config.ambientLight = {
            ...DEFAULTS.ambientLight,
            ...(fileConfig.ambientLight || {}),
            ...envOverrides.ambientLight
        };
    }
    return config;
}

// Persists to config.json, layered on top of the current file contents
// (not the env overrides, so env vars don't get baked into the saved file).
function saveConfig(partial) {
    const next = { ...DEFAULTS, ...readConfigFile(), ...partial };
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(next, null, 2));
    return next;
}

module.exports = { loadConfig, saveConfig, DEFAULTS, CONFIG_PATH };
