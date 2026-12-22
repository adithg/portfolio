import assert from 'node:assert/strict';
import { buy, priceYes } from '../src/lmsr.js';

const b = 40;
const start = { yes: 0, no: 0 };
assert.equal(priceYes(start, b), 0.5);
assert.ok(priceYes(buy(start, 'yes', 10), b) > 0.5);
assert.ok(priceYes(buy(start, 'no', 10), b) < 0.5);
assert.equal(priceYes(buy(buy(start, 'yes', 10), 'no', 10), b), 0.5); // equal bets cancel out
assert.equal(priceYes({ yes: 1e6, no: 0 }, b), 1); // no overflow at the extremes
assert.equal(priceYes({ yes: 0, no: 1e6 }, b), 0);
console.log('lmsr ok');
