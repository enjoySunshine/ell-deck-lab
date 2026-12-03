import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import concaveman from '../index.js';
import pointInPolygon from 'point-in-polygon';

// 乙、甲、己、戊、丁、丙 (deck itself, clockwise in math coordinates)
const DECK = [[6, 0], [0, 0], [0, 6], [2, 6], [2, 2], [6, 2]];
const DING = [2, 2];

const ring1 = concaveman(DECK.map(p => p.slice()), 1, 0);
const ring2 = concaveman(DECK.map(p => p.slice()), 2, 0);

function area(ring) {
    let sum = 0;
    for (let i = 0; i < ring.length - 1; i++) {
        sum += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
    }
    return sum / 2;
}

function distinctCorners(ring) {
    const corners = ring.slice(0, -1);
    assert.deepEqual(ring[ring.length - 1], ring[0]);
    return corners;
}

test('deck is the L shape with area 20 inside a 36 frame and a 16 notch', () => {
    assert.deepEqual(DECK, [[6, 0], [0, 0], [0, 6], [2, 6], [2, 2], [6, 2]]);
    assert.equal(Math.abs(area([...DECK, DECK[0]])), 20);
    assert.equal(6 * 6 - 4 * 4, 20);
});

test('concavity 1 keeps all six corners and area -20', () => {
    assert.equal(ring1.length, 7); // 6 corners plus the repeated 乙
    assert.equal(ring1[ring1.length - 1][0], 6);
    assert.equal(ring1[ring1.length - 1][1], 0);
    assert.equal(distinctCorners(ring1).length, 6);
    assert.equal(area(ring1), -20);
    assert.deepEqual(distinctCorners(ring1), [[6, 0], [0, 0], [0, 6], [2, 6], DING, [6, 2]]);
});

test('concavity 2 drops 丁 and connects 戊 straight to 丙 with area -28', () => {
    assert.equal(ring2.length, 6); // 5 corners plus the repeated 乙
    assert.equal(distinctCorners(ring2).length, 5);
    assert.equal(area(ring2), -28);
    assert.equal(ring2.some(p => p[0] === DING[0] && p[1] === DING[1]), false);
    assert.deepEqual(distinctCorners(ring2), [[6, 0], [0, 0], [0, 6], [2, 6], [6, 2]]);
    assert.equal(Math.abs(area(ring2)) - Math.abs(area(ring1)), 8);
    assert.equal(Math.abs(area([DING, [2, 6], [6, 2], DING])), 8); // 4 x 4 / 2
    assert.equal(36 - Math.abs(area(ring2)), 8); // frame area left outside both rings
});

test('chamfer length is sqrt(32), between thresholds 5 and 6', () => {
    const diag = Math.hypot(6 - 2, 2 - 6);
    assert.equal(Math.abs(diag - Math.sqrt(32)), 0);
    assert.ok(diag > 5 && diag < 6);

    const rounded = 5.6569;
    assert.ok(rounded * rounded > 32);
    assert.ok(rounded * rounded - 32 < 0.001);

    const withFive = concaveman(DECK.map(p => p.slice()), 1, 5);
    assert.equal(withFive.length, 7);
    assert.equal(area(withFive), -20);

    const withSix = concaveman(DECK.map(p => p.slice()), 1, 6);
    assert.deepEqual(withSix, ring2);

    const withRounded = concaveman(DECK.map(p => p.slice()), 1, rounded);
    assert.deepEqual(withRounded, ring2);
});

test('point membership differs between the two rings', () => {
    const inside = (p, ring) => pointInPolygon(p, ring);
    const cases = [
        [[1, 1], true, true],   // deck lower-left
        [[5, 1], true, true],   // bottom arm
        [[3, 3], false, true],  // only inside the loosened ring
        [[2, 4], false, true],  // hugs the 戊-丁 inner edge
        [[4, 4], false, false], // chamfer midpoint, on the edge: inside neither
        [DING, false, true]     // 丁 is a corner of ring 1 yet outside it
    ];
    for (const [p, in1, in2] of cases) {
        assert.equal(inside(p, ring1), in1, `ring1 ${p}`);
        assert.equal(inside(p, ring2), in2, `ring2 ${p}`);
    }
});

test('both rings are drawn on the same deck page', () => {
    const page = readFileSync(new URL('../viz/deck.html', import.meta.url), 'utf8');
    const svg = readFileSync(new URL('../viz/deck.svg', import.meta.url), 'utf8');
    for (const name of ['甲', '乙', '丙', '丁', '戊', '己']) {
        assert.ok(page.includes(name), `page shows ${name}`);
        assert.ok(svg.includes(name), `svg shows ${name}`);
    }
    assert.ok(page.includes('凹度 1') && page.includes('凹度 2'));

    // both rings share the deck's start/end corner 乙 = (6, 0) → pixel (540, 540)
    const rings = [...page.matchAll(/<polygon points="([^"]+)" fill="none"/g)].map(m => m[1]);
    assert.equal(rings.length, 2);
    for (const ring of rings) {
        assert.ok(ring.startsWith('540,540 ') && ring.endsWith(' 540,540'));
    }
    // ring 1 keeps 丁 (2, 2) → (220, 380); ring 2 goes 戊 (2, 6) → (220, 60) to 丙 (6, 2) → (540, 380)
    assert.ok(rings[0].includes('220,380'));
    assert.ok(rings[1].includes('220,60 540,380'));
    assert.ok(!rings[1].includes('220,380'));
});
