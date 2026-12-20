"use strict";

// ===== 料金の設定（料金が変わったら、ここだけ直します）=====
const config = {
  updated: "2026年12月",          // 料金を確認した月
  defaults: {
    groups: 20,                   // 1か月の予約の組数
    people: 4,                    // 1組の人数
    time: "night",                // night（夜）/ day（昼）
    ownMonthly: 3000,             // お店オリジナルの月額保守費
    ownInitial: 30000             // お店オリジナルの初期費用
  },
  // 1人あたりの手数料（円）。税抜の料金はそのまま入れています。
  plans: [
    { id: "hotpepper", name: "ホットペッパーグルメ", sub: "ネット予約プラン",
      monthly: 0, fee: { night: 200, day: 50 },
      detail: { night: "ポイント付与料50円＋予約手数料150円（税抜）", day: "10円＋40円（税抜）" } },
    { id: "gurunavi-start", name: "ぐるなび", sub: "スタートプラン",
      monthly: 0, fee: { night: 205, day: 41 }, detail: null },
    { id: "gurunavi-lite", name: "ぐるなび", sub: "ライトプラン",
      monthly: 11000, fee: { night: 55, day: 11 },
      detail: { night: "公式は「55円〜」の表記", day: "公式は「11円〜」の表記" } }
  ],
  own: { id: "own", name: "お店オリジナル", sub: "予約システム", fee: { night: 0, day: 0 } },
  timeLabel: { night: "夜", day: "昼" },
  note: "料金は上の設定のとおりで計算しています。税抜の金額です。公式の最新の料金は、各サービスの案内でご確認ください。"
};
// ============================================================

const yen = n => Math.round(n).toLocaleString("ja-JP") + "円";

// 計算（画面に依存しない）
function calculate(input, cfg) {
  const total = input.groups * input.people;
  const make = (plan, monthly, initial) => {
    const fee = plan.fee[input.time];
    const month = monthly + total * fee;
    return { plan, fee, monthly, initial, month, year: month * 12 + initial };
  };
  const portals = cfg.plans.map(p => make(p, p.monthly, 0));
  const own = make(cfg.own, input.ownMonthly, input.ownInitial);
  const cheapest = portals.reduce((a, b) => (b.year < a.year ? b : a));
  const diff = cheapest.year - own.year;            // プラスならお店オリジナルが安い
  const saving = cheapest.month - own.month;        // 1か月に安くなる額
  let payback; // 月数 / 0=すぐ / null=差は出ません
  if (saving > 0) payback = own.initial > 0 ? Math.ceil(own.initial / saving) : 0;
  else payback = null;
  return { total, portals, own, cheapest, diff, saving, payback };
}

if (typeof document !== "undefined") {
  const $ = id => document.getElementById(id);
  const state = { time: config.defaults.time };

  const num = id => {
    const v = parseFloat($(id).value);
    return isFinite(v) && v >= 0 ? v : NaN;
  };

  function bars(el, rows, key) {
    const max = Math.max(...rows.map(r => r[key]), 1);
    const best = Math.min(...rows.map(r => r[key]));
    el.textContent = "";
    rows.forEach(r => {
      const item = document.createElement("div"); item.className = "bar-item";
      const head = document.createElement("div"); head.className = "bar-head";
      const name = document.createElement("span");
      name.textContent = r.plan.name + "（" + r.plan.sub + "）";
      if (r[key] === best) { const t = document.createElement("span"); t.className = "tag"; t.textContent = "いちばん安い"; name.appendChild(t); }
      const val = document.createElement("b"); val.textContent = yen(r[key]);
      head.append(name, val);
      const track = document.createElement("div"); track.className = "bar-track";
      const bar = document.createElement("div");
      bar.className = "bar" + (r.plan.id === "own" ? " own" : "");
      bar.style.width = (r[key] / max * 100) + "%";
      track.appendChild(bar);
      item.append(head, track);
      el.appendChild(item);
    });
  }

  function cards(el, rows, time) {
    el.textContent = "";
    rows.forEach(r => {
      const c = document.createElement("div"); c.className = "card" + (r.plan.id === "own" ? " own" : "");
      const h = document.createElement("h3"); h.textContent = r.plan.name + "（" + r.plan.sub + "）";
      c.appendChild(h);
      const lines = [
        ["月額", yen(r.monthly)],
        ["1人あたりの手数料（" + config.timeLabel[time] + "）", yen(r.fee)]
      ];
      if (r.plan.id === "own") lines.push(["初期費用（1年目だけ）", yen(r.initial)]);
      lines.push(["1か月の費用", yen(r.month)], ["1年の費用", yen(r.year)]);
      lines.forEach(([k, v]) => { const p = document.createElement("p"); p.className = "price"; p.textContent = k + "：" + v; c.appendChild(p); });
      if (r.plan.detail && r.plan.detail[time]) { const p = document.createElement("p"); p.textContent = "※" + r.plan.detail[time]; c.appendChild(p); }
      el.appendChild(c);
    });
  }

  function render() {
    const input = { groups: num("groups"), people: num("people"), time: state.time, ownMonthly: num("monthly"), ownInitial: num("initial") };
    const bad = Object.values(input).some(v => typeof v === "number" && isNaN(v));
    $("error").hidden = !bad;
    if (bad) { $("error").textContent = "数字を入れてください（0以上）。"; return; }

    const r = calculate(input, config);
    $("total-people").textContent = "1か月の人数：" + r.total.toLocaleString("ja-JP") + "人（" + input.groups + "組 × " + input.people + "人）／時間帯：" + config.timeLabel[input.time];

    const v = $("verdict");
    v.textContent = "";
    const line = document.createElement("span");
    const big = document.createElement("span"); big.className = "big";
    if (r.diff > 0) {
      v.className = "verdict";
      line.textContent = "1年で、お店オリジナルのほうが";
      big.textContent = yen(r.diff) + " 安い";
    } else if (r.diff < 0) {
      v.className = "verdict bad";
      line.textContent = "1年で、お店オリジナルのほうが";
      big.textContent = yen(-r.diff) + " 高い";
    } else {
      v.className = "verdict";
      line.textContent = "1年の費用は、ポータルでいちばん安いものと";
      big.textContent = "同じです";
    }
    v.append(line, big);

    $("cheap-name").textContent = r.cheapest.plan.name + "（" + r.cheapest.plan.sub + "）：1年 " + yen(r.cheapest.year);
    $("diff").textContent = r.diff > 0 ? yen(r.diff) + " お得" : r.diff < 0 ? yen(-r.diff) + " 高い" : "差はありません";
    $("payback").textContent = r.payback === null ? "差は出ません" : r.payback === 0 ? "すぐ（初期費用なし）" : r.payback + "か月";

    const rows = [...r.portals, r.own];
    bars($("chart-month"), rows, "month");
    bars($("chart-year"), rows, "year");
    cards($("cards"), rows, input.time);
  }

  function init() {
    $("groups").value = config.defaults.groups;
    $("people").value = config.defaults.people;
    $("monthly").value = config.defaults.ownMonthly;
    $("initial").value = config.defaults.ownInitial;
    $("note").textContent = config.note + "（料金の確認：" + config.updated + "）";
    ["groups", "people", "monthly", "initial"].forEach(id => $(id).addEventListener("input", render));
    document.querySelectorAll(".seg button").forEach(b => b.addEventListener("click", () => {
      state.time = b.dataset.time;
      document.querySelectorAll(".seg button").forEach(x => {
        const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on);
      });
      render();
    }));
    render();
  }
  init();
}

if (typeof module !== "undefined") module.exports = { calculate, config };
