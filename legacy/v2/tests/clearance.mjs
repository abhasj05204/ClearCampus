import assert from "node:assert/strict";
import { initial, ready, rate } from "../app/model.ts";
const s = structuredClone(initial);
assert.equal(rate(s.rows), 84.5);
assert.equal(ready(s), false);
for (const r of s.rows) r.status = "Cleared";
assert.equal(ready(s), true);
s.rows[0].attendance = [[7499, 10000]];
s.rows = s.rows.slice(0, 1);
assert.equal(ready(s), false);
s.rows[0].attendance = [
  [1, 1],
  [2, 3],
];
assert.equal(rate(s.rows), 75);
assert.equal(ready(s), true);
s.rows[0].attendance = [];
assert.equal(ready(s), false);
