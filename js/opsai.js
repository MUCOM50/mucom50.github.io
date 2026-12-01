// 🤖 مساعد الإدارة: يشوف حالة المنصة (بدون أسماء أو أكواد طلاب)، يلخّص، يكتب ردود، يفحص المحتوى، ويقترح أوامر تنفّذ بعد موافقة الكادر
import { S, isStaff, isAdmin, audit, getSubjects, getLecturesOf, currentStage } from "./state.js";
import { TICKET_TYPES, TICKET_STATUS, CATEGORIES, TARGETS, NOW } from "./data.js";
import { $, $$, esc, toast, targetLabel } from "./ui.js";

let EL, SNAP = null, CHAT = [];
const TK = () => S._opsTickets || [];

/* ---------- لقطة حالة المنصة ---------- */
async function snapshot(force = false) {
  if (SNAP && !force) return SNAP;
  const A = await import("./admin.js");
  await A.ensure(force);
  const users = S.users || [], pend = users.filter((u) => u.status === "pending");
  const kinds = {}; pend.forEach((u) => { const k = A.matchFor(u).kind; kinds[k] = (kinds[k] || 0) + 1; });
  const groups = {}; users.filter((u) => u.status === "approved").forEach((u) => { groups[u.subgroup] = (groups[u.subgroup] || 0) + 1; });
  // الطلبات: بدون اسم أو كود — بس النوع والكروب والنص
  const tk = await S.api.query("tickets", { orderBy: [["createdAt", "desc"]], limit: 60 }).catch(() => []);
  S._opsTickets = tk;
  const open = tk.filter((t) => t.status !== "closed");
  // المحتوى
  const stage = currentStage();
  const subs = (await getSubjects().catch(() => [])).filter((x) => x.stage === stage);
  const content = [];
  for (const sb of subs) {
    const L = await getLecturesOf(sb.id).catch(() => []);
    const noFile = L.filter((l) => !(l.links || []).some((x) => /^https:\/\//.test(x.url || "") && !/youtu/.test(x.url)));
    const nums = {}; L.forEach((l) => { const k = `${l.kind}|${l.section || ""}|${l.number}`; nums[k] = (nums[k] || 0) + 1; });
    content.push({ subject: sb.name, lectures: L.length, withoutFile: noFile.length, withoutFileTitles: noFile.slice(0, 6).map((l) => l.title), aiReady: L.filter((l) => l.ai).length, duplicateNumbers: Object.values(nums).filter((n) => n > 1).length });
  }
  let qb = null; try { const d = await (await import("./qbank.js")).getIndex(); qb = { subjects: Object.keys(d.subjects || {}).length, papers: Object.keys(d.papers || {}).length }; } catch {}
  const anns = (S.anns || []).slice(0, 12).map((a) => ({ title: a.title, category: CATEGORIES[a.category], target: targetLabel(a.target), at: new Date(a.createdAt).toISOString().slice(0, 16), links: (a.links || []).length, ack: !!a.requireAck }));
  const aud = await S.api.query("audit", { orderBy: [["at", "desc"]], limit: 40 }).catch(() => []);
  const day = Date.now() - 864e5, actsToday = {}; aud.filter((x) => x.at > day).forEach((x) => { actsToday[x.action] = (actsToday[x.action] || 0) + 1; });
  SNAP = {
    now: new Date().toLocaleString("en-GB", { timeZone: "Asia/Baghdad" }), stage,
    accounts: { approved: users.filter((u) => u.status === "approved").length, pending: pend.length, pendingByMatch: kinds, rejected: users.filter((u) => u.status === "rejected").length, newLast24h: users.filter((u) => u.createdAt > day).length, approvedByGroup: groups },
    roster: { total: (S.roster || []).length, notRegistered: (S.roster || []).filter((r) => !r.claimedBy).length },
    online: S.online || null,
    tickets: { open: open.length, list: open.slice(0, 25).map((t) => ({ id: t.id, type: TICKET_TYPES[t.type], status: TICKET_STATUS[t.status], group: t.subgroup, subject: t.subject, body: String(t.body || "").slice(0, 500), hasReply: !!t.reply, at: new Date(t.createdAt).toISOString().slice(0, 10) })) },
    recentAnnouncements: anns, content, questionBank: qb, staffActionsLast24h: actsToday
  };
  return SNAP;
}

/* ---------- البرومبت ---------- */
const SYS = (snap) => `أنت «مساعد الإدارة» بمنصة MUCOM 50 (منصة طلبة المرحلة الثالثة، كلية الطب، الجامعة المستنصرية). تساعد ممثل الدفعة وكادره بتنظيم المنصة.
احجي باللهجة العراقية المهذبة والمختصرة، والمصطلحات العلمية بالإنكليزي. الرسائل الرسمية (تبليغات وردود) بالعربية الفصحى المبسطة.
لا تخترع أرقام أو معلومات: اعتمد فقط على «حالة المنصة» تحت. إذا شي مو موجود قول ما عندي هالمعلومة.
ما عندك أسماء أو أكواد الطلاب (محجوبة للخصوصية) — لا تطلبها.

ترد دائماً JSON فقط بهذا الشكل:
{"reply":"نص الرد (Markdown بسيط: **غامق**، قوائم -)","actions":[...]}
الأوامر الممكنة (اقترحها بس إذا تفيد؛ الكادر يأكدها قبل التنفيذ):
- {"type":"announce","title":"...","body":"...","category":"urgent|absence|exams|results|lectures|reg|general","target":"all|A|B|A1..B9","links":["نص الزر | https://..."]} — مسودة تبليغ تنفتح بنافذة النشر للمراجعة.
- {"type":"reply_ticket","id":"<id من القائمة>","reply":"نص الرد للطالب","status":"progress|closed"} — رد على طلب/شكوى.
- {"type":"approve_exact"} — قبول كل التسجيلات اللي أسماؤهم مطابقة للقائمة الرسمية (exact).
- {"type":"open","sec":"match|users|roster|subjects|drafts|settings"} — يفتح قسم بالإدارة.
الفئات المسموحة للتبليغ: ${TARGETS.join(", ")}.
الردود على الطلاب: محترمة، واضحة، ما توعد بشي مو بيد الممثلية، وإذا يحتاج قرار من الفرع قول «راح نتابع الموضوع ويا الفرع».

حالة المنصة الآن:
${JSON.stringify(snap)}`;

async function ask(text) {
  const { geminiRaw, aiReady } = await import("./ai.js");
  if (!(await aiReady())) throw new Error("فعّل المساعد الذكي (مفتاح Gemini أو الاحتياطي) من الإعدادات أول");
  const snap = await snapshot();
  CHAT.push({ role: "user", parts: [{ text }] });
  const out = await geminiRaw(CHAT.slice(-12), SYS(snap), { json: true, max: 3500 });
  let j; try { j = JSON.parse(out); } catch { const m = out.match(/\{[\s\S]*\}/); try { j = JSON.parse(m ? m[0] : ""); } catch { j = { reply: out, actions: [] }; } }
  CHAT.push({ role: "model", parts: [{ text: JSON.stringify(j).slice(0, 4000) }] });
  return { reply: String(j.reply || ""), actions: Array.isArray(j.actions) ? j.actions : [] };
}

/* ---------- الواجهة ---------- */
const md = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/^\s*[-•]\s+(.+)$/gm, "<li>$1</li>").replace(/(<li>.*<\/li>\n?)+/g, (m) => `<ul>${m.replace(/\n/g, "")}</ul>`).replace(/\n/g, "<br>");
const QUICK = [
  ["📋 ملخص اليوم", "سويلي ملخص يومي مختصر لحالة المنصة: التسجيلات، الطلبات المفتوحة، التبليغات، المحتوى، وشنو أهم 3 شغلات لازم أسويها هسة. إذا اكو تسجيلات مطابقة اقترح approve_exact."],
  ["✉️ رد على الطلبات", "اكتب ردود رسمية مختصرة على كل الطلبات المفتوحة اللي ما عليها رد، كل رد كأمر reply_ticket. إذا طلب يحتاج قرار مو بيدنا خلي status=progress."],
  ["🔍 فحص المحتوى", "افحص المحتوى: مواد بيها محاضرات بدون ملف، أرقام مكررة، محاضرات ما جاهزة للمساعد، وبنك الأسئلة. رتبها حسب الأولوية وكلي شلون أصلحها."],
  ["📢 اقترح تبليغ", "حسب الحالة الحالية، هل اكو تبليغ مهم لازم ننشره (مثلاً تذكير بتفعيل الإشعارات، أو بالتسجيل، أو نقص محتوى)؟ اقترحه كأمر announce."]
];
export async function secOps(el) {
  EL = el;
  if (!isStaff()) { el.innerHTML = `<div class="note-card">للكادر فقط</div>`; return; }
  el.innerHTML = `<div class="ops">
    <div id="ops-kpi" class="kpis"><div class="skel sm"></div></div>
    <div class="ops-quick">${QUICK.map(([t], i) => `<button class="btn sm primary-soft" data-q="${i}">${t}</button>`).join("")}<button class="btn sm ghost" id="ops-ref">🔄 تحديث البيانات</button></div>
    <div id="ops-log" class="ops-log">${CHAT.length ? "" : `<p class="muted small">اختار شي من فوك، أو اكتب طلبك: «شكد واحد ينتظر موافقة؟»، «اكتبلي تبليغ تذكير بموعد امتحان الفارما يوم الأحد للدفعة كلها»، «شنو أكثر نوع شكاوى؟»</p>`}</div>
    <form id="ops-f" class="ops-f"><textarea name="q" rows="2" placeholder="اكتب طلبك للمساعد…" dir="auto"></textarea><button class="btn primary" type="submit">إرسال</button></form>
    <p class="muted tiny">🔒 ما ينرسل للذكاء الاصطناعي أي اسم أو كود طالب. كل أمر ما يتنفذ إلا بعد ما تدوس عليه وتأكده.</p></div>`;
  drawKpi();
  $$("[data-q]", el).forEach((b) => (b.onclick = () => send(QUICK[+b.dataset.q][1], QUICK[+b.dataset.q][0])));
  $("#ops-ref", el).onclick = async () => { SNAP = null; $("#ops-kpi", el).innerHTML = `<div class="skel sm"></div>`; await drawKpi(true); toast("تحدّثت البيانات ✓"); };
  const f = $("#ops-f", el);
  f.onsubmit = (e) => { e.preventDefault(); const q = f.q.value.trim(); if (!q) return; f.q.value = ""; send(q); };
  f.q.onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey && matchMedia("(pointer:fine)").matches) { e.preventDefault(); f.requestSubmit(); } };
}
async function drawKpi(force) {
  try {
    const s = await snapshot(force);
    $("#ops-kpi", EL).innerHTML = [["ينتظرون موافقة", s.accounts.pending], ["مطابقين", s.accounts.pendingByMatch.exact || 0], ["طلبات مفتوحة", s.tickets.open], ["محاضرات بدون ملف", s.content.reduce((a, c) => a + c.withoutFile, 0)]].map(([k, v]) => `<div class="kpi"><strong>${v}</strong><span>${k}</span></div>`).join("");
  } catch (e) { console.error(e); $("#ops-kpi", EL).innerHTML = `<p class="muted small">تعذر جلب البيانات</p>`; }
}
async function send(q, shown) {
  const log = $("#ops-log", EL); if (!CHAT.length) log.innerHTML = "";
  log.insertAdjacentHTML("beforeend", `<div class="om me">${esc(shown || q)}</div><div class="om ai pending"><div class="skel sm"></div></div>`);
  const box = log.lastElementChild; box.scrollIntoView({ behavior: "smooth", block: "end" });
  $$("button", $("#ops-f", EL)).forEach((b) => (b.disabled = true));
  try {
    const { reply, actions } = await ask(q);
    box.classList.remove("pending");
    box.innerHTML = `<div class="md">${md(reply)}</div>${actions.length ? `<div class="oacts">${actions.map(card).join("")}</div>` : ""}<small class="via">${esc(S.aiVia || "")}</small>`;
    bindCards(box, actions);
  } catch (e) {
    box.classList.remove("pending"); CHAT.pop();
    box.innerHTML = `<p class="err">${esc(e.message === "daily" ? "خلص الحد اليومي" : String(e.message || "تعذر").slice(0, 160))}</p>`;
  } finally { $$("button", $("#ops-f", EL)).forEach((b) => (b.disabled = false)); }
}

/* ---------- بطاقات الأوامر ---------- */
function card(a, i) {
  if (a.type === "announce") return `<div class="oact" data-i="${i}"><b>📢 مسودة تبليغ</b><small>${esc(targetLabel(a.target || "all"))} · ${esc(CATEGORIES[a.category] || "عام")}</small><strong dir="auto">${esc(a.title || "")}</strong><p dir="auto">${esc(String(a.body || "").slice(0, 300))}</p><button class="btn sm primary" data-go>افتح بالنشر للمراجعة</button></div>`;
  if (a.type === "reply_ticket") {
    const t = TK().find((x) => x.id === a.id); if (!t) return "";
    return `<div class="oact" data-i="${i}"><b>✉️ رد على: ${esc(t.subject)}</b><small>${esc(TICKET_TYPES[t.type] || "")} · ${esc(t.subgroup || "")}</small><textarea rows="4" dir="auto">${esc(a.reply || "")}</textarea>
      <div class="row-actions tight"><select>${Object.entries(TICKET_STATUS).map(([k, v]) => `<option value="${k}" ${(a.status || "closed") === k ? "selected" : ""}>${v}</option>`).join("")}</select><button class="btn sm primary" data-go>إرسال الرد</button><button class="btn sm ghost" data-skip>تجاهل</button></div></div>`;
  }
  if (a.type === "approve_exact") { const n = (SNAP && SNAP.accounts.pendingByMatch.exact) || 0; return n ? `<div class="oact" data-i="${i}"><b>✅ قبول ${n} تسجيل مطابق للقائمة الرسمية</b><button class="btn sm primary" data-go>قبول الكل</button></div>` : ""; }
  if (a.type === "open") return `<div class="oact" data-i="${i}"><button class="btn sm" data-go>فتح قسم ${esc(a.sec)}</button></div>`;
  return "";
}
function bindCards(box, actions) {
  $$(".oact", box).forEach((c) => {
    const a = actions[+c.dataset.i], go = $("[data-go]", c), sk = $("[data-skip]", c);
    if (sk) sk.onclick = () => c.remove();
    go.onclick = async () => {
      go.disabled = true;
      try {
        if (a.type === "announce") {
          const target = TARGETS.includes(a.target) ? a.target : "all", category = CATEGORIES[a.category] ? a.category : "general";
          (await import("./compose.js")).openCompose({ draft: { title: a.title || "", body: a.body || "", category, target, links: (a.links || []).filter((l) => /\|\s*https:\/\//.test(l)), pinned: false, requireAck: false, isTemplate: true } });
          go.disabled = false; return;
        }
        if (a.type === "reply_ticket") {
          const reply = $("textarea", c).value.trim(), status = $("select", c).value; if (!reply) throw new Error("الرد فارغ");
          const t = TK().find((x) => x.id === a.id);
          await S.api.update(`tickets/${a.id}`, { status, reply, updatedAt: NOW, repliedAt: NOW, repliedBy: S.user.uid });
          audit("ticket_update", a.id, `${t ? t.subject : ""} → ${status} (مساعد الإدارة)`);
          if (t) Object.assign(t, { reply, status });
          c.innerHTML = `<p class="ok">✓ انرسل الرد: ${esc(t ? t.subject : "")}</p>`; SNAP = null; return;
        }
        if (a.type === "approve_exact") {
          const A = await import("./admin.js"); await A.ensure(true);
          const ex = (S.users || []).filter((u) => u.status === "pending").map((u) => ({ u, m: A.matchFor(u) })).filter((x) => x.m.kind === "exact");
          if (!ex.length) throw new Error("ماكو تسجيلات مطابقة هسة");
          if (!confirm(`راح ينقبلون ${ex.length} حساب أسماؤهم وكروباتهم مطابقة للقائمة الرسمية. متأكد؟`)) { go.disabled = false; return; }
          let ok = 0; for (const { u, m } of ex) { try { await A.approveWith(u, m.r, "exact"); ok++; } catch (e) { console.warn(e); } }
          c.innerHTML = `<p class="ok">✓ انقبل ${ok} من ${ex.length}</p>`; SNAP = null; drawKpi(true); return;
        }
        if (a.type === "open") { S.adminSec = a.sec; (await import("./admin.js")).renderAdmin($("#view")); return; }
      } catch (e) { toast(e.message || "تعذر", "err"); go.disabled = false; }
    };
  });
}
