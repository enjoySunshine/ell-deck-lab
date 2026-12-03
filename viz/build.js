import {writeFileSync} from 'node:fs';
import concaveman from '../index.js';
import pointInPolygon from 'point-in-polygon';

// The L-shaped deck: outer frame is 6 x 6 (36), the missing 4 x 4 corner (16)
// leaves the deck itself with area 20. Order follows 乙、甲、己、戊、丁、丙.
const DECK = [[6, 0], [0, 0], [0, 6], [2, 6], [2, 2], [6, 2]];
const NAMES = {
    '6,0': '乙', '0,0': '甲', '0,6': '己', '2,6': '戊', '2,2': '丁', '6,2': '丙'
};

const ring1 = concaveman(DECK.map(p => p.slice()), 1, 0);
const ring2 = concaveman(DECK.map(p => p.slice()), 2, 0);

const SAMPLES = [
    {p: [1, 1], note: '两圈都在'},
    {p: [5, 1], note: '两圈都在'},
    {p: [3, 3], note: '只在凹度 2'},
    {p: [2, 4], note: '只在凹度 2'},
    {p: [4, 4], note: '两圈都不在'}
];

const SCALE = 80;
const MARGIN = 60;
const px = x => MARGIN + x * SCALE;
const py = y => MARGIN + (6 - y) * SCALE;
const coord = p => [px(p[0]), py(p[1])];
const pointsAttr = ring => ring.map(p => coord(p).join(',')).join(' ');

function signedArea(ring) {
    let sum = 0;
    for (let i = 0; i < ring.length - 1; i++) {
        sum += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
    }
    return sum / 2;
}

function outsideCount(p) {
    return [!pointInPolygon(p, ring1), !pointInPolygon(p, ring2)];
}

const sampleMarks = SAMPLES.map(({p, note}) => {
    const [inside1, inside2] = [pointInPolygon(p, ring1), pointInPolygon(p, ring2)];
    const [x, y] = coord(p);
    const both = inside1 && inside2;
    const only2 = !inside1 && inside2;
    const fill = both ? '#2f9e44' : only2 ? '#e8590c' : '#ffffff';
    const stroke = both || only2 ? '#ffffff' : '#212529';
    const mark = both || only2 ?
        `<circle cx="${x}" cy="${y}" r="9" fill="${fill}" stroke="${stroke}" stroke-width="2"/>` :
        `<circle cx="${x}" cy="${y}" r="9" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-dasharray="3 3"/>` +
          `<text x="${x}" y="${y + 4}" text-anchor="middle" font-size="12" fill="#212529">×</text>`;
    return `${mark}<text x="${x + 14}" y="${y + 4}" font-size="11" fill="#343a40">(${p[0]}, ${p[1]}) ${note}</text>`;
}).join('\n');

const cornerLabels = Object.keys(NAMES).map((key) => {
    const p = key.split(',').map(Number);
    const [x, y] = coord(p);
    const anchors = {
        '0,0': [x - 8, y + 16, 'end'],
        '6,0': [x + 8, y + 16, 'start'],
        '6,2': [x - 10, y - 8, 'end'],
        '2,2': [x + 8, y + 18, 'start'],
        '2,6': [x - 8, y - 8, 'end'],
        '0,6': [x - 8, y - 8, 'end']
    }[key];
    const color = key === '2,2' ? '#1f6feb' : '#212529';
    return `<text x="${anchors[0]}" y="${anchors[1]}" text-anchor="${anchors[2]}" font-size="15" fill="${color}">${NAMES[key]}</text>`;
}).join('\n');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -40 600 650" width="600" height="650" font-family="sans-serif">
  <rect x="0" y="-40" width="600" height="650" fill="#ffffff"/>

  <text x="300" y="-14" text-anchor="middle" font-size="12" fill="#868e96">外框 6 × 6 = 36</text>

  <rect x="${MARGIN}" y="${MARGIN}" width="${6 * SCALE}" height="${6 * SCALE}"
        fill="none" stroke="#adb5bd" stroke-width="1" stroke-dasharray="6 4"/>

  <rect x="${px(2)}" y="${py(6)}" width="${4 * SCALE}" height="${4 * SCALE}"
        fill="#f8f9fa" stroke="#adb5bd" stroke-width="1" stroke-dasharray="6 4"/>
  <text x="${px(4.6)}" y="${py(5.75)}" text-anchor="middle" font-size="12" fill="#868e96">缺块 4 × 4 = 16</text>

  <polygon points="${pointsAttr(DECK)}" fill="#cfe3f3" stroke="none"/>
  <text x="${px(1)}" y="${py(5)}" text-anchor="middle" font-size="12" fill="#1864ab">台板 20 = 36 − 16</text>

  <polygon points="${pointsAttr([[2, 2], [2, 6], [6, 2]])}" fill="#f8d7bd" fill-opacity="0.95" stroke="none"/>
  <text x="${px(4.3)}" y="${py(2.5)}" text-anchor="middle" font-size="11" fill="#c2410c">多出的 8 = 4 × 4 ÷ 2</text>

  <polygon points="${pointsAttr(ring1)}" fill="none" stroke="#1f6feb" stroke-width="4" stroke-linejoin="round"/>
  <polygon points="${pointsAttr(ring2)}" fill="none" stroke="#d9480f" stroke-width="2.5" stroke-dasharray="8 5" stroke-linejoin="round"/>

  <text x="300" y="570" text-anchor="middle" font-size="12" fill="#1f6feb">凹度 1：6 角，面积 20，丁在圈上（蓝实线）</text>
  <text x="300" y="590" text-anchor="middle" font-size="12" fill="#d9480f">凹度 2：5 角，面积 28，丁离圈（橙虚线）</text>

  ${cornerLabels}
  ${sampleMarks}
</svg>
`;

writeFileSync(new URL('./deck.svg', import.meta.url), svg);

const rows = SAMPLES.map(({p, note}) => {
    const [inside1, inside2] = [pointInPolygon(p, ring1), pointInPolygon(p, ring2)];
    const yes = v => v ? '在' : '不在';
    return `<tr><td>(${p[0]}, ${p[1]})</td><td>${yes(inside1)}</td><td>${yes(inside2)}</td><td>${note}</td></tr>`;
}).join('\n        ');

const html = `<!doctype html>
<html lang="zh">
<head>
<meta charset="utf-8">
<title>L 形台板：凹度 1 与凹度 2</title>
<style>
    body { margin: 0 auto; max-width: 960px; padding: 24px; font-family: system-ui, sans-serif; color: #212529; }
    h1 { font-size: 20px; margin: 0 0 4px; }
    p.lead { margin: 0 0 16px; color: #495057; }
    svg { display: block; border: 1px solid #dee2e6; border-radius: 6px; max-width: 100%; height: auto; }
    table { border-collapse: collapse; margin: 16px 0; }
    th, td { border: 1px solid #dee2e6; padding: 4px 12px; text-align: left; }
    th { background: #f1f3f5; }
    code { background: #f1f3f5; padding: 1px 5px; border-radius: 3px; }
</style>
</head>
<body>
<h1>L 形台板上的两圈</h1>
<p class="lead">同一张台板上同时画凹度 1 的六角圈（蓝实线）和凹度 2 少了丁的圈（橙虚线）。</p>
${svg}
<table>
    <tr><th>量</th><th>数值</th></tr>
    <tr><td>外框</td><td>6 × 6 = 36</td></tr>
    <tr><td>缺块</td><td>4 × 4 = 16</td></tr>
    <tr><td>台板自身</td><td>36 − 16 = 20</td></tr>
    <tr><td>凹度 1 圈</td><td>6 个角，面积 |−20| = 20，丁在圈上</td></tr>
    <tr><td>凹度 2 圈</td><td>5 个角，面积 |−28| = 28，丁离圈</td></tr>
    <tr><td>两圈相差</td><td>28 − 20 = 8（戊丙斜边与丁围成的三角）</td></tr>
    <tr><td>斜边</td><td>√(4² + 4²) = √32 = 5.6569（5.6569² = 32.0005）</td></tr>
    <tr><td>最短边 5</td><td>5 &lt; 5.6569，凹度 1 仍含丁</td></tr>
    <tr><td>最短边 6</td><td>6 &gt; 5.6569，丁离开，圈与凹度 2 相同</td></tr>
</table>
<table>
    <tr><th>点</th><th>凹度 1</th><th>凹度 2</th><th>说明</th></tr>
        ${rows}
    <tr><td>(2, 2) 丁</td><td>不在</td><td>在</td><td>凹度 1 的角在边界上不算里面；放宽后落进圈内</td></tr>
    <tr><td>(4, 4)</td><td>不在</td><td>不在</td><td>斜边中点，落在边上，两圈都不算里面；这一格留空</td></tr>
</table>
<p>注：点在多边形边界上时按射线法算“不在里面”，所以丁在凹度 1 圈上是角却不算圈内，斜边中点 (4, 4) 也不属于任何一圈。</p>
</body>
</html>
`;

writeFileSync(new URL('./deck.html', import.meta.url), html);

console.log('deck.html and deck.svg written');
console.log('ring1:', JSON.stringify(ring1), 'area', signedArea(ring1));
console.log('ring2:', JSON.stringify(ring2), 'area', signedArea(ring2));
console.log('samples:', SAMPLES.map(s => `${s.p}: ${outsideCount(s.p)}`).join(' '));
