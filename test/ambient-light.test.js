const { test, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { parseLux, readAmbientLux } = require('../src/ambient-light');
const { brightnessFromLux, createAutoBrightness } = require('../src/auto-brightness');

const tempFiles = [];
afterEach(() => {
    for (const file of tempFiles.splice(0)) {
        fs.rmSync(file, { force: true });
    }
    delete process.env.WORDCLOCK_AMBIENT_LIGHT_FILE;
    delete process.env.WORDCLOCK_AMBIENT_LIGHT_COMMAND;
});

function writeTempLux(content) {
    const file = path.join(os.tmpdir(), `wordclock-lux-${process.pid}-${tempFiles.length}.txt`);
    fs.writeFileSync(file, content);
    tempFiles.push(file);
    return file;
}

test('parseLux accepts non-negative numbers and rejects invalid values', () => {
    assert.equal(parseLux('42.5\n'), 42.5);
    assert.equal(parseLux('0'), 0);
    assert.equal(parseLux('not-a-number'), null);
    assert.equal(parseLux('-3'), null);
});

test('readAmbientLux reads a lux file and returns null when unavailable', () => {
    const file = writeTempLux('123 lux\n');
    assert.equal(readAmbientLux({ path: file }), 123);
    assert.equal(readAmbientLux({ path: file + '.missing' }), null);
});

test('readAmbientLux supports an external sensor command and env path', () => {
    assert.equal(readAmbientLux({ command: 'node -e "console.log(75)"' }), 75);
    assert.equal(readAmbientLux({ command: 'node -e "console.log(\'bad\')"' }), null);

    const file = writeTempLux('18\n');
    process.env.WORDCLOCK_AMBIENT_LIGHT_FILE = file;
    assert.equal(readAmbientLux(), 18);
});

test('brightnessFromLux maps lux logarithmically within bounds', () => {
    const settings = { minLux: 1, maxLux: 500, minBrightness: 0.1, maxBrightness: 1 };
    assert.equal(brightnessFromLux(null, settings), null);
    assert.equal(brightnessFromLux(0.01, settings), 0.1);
    assert.equal(brightnessFromLux(1, settings), 0.1);
    assert.equal(brightnessFromLux(500, settings), 1);
    assert.equal(brightnessFromLux(5000, settings), 1);

    const dim = brightnessFromLux(5, settings);
    const bright = brightnessFromLux(100, settings);
    assert.ok(dim > 0.1 && dim < bright && bright < 1);
});

test('createAutoBrightness smooths transitions and keeps last value on missing readings', () => {
    const settings = { minLux: 1, maxLux: 500, minBrightness: 0.1, maxBrightness: 1, smoothing: 0.5 };
    const auto = createAutoBrightness();
    assert.equal(auto.update(null, settings), null);

    const first = auto.update(500, settings);
    assert.equal(first, 1);
    const second = auto.update(1, settings);
    assert.equal(second, 0.55);
    assert.equal(auto.update(null, settings), null);
    assert.equal(auto.value, 0.55);
});
