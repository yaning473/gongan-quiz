"use strict";
const $ = (s) => document.querySelector(s);
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { localStorage.setItem(k, JSON.stringify(v)); },
};
let sets = [];
let current = null;
let grades = {}; // qid -> 2掌握 1模糊 0不会
let seconds = 0, timerId = null;

async function loadSets() {
  const imported = store.get("gq-imported-sets", []);
  try {
    const res = await fetch("data/questions.json?v=" + Date.now(), { cache: "no-store" });
    const data = await res.json();
    sets = [...data.sets, ...imported];
  } catch { sets = imported; }
  const sel = $("#setSelect");
  sel.innerHTML = sets.map((s) => `<option value="${s.id}">第 ${s.day} 天 · ${s.date}</option>`).join("");
  if (sets.length) { sel.value = sets[sets.length - 1].id; renderSet(sets[sets.length - 1]); }
  renderWrong(); renderHistory();
}

function renderSet(set) {
  current = set; grades = {};
  $("#scope").textContent = "今日范围：" + set.scope + "（建议 45–60 分钟，先闭卷）";
  $("#result").textContent = "";
  $("#questions").innerHTML = set.questions.map((q, i) => `
    <article class="card" data-qid="${q.id}">
      <div class="meta">${i + 1}. 【${q.subject}】${q.type} · ${q.points} 分</div>
      <div class="prompt">${escapeHtml(q.prompt)}</div>
      <textarea placeholder="在这里作答，尽量分点写…" aria-label="第${i + 1}题作答"></textarea>
      <div class="answer"><b>参考答案要点</b>\n${escapeHtml(q.answer)}
        <div class="kw">关键词自查：${q.keywords.map((k) => `<b>${escapeHtml(k)}</b>`).join(" / ")}</div>
      </div>
      <div class="grade">
        <span>自评：</span>
        <button data-g="2">掌握</button><button data-g="1">模糊</button><button data-g="0">不会</button>
      </div>
    </article>`).join("");
  document.querySelectorAll(".grade button").forEach((b) => b.addEventListener("click", () => {
    const card = b.closest(".card");
    grades[card.dataset.qid] = Number(b.dataset.g);
    card.querySelectorAll(".grade button").forEach((x) => x.classList.toggle("sel", x === b));
    saveProgress();
  }));
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function saveProgress() {
  const wrong = store.get("gq-wrong", {});
  for (const q of current.questions) {
    if (grades[q.id] === 2) delete wrong[q.id];
    else if (grades[q.id] !== undefined) wrong[q.id] = { ...q, setDay: current.day, grade: grades[q.id] };
  }
  store.set("gq-wrong", wrong);
  const hist = store.get("gq-history", {});
  hist[current.id] = { day: current.day, date: current.date, grades, seconds, at: new Date().toISOString() };
  store.set("gq-history", hist);
  renderWrong(); renderHistory();
  const done = Object.keys(grades).length, ok = Object.values(grades).filter((g) => g === 2).length;
  $("#result").textContent = `已自评 ${done}/${current.questions.length} 题，掌握 ${ok} 题` +
    (done === current.questions.length ? "。模糊和不会的已进入错题本，明天回炉。" : "");
}

function renderWrong() {
  const wrong = Object.values(store.get("gq-wrong", {}));
  $("#wrongCount").textContent = wrong.length ? `(${wrong.length})` : "";
  $("#wrongList").innerHTML = wrong.length ? wrong.map((q) => `
    <article class="card"><div class="meta">第 ${q.setDay} 天 · 【${q.subject}】${q.type} · ${q.grade === 0 ? "不会" : "模糊"}</div>
    <div class="prompt">${escapeHtml(q.prompt)}</div>
    <div class="answer" style="display:block">${escapeHtml(q.answer)}</div></article>`).join("")
    : '<p class="empty">错题本是空的。做完一套并自评后，模糊和不会的题会出现在这里。</p>';
}

function renderHistory() {
  const hist = Object.values(store.get("gq-history", {})).sort((a, b) => a.day - b.day);
  $("#historyList").innerHTML = hist.length ? hist.map((h) => {
    const total = Object.keys(h.grades).length, ok = Object.values(h.grades).filter((g) => g === 2).length;
    return `<article class="card"><div class="meta">${h.date}</div><div class="prompt">第 ${h.day} 天：自评 ${total} 题，掌握 ${ok} 题，用时 ${Math.floor(h.seconds / 60)} 分 ${h.seconds % 60} 秒</div></article>`;
  }).join("") : '<p class="empty">还没有做题记录。</p>';
}

document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => {
  document.querySelectorAll(".tab").forEach((x) => x.classList.toggle("active", x === t));
  ["quiz", "wrong", "history"].forEach((v) => { $("#view-" + v).hidden = v !== t.dataset.view; });
}));
$("#setSelect").addEventListener("change", (e) => renderSet(sets.find((s) => s.id === e.target.value)));
$("#submitBtn").addEventListener("click", () => {
  document.querySelectorAll(".answer").forEach((a) => { a.style.display = "block"; });
  document.querySelectorAll(".grade").forEach((g) => { g.style.display = "flex"; });
  $("#result").textContent = "对照参考答案逐题自评：掌握 / 模糊 / 不会。";
});
$("#timerBtn").addEventListener("click", () => {
  if (timerId) { clearInterval(timerId); timerId = null; $("#timerBtn").textContent = "继续计时"; return; }
  $("#timerBtn").textContent = "暂停";
  timerId = setInterval(() => {
    seconds++;
    $("#timer").textContent = String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
  }, 1000);
});
$("#importFile").addEventListener("change", async (e) => {
  const file = e.target.files[0]; if (!file) return;
  const data = JSON.parse(await file.text());
  const incoming = data.sets || [data];
  const imported = store.get("gq-imported-sets", []);
  for (const s of incoming) if (!imported.some((x) => x.id === s.id)) imported.push(s);
  store.set("gq-imported-sets", imported);
  loadSets();
});
$("#exportWrong").addEventListener("click", () => {
  const wrong = Object.values(store.get("gq-wrong", {}));
  const text = wrong.map((q) => `【${q.subject}·${q.type}】${q.prompt}\n参考答案：${q.answer}\n`).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  a.download = "错题本.txt"; a.click(); URL.revokeObjectURL(a.href);
});
$("#clearWrong").addEventListener("click", () => { store.set("gq-wrong", {}); renderWrong(); });

loadSets();
