const fs = require('node:fs');
const { execFileSync } = require('node:child_process');

// Linux IIO illuminance sensors (e.g. BH1750, TSL2561, VEML7700 on a Raspberry Pi).
const IIO_SENSOR_PATHS = [
    '/sys/bus/iio/devices/iio:device0/in_illuminance_input',
    '/sys/bus/iio/devices/iio:device1/in_illuminance_input',
    '/sys/bus/iio/devices/iio:device2/in_illuminance_input'
];

function parseLux(raw) {
    const value = Number(String(raw).trim().split(/\s+/)[0]);
    return Number.isFinite(value) && value >= 0 ? value : null;
}

function findSensorPath() {
    if (process.env.WORDCLOCK_AMBIENT_LIGHT_FILE) {
        return process.env.WORDCLOCK_AMBIENT_LIGHT_FILE;
    }
    for (const candidate of IIO_SENSOR_PATHS) {
        if (fs.existsSync(candidate)) {
            return candidate;
        }
    }
    return null;
}

// Returns lux as a number, or null when no sensor is available or reading fails.
function readAmbientLux(options = {}) {
    const command = options.command || process.env.WORDCLOCK_AMBIENT_LIGHT_COMMAND;
    if (command) {
        try {
            return parseLux(execFileSync(command, {
                encoding: 'utf8',
                timeout: 1000,
                shell: true
            }));
        } catch (err) {
            return null;
        }
    }

    const sensorPath = options.path || findSensorPath();
    if (!sensorPath) {
        return null;
    }
    try {
        return parseLux(fs.readFileSync(sensorPath, 'utf8'));
    } catch (err) {
        return null;
    }
}

module.exports = { readAmbientLux, parseLux, findSensorPath, IIO_SENSOR_PATHS };
