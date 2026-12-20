"use strict";
// 実行：node test.js
const assert = require("assert");
const { calculate, check, yen, config } = require("./app.js");
const d = config.defaults;
const counts = Array.from({ length: d.maxPeople }, (_, i) => d.counts[i + 1] || 0);
const input = { counts, time: d.time, ownMonthly: d.ownMonthly, ownInitial: d.ownInitial };
const r = calculate(input, config);
const m = Object.fromEntries([...r.portals, r.own].map(x => [x.plan.id, x.month]));

assert.strictEqual(m.hotpepper, 16000);
assert.strictEqual(m["gurunavi-start"], 16400);
assert.strictEqual(m["gurunavi-lite"], 15400);
assert.strictEqual(m.own, 3000);
assert.strictEqual(r.own.year, 3000 * 12 + 30000);          // 66,000
assert.strictEqual(r.cheapest.plan.id, "gurunavi-lite");
assert.strictEqual(r.cheapest.year, 15400 * 12);            // 184,800
assert.strictEqual(r.diff, 184800 - 66000);                 // 118,800
assert.strictEqual(r.payback, 3);                           // 30000 / 12400 = 2.4 → 3
assert.strictEqual(yen(16000), "約16,000円");

// 昼
const day = calculate({ ...input, time: "day" }, config);
assert.strictEqual(day.portals[0].month, 4000);             // 80人 × 50円
// 差が出ない（オリジナルが高い）
assert.strictEqual(calculate({ ...input, ownMonthly: 20000 }, config).payback, null);
// 初期費用なし
assert.strictEqual(calculate({ ...input, ownInitial: 0 }, config).payback, 0);
// 人数ごとの組数（1人5組＋2人3組＋4人2組 ＝ 5＋6＋8 ＝ 19人）
const mix = calculate({ ...input, counts: [5, 3, 0, 2, 0, 0, 0, 0, 0, 0] }, config);
assert.strictEqual(mix.total, 19);
assert.strictEqual(mix.groups, 10);
assert.strictEqual(mix.portals[0].month, 19 * 200);
// 10人の組
assert.strictEqual(calculate({ ...input, counts: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1] }, config).total, 10);
// 入力チェック
assert.ok(check({ ...input, counts: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] }));
assert.ok(check({ ...input, counts: [NaN, 0, 0, 20, 0, 0, 0, 0, 0, 0] }));
assert.ok(check({ ...input, counts: [-1, 0, 0, 20, 0, 0, 0, 0, 0, 0] }));
assert.ok(check({ ...input, counts: [1.5, 0, 0, 20, 0, 0, 0, 0, 0, 0] }));
assert.ok(check({ ...input, ownMonthly: -5 }));
assert.strictEqual(check(input), "");
console.log("すべて合格しました");
