// Genera golden.json con el motor del prototipo. Correr una sola vez: node make-golden.cjs
const { writeFileSync } = require('node:fs');
const { join } = require('node:path');
const old = require('../../../../legacy/engine-proto.cjs');
const { traceGame, CASES } = require('./trace.cjs');

const golden = CASES.map(({ A, B, seed }) => ({ A, B, seed, ...traceGame(old, A, B, seed) }));
writeFileSync(join(__dirname, 'golden.json'), JSON.stringify(golden, null, 0).replace(/},{/g, '},\n{') + '\n');
console.log(golden.length, 'partidas,', golden.reduce((a, g) => a + g.steps, 0), 'pasos');
