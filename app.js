"use strict";

// ===== 料金の設定（料金が変わったら、ここだけ直します）=====
const config = {
  checkedDate: "2026年12月20日",  // 料金を確認した日
  defaults: {
    maxPeople: 10,                // 1組の人数は、1人〜この人数まで入力できる
    counts: { 4: 20 },            // 人数ごとの組数の初期値（4人の組が20組）
    time: "night",                // night（夜）/ day（昼）
    ownMonthly: 3000,             // お店オリジナルの月額保守費（円）
    ownInitial: 30000             // お店オリジナルの初期費用（円）
  },
  // 月額・1人あたりの手数料（円・税抜）
  plans: [
    { id: "hotpepper", name: "ホットペッパーグルメ", sub: "ネット予約プラン",
      monthly: 0, fee: { night: 200, day: 50 },
      memo: { night: "ポイント付与料50円＋予約手数料150円", day: "10円＋40円" } },
    { id: "gurunavi-start", name: "ぐるなび", sub: "スタートプラン",
      monthly: 0, fee: { night: 205, day: 41 }, memo: null },
    { id: "gurunavi-lite", name: "ぐるなび", sub: "ライトプラン",
      monthly: 11000, fee: { night: 55, day: 11 },
      memo: { night: "公式は「55円〜」の表記", day: "公式は「11円〜」の表記" } }
  ],
  own: { id: "own", name: "お店オリジナル", sub: "予約システム", fee: { night: 0, day: 0 } },
  timeLabel: { night: "夜", day: "昼" },
  links: [
    { label: "ホットペッパーグルメ 料金のページ", url: "https://www.hotpepper.jp/lcp_keisai/" },
    { label: "ぐるなび 料金の確認ページ", url: "https://media-radar.jp/detail35030.html" }
  ]
};
// ============================================================

const comma = n => Math.round(n).toLocaleString("ja-JP");
const yen = n => "約" + comma(n) + "円";

// 計算（画面に依存しない）
function calculate(input, cfg) {
  // input.counts[0] が「1人の組」の数、counts[1] が「2人の組」…
  const groups = input.counts.reduce((s, c) => s + c, 0);                 // 組数の合計
  const total = input.counts.reduce((s, c, i) => s + c * (i + 1), 0);     // 1か月の人数合計
  const make = (plan, monthly, initial) => {
    const fee = plan.fee[input.time];
    const month = monthly + total * fee;                // 1か月の費用
    return { plan, fee, monthly, initial, month, year: month * 12 + initial };
  };
  const portals = cfg.plans.map(p => make(p, p.monthly, 0));
  const own = make(cfg.own, input.ownMonthly, input.ownInitial);
  const cheapest = portals.reduce((a, b) => (b.year < a.year ? b : a));
  const diff = cheapest.year - own.year;                // プラス＝お店オリジナルが安い
  const saving = cheapest.month - own.month;            // 1か月で安くなる額
  // 初期費用を取り戻すまでの月数（切り上げ）。差が出ないときは null
  const payback = saving > 0 ? (own.initial > 0 ? Math.ceil(own.initial / saving) : 0) : null;
  return { groups, total, portals, own, cheapest, diff, saving, payback };
}

// 入力のチェック。問題があれば、やさしい案内文を返す（なければ空文字）
function check(raw) {
  const isNum = v => typeof v === "number" && isFinite(v);
  if (raw.counts.some(c => !isNum(c) || c < 0 || c !== Math.floor(c)))
    return "組数は、0以上の整数（1, 2, 3…）で入れてください。";
  if (raw.counts.every(c => c === 0)) return "どれか1つ以上の人数に、組数を入れてください。";
  if (!isNum(raw.ownMonthly) || raw.ownMonthly < 0) return "月額保守費を、0円以上の数字で入れてください。";
  if (!isNum(raw.ownInitial) || raw.ownInitial < 0) return "初期費用を、0円以上の数字で入れてください。";
  return "";
}

// 棒の下の小さな内訳
function breakdown(r, scope) {
  const base = "月" + comma(r.monthly) + "円＋1人" + comma(r.fee) + "円";
  if (scope === "month") return base;
  return r.initial > 0
    ? "（" + base + "）×12か月＋初期費用" + comma(r.initial) + "円"
    : "（" + base + "）×12か月";
}

if (typeof document !== "undefined") {
  const $ = id => document.getElementById(id);
  const state = { time: config.defaults.time };
  const num = id => { const s = $(id).value.trim(); return s === "" ? NaN : Number(s); };
  // 人数ごとの組数。空の欄は0組として数える
  const countOf = i => { const s = $("size" + i).value.trim(); return s === "" ? 0 : Number(s); };
  const readCounts = () => Array.from({ length: config.defaults.maxPeople }, (_, i) => countOf(i + 1));

  function bars(el, rows, key, scope, time) {
    const max = Math.max(...rows.map(r => r[key]), 1);
    el.textContent = "";
    rows.forEach(r => {
      const item = document.createElement("div"); item.className = "bar-item";
      const head = document.createElement("div"); head.className = "bar-head";
      const name = document.createElement("span");
      name.textContent = r.plan.name + "（" + r.plan.sub + "）";
      const val = document.createElement("b"); val.textContent = yen(r[key]);
      head.append(name, val);
      const track = document.createElement("div"); track.className = "bar-track";
      const bar = document.createElement("div");
      bar.className = "bar" + (r.plan.id === "own" ? " own" : "");
      bar.style.width = Math.max(r[key] / max * 100, 1) + "%";
      track.appendChild(bar);
      const sub = document.createElement("div"); sub.className = "bar-sub";
      let t = breakdown(r, scope);
      if (r.plan.memo && r.plan.memo[time]) t += "　※" + r.plan.memo[time];
      sub.textContent = t;
      item.append(head, track, sub);
      el.appendChild(item);
    });
  }

  function render() {
    const input = { counts: readCounts(), time: state.time,
                    ownMonthly: num("monthly"), ownInitial: num("initial") };
    const msg = check(input);
    $("error").hidden = !msg;
    $("error").textContent = msg;
    $("results").hidden = !!msg;
    if (msg) return;

    const r = calculate(input, config);
    $("total-people").textContent = "1か月：" + comma(r.groups) + "組・合計" + comma(r.total) + "人／ " + config.timeLabel[input.time];

    const v = $("verdict"); v.textContent = "";
    const line = document.createElement("span");
    const big = document.createElement("span"); big.className = "big";
    line.textContent = "ポータルでいちばん安いものとくらべて、1年で";
    if (r.diff > 0) { v.className = "verdict"; big.textContent = "お店オリジナルが " + yen(r.diff) + " 安い"; }
    else if (r.diff < 0) { v.className = "verdict bad"; big.textContent = "お店オリジナルが " + yen(-r.diff) + " 高い"; }
    else { v.className = "verdict"; big.textContent = "ほぼ同じです"; }
    v.append(line, big);

    $("cheap-name").textContent = r.cheapest.plan.name + "（" + r.cheapest.plan.sub + "）";
    $("diff").textContent = r.diff > 0 ? yen(r.diff) + " 安い" : r.diff < 0 ? yen(-r.diff) + " 高い" : "差はありません";
    $("payback").textContent = r.payback === null ? "差は出ません"
      : r.payback === 0 ? "初期費用はかかりません" : r.payback + "か月";

    const rows = [...r.portals, r.own];
    bars($("chart-month"), rows, "month", "month", input.time);
    bars($("chart-year"), rows, "year", "year", input.time);
  }

  function init() {
    const box = $("sizes");
    for (let n = 1; n <= config.defaults.maxPeople; n++) {
      const row = document.createElement("label"); row.className = "size-row";
      const t = document.createElement("span"); t.className = "size-label"; t.textContent = n + "人の組";
      const inp = document.createElement("input");
      inp.type = "number"; inp.id = "size" + n; inp.min = "0"; inp.step = "1"; inp.inputMode = "numeric";
      inp.value = config.defaults.counts[n] || 0;
      inp.addEventListener("input", render);
      const u = document.createElement("span"); u.className = "unit"; u.textContent = "組";
      row.append(t, inp, u); box.appendChild(row);
    }
    $("monthly").value = config.defaults.ownMonthly;
    $("initial").value = config.defaults.ownInitial;
    $("checked").textContent = config.checkedDate;
    const ul = $("links");
    config.links.forEach(l => {
      const li = document.createElement("li"), a = document.createElement("a");
      a.href = l.url; a.textContent = l.label; a.target = "_blank"; a.rel = "noopener";
      li.appendChild(a); ul.appendChild(li);
    });
    ["monthly", "initial"].forEach(id => $(id).addEventListener("input", render));
    document.querySelectorAll(".seg button").forEach(b => b.addEventListener("click", () => {
      state.time = b.dataset.time;
      document.querySelectorAll(".seg button").forEach(x => {
        const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", String(on));
      });
      render();
    }));
    render();
  }
  init();
}

if (typeof module !== "undefined") module.exports = { calculate, check, breakdown, yen, config };
