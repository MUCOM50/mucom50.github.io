// تبويب «الإدارة»: الطلاب، المطابقة، القائمة الرسمية، البطاقات الشخصية، المسودات، السجل، الإعدادات
import { GROUPS, SERIES, ROLES, NOW, STAGE_NAMES } from "./data.js";
import { STAGES, DEFAULT_SUBJECTS } from "./config.js";
import { S, isAdmin, isStaff, isLeader, audit, getUsers, currentStage, getSubjects } from "./state.js";
const isOwner = () => !!S.profile && S.profile.role === "admin"; // الممثل نفسه — نسخة محلية (مو import) حتى state.js قديم بالكاش ما يوكّف التطبيق
import { $, $$, esc, toast, openSheet, closeSheet, confirmClick, fmtDate, fmtDateTime, ago, icon, normName, nameScore, cleanName, nameKey, readTable, guessCol, downloadCSV, today, targetLabel } from "./ui.js";
import { openCompose, publish } from "./compose.js";
import { secSite } from "./site.js";

// 🧠 «العقل»: لحسن (الممثل) وأحمد جاسم بس — نفس الحسابين المعلّمين pushTest (push_test.py يعلّمهم من السيرفر)
const brainMe = () => !!S.profile && (S.profile.pushTest === true || (S.profile.role === "admin" && S.profile.code === "V1"));
const SECS = () => !isStaff() ? [["match", "طلبات الانضمام"], ["users", "طلاب كروبي"]] : [["ops", "🤖 مساعد الإدارة"], ...(brainMe() ? [["brain", "🧠 العقل"], ["move", "🚚 النقل"]] : []), ["health", "🩺 صحة المنصة"], ["law", "📜 الدستور"], ["match", "طلبات الانضمام"], ["users", "كل الحسابات"], ["roster", "القائمة الرسمية"], ["grades", "الدرجات والنتائج"], ["cards", "معلومات تخصّ كل طالب"], ["subjects", "المواد"], ["drafts", "المسودات والقوالب"], ["santa", "🎅 Secret Santa"], ["fw", "🎆 ألعاب رأس السنة"], ...(isAdmin() ? [["site", "الصفحة العامة"], ["audit", "سجل العمليات"], ["settings", "الإعدادات"]] : [])];
// سطر يشرح كل قسم بكلام واضح
const HINT = { move: "نقل بيانات التلفون (دفتري، التقدّم، التحميلات) للعنوان الجديد mucom50.whitecoatclub.org — التجربة (test.) مقفولة هسة، والنقل الفعلي بعد 23/1. إلك ولأحمد بس.", brain: "عقل المنصة يشوفها كل نص ساعة من GitHub (بلا قراءات Firebase): يصلّح وحده بس اللي يرجع، ويكتب «قائمة التطوير»، ويبلّغك باللي يحتاجك. مجسمه صفحة مستقلة مشفّرة — إلك ولأحمد بس.", law: "القواعد اللي أي إضافة لازم تعبرها قبل ما تنضاف. 🤖 تنفحص وحدها بكل نشر (إذا انكسرت مادة، التحديث ما ينتشر)، و👀 تراجعها الجلسة. يعدّله حسن بس.", fw: "ليلة رأس السنة فوق كلية الطب: وقت البداية والنهاية (الانفجار الجماعي دايماً 12:00)، كم صاروخ أطلقت الدفعة ومن كم طالب، وتحديث قائمة اللاعبين. كلها بـ Realtime Database.", santa: "تشغيل الفعالية، تواريخ السحب والكشف، والميزانية، وأعداد المشاركين بكل مجموعة. محد — ولا الكادر — يشوف منو طلع لمنو.", health: "هل المنصة شغالة زين؟ شكد استهلكنا من الخطة المجانية اليوم؟ وشنو الأخطاء اللي صارت بتلفونات الطلبة (تنكشف وحدها، ويوصلك إشعار على تلفونك).", yt: "تبحث عن شرح يوتيوب لأي موضوع بالمنهج — فيديوات مختارة للمحاضرة نفسها. تكدر تثبّت الأحسن على المحاضرة من زر ▶ شرح حتى يشوفه الطلاب.", ops: "مساعد ذكي يشوف حالة المنصة: يلخّص اليوم، يكتب ردود الطلبات، يفحص المحتوى، ويسوي أوامر بعد موافقتك. ما ينرسل له أي اسم أو كود طالب. ولحساب حسن فوكه «🎛️ المتحكم»: مفاتيح، شريط تنبيه، أتمتة، أوامر مجدولة وتعديل الامتحانات.", grades: "ترفع نتيجة امتحان، وكل طالب يشوف درجته بس ويا معدل الدفعة.", match: "الناس اللي سجّلوا وينتظرون موافقتك حتى يدخلون المنصة.", users: "كل الحسابات المسجلة: تعدّل الكود أو الكروب أو الحالة.", roster: "ملف أسماء الدفعة الرسمي — منه تنأخذ الأسماء والأكواد عند القبول.", cards: "ترفع ملف (قاعات، سمنارات…) وكل طالب يشوف سطره بس.", subjects: "مواد كل مرحلة اللي تطلع بتبويب المحاضرات.", drafts: "تبليغات محفوظة ما انتشرت بعد، وقوالب جاهزة تعيد استخدامها.", site: "الصفحة اللي يشوفها أي زائر قبل تسجيل الدخول.", audit: "منو سوّى شنو ومتى — للمراجعة.", settings: "المرحلة الحالية، والموافقة على الدخول، وربط التلگرام." };
let V;
export async function renderAdmin(v) {
  V = v;
  if (!SECS().some((s) => s[0] === S.adminSec)) S.adminSec = SECS()[0][0];
  v.innerHTML = `<section class="admin">
    <div class="cats">${SECS().map(([k, t]) => `<button class="cat ${S.adminSec === k ? "on" : ""}" data-sec="${k}">${t}</button>`).join("")}</div>
    <p class="sec-hint" id="hint">${esc(HINT[S.adminSec] || "")}</p>
    <div id="sec"></div></section>`;
  $$("[data-sec]", v).forEach((b) => (b.onclick = () => { S.adminSec = b.dataset.sec; $$("[data-sec]", v).forEach((x) => x.classList.toggle("on", x === b)); $("#hint", v).textContent = HINT[S.adminSec] || ""; renderSec(); }));
  renderSec();
}
const sec = () => $("#sec", V);
const at = (k) => S.adminSec === k && !!sec();   // بعد أي انتظار: إذا بدّل القسم أو التبويب قبل ما توصل البيانات ← ما نرسم فوق غيره (خلل admin.js:107 من «العقل»)
function renderSec() {
  const el = sec(); el.innerHTML = `<div class="skel"></div>`;
  el.classList.remove("enter"); void el.offsetWidth; el.classList.add("enter"); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("enter"), 1600);
  ({ brain: () => secBrain(sec()), move: async () => (await import("./move.js")).secMove(sec()), ops: async () => (await import("./opsai.js")).secOps(sec()), health: async () => (await import("./health.js")).secHealth(sec()), law: secLaw, users: secUsers, match: secMatch, roster: secRoster, cards: secCards, grades: async () => (await import("./grades.js")).secGrades(sec(), ensure), drafts: secDrafts, santa: async () => (await import("./santa.js")).secSanta(sec()), fw: async () => (await import("./fireworks.js")).secFw(sec()), subjects: secSubjects, site: () => secSite(sec()), audit: secAudit, settings: secSettings })[S.adminSec]();
}
export async function ensure(force = false) {
  if (force) { S.users = null; S.roster = null; }
  const lead = !isStaff() && isLeader();
  const rk = "mucom50.rc." + S.user.uid;
  if (!S.roster && !force) { try { const c = JSON.parse(localStorage.getItem(rk) || "null"); if (c && Date.now() - c.t < 60 * 6e4) S.roster = c.d; } catch {} }
  const [, r] = await Promise.all([getUsers(force), S.roster || S.api.query("roster", lead ? { where: [["subgroup", "==", S.profile.leaderOf]] } : {})]);
  if (r !== S.roster) try { localStorage.setItem(rk, JSON.stringify({ t: Date.now(), d: r })); } catch {}
  S.roster = r;
  if (isStaff()) backfillKeys(r);
}
// مفتاح الاسم (k3) لكل سجل بالقائمة — حتى يلگي الطالب كوده تلقائياً من يسجل
let backfilling = false;
async function backfillKeys(list) {
  const miss = list.filter((x) => x.k3 !== nameKey(x.name));
  if (!miss.length || backfilling) return;
  backfilling = true;
  try {
    for (let i = 0; i < miss.length; i += 400) {
      const part = miss.slice(i, i + 400);
      await S.api.batch(part.map((x) => ({ op: "update", path: `roster/${x.id}`, data: { k3: nameKey(x.name) } })));
      part.forEach((x) => (x.k3 = nameKey(x.name)));
    }
  } catch (e) { console.warn("backfill", e); } finally { backfilling = false; }
}
const normGroup = (g) => { const s = String(g || "").toUpperCase().replace(/\s+/g, "").replace(/^([A-Z])0?([1-9])$/, "$1$2"); return GROUPS.includes(s) ? s : ""; };

/* =================== المطابقة =================== */
// الحجز يعتبر ملغي إذا صاحبه حذف حسابه؛ والسجل محجوز إذا حساب مقبول ياخذ نفس الكود (مثل حساب الممثل)
const liveClaim = (r) => (r.claimedBy && (!S.users || S.users.some((x) => x.uid === r.claimedBy)))
  || (!!r.code && !!S.users && S.users.some((x) => x.status === "approved" && x.code === r.code));
const claimer = (r) => (S.users || []).find((x) => x.uid === r.claimedBy || (r.code && x.status === "approved" && x.code === r.code));
// المطابقة: بالاسم داخل نفس الكروب
export function matchFor(u, roster = S.roster) {
  const scored = roster.map((r) => ({ r, sc: nameScore(u.name, r.name) })).filter((x) => x.sc >= 0.75).sort((a, b) => b.sc - a.sc);
  const free = scored.filter((x) => !liveClaim(x.r));
  const inGroup = free.filter((x) => x.r.subgroup === u.subgroup);
  // مطابق: اسم واحد بس يشبهه بكل القائمة، وبنفس كروبه
  if (inGroup.length === 1 && free.length === 1) return { kind: "exact", r: inGroup[0].r };
  if (inGroup.length > 1) return { kind: "name", r: inGroup[0].r, many: inGroup.length };
  if (free.length >= 1) return { kind: "diff", r: free[0].r, nameOk: true, groupOk: false };
  if (scored.length) return { kind: "claimed", r: scored[0].r };
  return { kind: "none", cands: [] };
}
const ROLE_AR = { admin: "ممثل", assistant: "مساعد", leader: "ليدر", student: "طالب" };
const roleFrom = (t) => { const x = String(t || ""); return /ممثل الدفعة|ممثل المرحلة|^ممثل$/.test(x) ? "admin" : /مساعد/.test(x) ? "assistant" : /ليدر|قائد/.test(x) ? "leader" : "student"; };
const KIND = { exact: ["اسمه موجود بالقائمة ✓", "ok"], name: ["أكثر من اسم يشبهه", "warn"], diff: ["بكروب ثاني", "warn"], claimed: ["هذا الاسم مسجّل بحساب ثاني", "bad"], none: ["اسمه مو موجود بالقائمة", "bad"], done: ["مقبول", "ok"] };

export async function approveWith(u, r, kind) {
  const code = r.code || u.code || "";
  if (code && S.users.some((x) => x.uid !== u.uid && (x.code || "").toUpperCase() === code.toUpperCase())) throw new Error(`الكود ${code} مستخدم لحساب ثاني`);
  const patch = { status: "approved", code, officialName: r.name, name: r.name, k3: nameKey(r.name), subgroup: r.subgroup, mainGroup: r.subgroup[0], match: kind };
  // الصفة من القائمة الرسمية: المساعد والليدر ياخذون دورهم تلقائياً (الممثل فقط يقدر يمنح الأدوار)
  if (isOwner() && (r.role === "assistant" || r.role === "leader") && u.role === "student") {
    patch.role = r.role; patch.leaderOf = r.role === "leader" ? r.subgroup : "";
  } else if ((r.role === "assistant" || r.role === "leader") && u.role === "student") setTimeout(() => toast("انقبل كطالب — الصفة (مساعد/ليدر) يعطيها الممثل بس"), 600);
  await S.api.batch([{ op: "update", path: `users/${u.uid}`, data: patch }, { op: "update", path: `roster/${r.id}`, data: { claimedBy: u.uid } }]);
  Object.assign(u, patch); r.claimedBy = u.uid;
  audit("approve", u.uid, `${r.name} · ${code} · ${kind}${patch.role ? " · " + ROLES[patch.role] : ""}`);
}
async function secMatch() {
  await ensure();
  // الطلبات الجديدة لازم تبين فوراً: نجيب «ينتظرون» طازة (عادة كم وثيقة) وندمجها بالكاش
  try {
    const w = [["status", "==", "pending"]]; if (!isStaff()) w.push(["subgroup", "==", S.profile.leaderOf]);
    const fresh = (await S.api.query("users", { where: w })).map((u) => ({ ...u, uid: u.id }));
    const ids = new Set(fresh.map((u) => u.uid));
    S.users = S.users.filter((u) => !(u.status === "pending" && !ids.has(u.uid)) && !ids.has(u.uid)).concat(fresh);
  } catch (e) { console.warn("pending", e); }
  if (!at("match")) return; const el = sec();
  if (!S.roster.length) { el.innerHTML = `<div class="note-card">ارفع القائمة الرسمية أولاً من قسم «القائمة الرسمية» حتى تكدر تقبل الطلبات.</div>`; return; }
  const pend = S.users.filter((u) => u.status === "pending").map((u) => ({ u, m: matchFor(u) }));
  // 🛡️ القبول الجماعي للطلاب بس: سجل بصفة (مساعد/ليدر) ياخذ صلاحيات — لازم يتراجع واحد واحد (أي شخص يعرف اسم زميله يكدر يسجّل بيه)
  const exact = pend.filter((x) => x.m.kind === "exact" && (x.m.r.role || "student") === "student");
  const order = { exact: 0, name: 1, diff: 2, claimed: 3, none: 4 };
  pend.sort((a, b) => order[a.m.kind] - order[b.m.kind]);
  el.innerHTML = `<div class="kpis">${[["ينتظرون", pend.length], ["أسماؤهم صحيحة", exact.length], ["تحتاج مراجعة", pend.length - exact.length], ["ما سجّلوا بعد", S.roster.filter((r) => !r.claimedBy).length]].map(([k, v]) => `<div class="kpi"><strong>${v}</strong><span>${k}</span></div>`).join("")}</div>
    ${exact.length ? `<button class="btn primary block mt" id="bulk">${icon.check} قبول كل اللي أسماؤهم صحيحة (${exact.length})</button>` : ""}
    <p class="muted small mt">هنا تطلع حسابات الناس اللي سجّلوا وينتظرون موافقة. «اسمه موجود بالقائمة» يعني اسمه وكروبه يطابقون القائمة الرسمية — تكدر تقبلهم كلهم بضغطة. عند القبول ياخذ اسمه وكوده من القائمة، والمساعد والليدر ياخذون صلاحياتهم تلقائياً. الباقي افتحه وراجعه.</p>
    <div class="mlist">${pend.map(({ u, m }) => `<div class="mrow" data-u="${esc(u.uid)}">
      <div><strong>${esc(u.name)}</strong><small dir="ltr">${esc(u.subgroup)}${u.code ? " · " + esc(u.code) : ""}</small>
        ${m.r && m.kind !== "exact" ? `<small class="official">بالقائمة: ${esc(m.r.name)} · ${esc(m.r.subgroup)} · ${esc(m.r.code || "")}</small>` : ""}</div>
      <span class="mk ${KIND[m.kind][1]}">${KIND[m.kind][0]}</span></div>`).join("") || `<div class="empty"><p>ماكو أحد ينتظر موافقة 👌</p></div>`}</div>`;
  const bulk = $("#bulk", el);
  if (bulk) confirmClick(bulk, async () => {
    let ok = 0, fail = 0;
    for (const { u, m } of exact) { try { await approveWith(u, m.r, "exact"); ok++; } catch (e) { console.warn(e); fail++; } }
    toast(`انقبل ${ok}${fail ? ` · فشل ${fail}` : ""}`); secMatch();
  }, `قبول ${exact.length} طالب؟ اضغط للتأكيد`);
  $$("[data-u]", el).forEach((row) => (row.onclick = () => { const x = pend.find((p) => p.u.uid === row.dataset.u); openMatch(x.u, x.m); }));
}
function openMatch(u, m) {
  const r = m.r;
  const b = openSheet(`<div class="form"><h2>${esc(u.name)}</h2>
    <span class="mk ${KIND[m.kind][1]}">${KIND[m.kind][0]}</span>
    <div class="scroll"><table class="tbl cmp"><thead><tr><th></th><th>اللي كتبه</th><th>القائمة الرسمية</th></tr></thead><tbody>
      <tr><td>الاسم</td><td>${esc(u.name)}</td><td>${r ? esc(r.name) : "—"}</td></tr>
      <tr><td>الكروب</td><td>${esc(u.subgroup)}</td><td>${r ? esc(r.subgroup) : "—"}</td></tr>
      <tr><td>الكود</td><td dir="ltr">${esc(u.code || "—")}</td><td dir="ltr">${r ? esc(r.code || "—") : "—"}</td></tr>
      ${r && r.role && r.role !== "student" ? `<tr><td>الصفة</td><td>—</td><td>${esc(ROLE_AR[r.role] || "")}</td></tr>` : ""}
    </tbody></table></div>
    <p class="muted small" dir="ltr">${esc(u.email || "")} · ${u.createdAt ? ago(u.createdAt) : ""}</p>
    ${r && r.role && r.role !== "student" ? `<div class="note-card bad">⚠️ هذا السجل بصفة «${esc(ROLE_AR[r.role] || r.role)}» — القبول يعطيه صلاحيات إدارة. تأكد إن الإيميل فوق مال الشخص نفسه (اسأله مباشرة) قبل ما تقبل.</div>` : ""}
    ${m.kind === "claimed" ? `<div class="note-card bad">هذا السجل مربوط بحساب ثاني. ممكن شخص سجّل باسم غيره، أو نفس الطالب سجّل بحسابين — راجعهم قبل أي إجراء.</div>` : ""}
    ${m.kind === "name" ? `<div class="note-card">بنفس الكروب ${m.many} أسماء تشبه هذا الاسم. تأكد إنه المقصود، أو ابحث يدوياً تحت.</div>` : ""}
    ${m.kind !== "exact" ? `<label class="field"><span>ابحث بالقائمة يدوياً</span><input id="rs" placeholder="اسم أو كود"></label><div id="rsr" class="pick"></div>` : ""}
    <div class="row-actions">
      ${r && m.kind !== "claimed" ? `<button class="btn primary" id="ap">قبول واعتماد بيانات القائمة</button>` : ""}
      <button class="btn danger" id="rej">رفض</button>
    </div></div>`);
  const ap = $("#ap", b);
  if (ap) ap.onclick = async () => { try { await approveWith(u, r, m.kind); closeSheet(); toast("انقبل وتطابق"); secMatch(); } catch (e) { toast(e.message || "تعذر", "err"); } };
  confirmClick($("#rej", b), async () => { await S.api.update(`users/${u.uid}`, { status: "rejected" }); u.status = "rejected"; audit("reject", u.uid, u.name); closeSheet(); secMatch(); });
  const rs = $("#rs", b);
  if (rs) rs.oninput = () => {
    const q = rs.value.trim(); const box = $("#rsr", b);
    if (q.length < 2) { box.innerHTML = ""; return; }
    const hits = S.roster.filter((x) => !liveClaim(x) && (normName(x.name).includes(normName(q)) || (x.code || "").toUpperCase() === q.toUpperCase())).slice(0, 8);
    box.innerHTML = hits.map((x) => `<button class="pick-row" data-r="${esc(x.id)}"><strong>${esc(x.name)}</strong><small dir="ltr">${esc(x.subgroup)} · ${esc(x.code || "")}</small></button>`).join("") || `<p class="muted small">ماكو نتائج</p>`;
    $$("[data-r]", box).forEach((x) => (x.onclick = async () => { try { await approveWith(u, S.roster.find((y) => y.id === x.dataset.r), "manual"); closeSheet(); toast("انقبل"); secMatch(); } catch (e) { toast(e.message || "تعذر", "err"); } }));
  };
}

/* =================== الطلاب =================== */
async function secUsers() {
  try { await ensure(); } catch { if (at("users")) sec().innerHTML = `<p class="muted">تعذر تحميل الطلاب</p>`; return; }
  if (!at("users")) return;
  const u = S.users, c = (f) => u.filter(f).length;
  sec().innerHTML = `<div class="kpis">${[["المسجلين", u.length], ["مقبول", c((x) => x.status === "approved")], ["قيد المراجعة", c((x) => x.status === "pending")], ["A / B", `${c((x) => x.mainGroup === "A")} / ${c((x) => x.mainGroup === "B")}`]].map(([k, v]) => `<div class="kpi"><strong>${v}</strong><span>${k}</span></div>`).join("")}</div>
    <div class="admin-tools">
      <div class="seg small">${[["pending", "قيد المراجعة"], ["approved", "مقبول"], ["staff", "الكادر"], ["rejected", "مرفوض"], ["all", "الكل"]].map(([k, t]) => `<button class="seg-b ${S.userFilter === k ? "on" : ""}" data-uf="${k}">${t}</button>`).join("")}</div>
      <div class="search">${icon.search}<input id="uq" type="search" placeholder="اسم، كود، بريد، كروب" value="${esc(S.userQ)}"></div>
    </div>
    <div id="ulist"></div>
    <div class="admin-foot"><button class="btn" id="csv">تصدير CSV</button><button class="btn ghost" id="reload">تحديث</button></div>`;
  $$("[data-uf]").forEach((b) => (b.onclick = () => { S.userFilter = b.dataset.uf; $$("[data-uf]").forEach((x) => x.classList.toggle("on", x === b)); listUsers(); }));
  $("#uq").oninput = (e) => { S.userQ = e.target.value; listUsers(); };
  $("#csv").onclick = () => downloadCSV(`mucom50-students-${today()}.csv`, [["الكود", "الاسم", "الاسم الرسمي", "المجموعة", "الكروب", "الدور", "الحالة", "البريد"],
    ...[...S.users].sort((a, b) => (a.subgroup + (a.code || "")).localeCompare(b.subgroup + (b.code || ""))).map((x) => [x.code, x.name, x.officialName, x.mainGroup, x.subgroup, ROLES[x.role], x.status, x.email])]);
  $("#reload").onclick = async () => { await ensure(true); secUsers(); };
  listUsers();
}
function listUsers() {
  const el = $("#ulist"); if (!el) return;
  const q = S.userQ.trim().toLowerCase();
  let list = S.users.filter((u) => S.userFilter === "all" ? true : S.userFilter === "staff" ? u.role !== "student" : u.status === S.userFilter);
  if (q) list = list.filter((u) => [u.name, u.officialName, u.code, u.email, u.subgroup].join(" ").toLowerCase().includes(q));
  list.sort((a, b) => (a.subgroup || "").localeCompare(b.subgroup || "") || (a.code || "~").localeCompare(b.code || "~") || a.name.localeCompare(b.name, "ar"));
  const counts = {}; S.users.forEach((u) => { const k = normName(u.name); counts[k] = (counts[k] || 0) + 1; });
  if (!list.length) { el.innerHTML = `<div class="empty"><p>ماكو أحد هنا</p></div>`; return; }
  el.innerHTML = `<p class="muted small count">${list.length} حساب</p>` + list.map((u) => `<div class="urow" data-u="${esc(u.uid)}">
    <div class="u-main"><strong>${esc(u.name)}</strong>${counts[normName(u.name)] > 1 ? `<span class="warn">مكرر؟</span>` : ""}<small>${esc(u.email || "")}</small></div>
    <div class="u-side"><span class="code ${u.code ? "" : "none"}">${esc(u.code || "—")}</span><span class="grp">${esc(u.subgroup)}</span>
      ${u.role !== "student" ? `<span class="role ${u.role}">${ROLES[u.role]}</span>` : ""}${(u.perms || []).some((x) => x === "academic" || x === "lectures") ? `<span class="role acad">🎓 مشرف</span>` : ""}
      ${u.status === "pending" ? `<span class="st open">جديد</span>` : u.status === "rejected" ? `<span class="st rej">مرفوض</span>` : ""}</div></div>`).join("");
  $$("[data-u]", el).forEach((r) => (r.onclick = () => openUser(r.dataset.u)));
}
function suggestCode(subgroup, uid) {
  const letter = SERIES[GROUPS.indexOf(subgroup)]; if (!letter) return "";
  const used = new Set([...S.users.filter((x) => x.uid !== uid).map((x) => x.code), ...S.roster.map((r) => r.code)].filter((c) => c && c[0] === letter).map((c) => parseInt(c.slice(1), 10)));
  let n = 1; while (used.has(n)) n++;
  return letter + String(n).padStart(2, "0");
}
function openUser(uid) {
  const u = S.users.find((x) => x.uid === uid); if (!u) return;
  const self = uid === S.user.uid;
  if (!self && u.code === "V1" && u.role === "admin") return toast("هذا حساب ممثل الدفعة — ما يتعدل من حساب ثاني");
  const lead = !isStaff();
  const b = openSheet(`<form id="uf" class="form">
    <h2>${esc(u.name)}</h2>
    <p class="muted small" dir="ltr">${esc(u.email || "")}${u.createdAt ? " · " + fmtDate(u.createdAt) : ""}</p>
    ${u.officialName && u.officialName !== u.name ? `<p class="muted small">الاسم الرسمي: ${esc(u.officialName)}</p>` : ""}
    <div class="two">
      <label class="field"><span>الكود</span><div class="inline"><input name="code" maxlength="8" dir="ltr" value="${esc(u.code || "")}" placeholder="C15"><button type="button" class="btn sm" id="sug">اقتراح</button></div></label>
      <label class="field"><span>الكروب</span><select name="subgroup" ${lead ? "disabled" : ""}>${GROUPS.map((g) => `<option ${g === u.subgroup ? "selected" : ""}>${g}</option>`).join("")}</select></label>
    </div>
    <label class="field"><span>الاسم</span><input name="name" value="${esc(u.name)}" maxlength="80"></label>
    <div class="field"><span>الحالة</span><div class="seg">${[["approved", "مقبول"], ["pending", "قيد المراجعة"], ["rejected", "مرفوض"]].map(([k, t]) => `<button type="button" class="seg-b ${u.status === k ? "on" : ""}" data-st="${k}" ${self ? "disabled" : ""}>${t}</button>`).join("")}</div></div>
    ${isOwner() ? `<div class="two">
      <label class="field"><span>الدور</span><select name="role" ${self ? "disabled" : ""}>${Object.entries(ROLES).map(([k, t]) => `<option value="${k}" ${u.role === k ? "selected" : ""}>${t}</option>`).join("")}</select></label>
      <label class="field"><span>قائد على كروب</span><select name="leaderOf"><option value="">—</option>${GROUPS.map((g) => `<option ${g === u.leaderOf ? "selected" : ""}>${g}</option>`).join("")}</select></label></div>` : ""}
    ${isOwner() && !self && !["admin", "assistant"].includes(u.role) ? `<div class="field"><span>صلاحيات إضافية <em>(فوك دوره الأساسي)</em></span><label class="switch"><input type="checkbox" name="pl" ${(u.perms || []).some((x) => x === "academic" || x === "lectures") ? "checked" : ""}><i></i><span>🎓 مشرف أكاديمي <em>(ينشر ويعدّل المحاضرات والملازم، يرفع ملاحظات الطلبة ويحذف المخالف، يضيف أسئلة وامتحانات للبنك ويراجع أسئلة الطلبة، ويجهّز المساعد — بدون تبليغات أو قبول حسابات أو إعدادات)</em></span></label></div>` : ""}
    <input type="hidden" name="status" value="${u.status}">
    <button class="btn primary block" type="submit">حفظ</button>
    ${isAdmin() && !self ? `<button class="btn danger block" type="button" id="udel">حذف الحساب</button>` : ""}</form>`);
  const f = $("#uf", b);
  $("#sug", f).onclick = () => { f.code.value = suggestCode(f.subgroup.value, uid); };
  $$("[data-st]", f).forEach((x) => (x.onclick = () => { $$("[data-st]", f).forEach((y) => y.classList.toggle("on", y === x)); f.status.value = x.dataset.st; }));
  f.onsubmit = async (e) => {
    e.preventDefault();
    const code = f.code.value.trim().toUpperCase();
    if (code && S.users.some((x) => x.uid !== uid && (x.code || "").toUpperCase() === code)) return toast(`الكود ${code} مستخدم لحساب ثاني`, "err");
    const patch = { code, status: f.status.value, name: cleanName(f.name.value), subgroup: f.subgroup.value, mainGroup: f.subgroup.value[0] };
    patch.k3 = nameKey(patch.name);
    if (isOwner() && f.role && !self) { patch.role = f.role.value; patch.leaderOf = patch.role === "leader" ? f.leaderOf.value || f.subgroup.value : ""; }
    if (isOwner() && f.pl && !self) { const had = (u.perms || []).some((x) => x === "academic" || x === "lectures"); if (f.pl.checked !== had) patch.perms = f.pl.checked ? [...new Set([...(u.perms || []).filter((x) => x !== "lectures"), "academic"])] : (u.perms || []).filter((x) => x !== "academic" && x !== "lectures"); }
    const changes = Object.keys(patch).filter((k) => k === "perms" || patch[k] !== u[k]);
    if (!changes.length) return closeSheet();
    try {
      await S.api.update(`users/${uid}`, patch);
      audit("user_edit", uid, `${patch.name}: ${changes.map((k) => `${k}=${patch[k]}`).join(", ")}`);
      Object.assign(u, patch); closeSheet(); listUsers(); toast("تم الحفظ");
    } catch (err) { console.error(err); toast("تعذر الحفظ — صلاحيات غير كافية", "err"); }
  };
  confirmClick($("#udel", b), async () => {
    const r = S.roster.find((x) => x.claimedBy === uid);
    await S.api.batch([{ op: "delete", path: `users/${uid}` }, ...(r ? [{ op: "update", path: `roster/${r.id}`, data: { claimedBy: "" } }] : [])]);
    if (r) r.claimedBy = "";
    S.users = S.users.filter((x) => x.uid !== uid); audit("user_delete", uid, u.name); closeSheet(); listUsers(); toast("تم الحذف");
  });
}

/* =================== القائمة الرسمية =================== */
async function secRoster() {
  await ensure(); if (!at("roster")) return;
  const R = S.roster, claimed = R.filter(liveClaim).length;
  sec().innerHTML = `<div class="kpis">${[["بالقائمة", R.length], ["سجّلوا", claimed], ["ما سجّلوا", R.length - claimed], ["النسبة", R.length ? Math.round((claimed / R.length) * 100) + "%" : "—"]].map(([k, v]) => `<div class="kpi"><strong>${v}</strong><span>${k}</span></div>`).join("")}</div>
    <div class="note-card mt">القائمة الرسمية هي المرجع: عند القبول، الاسم والكروب والكود والصفة ينأخذون منها. ارفع ملف Excel أو CSV فيه الأعمدة: الكود، الاسم، الكروب، والصفة.</div>
    <div class="row-actions"><label class="btn primary file-btn">${R.length ? "تحديث القائمة" : "رفع القائمة"}<input type="file" id="rf" accept=".csv,.xlsx,.xls,text/csv" hidden></label>
      ${R.length ? `<button class="btn" id="rcsv">تصدير مع الحالة</button><button class="btn" id="miss">تصدير اللي ما سجلوا</button>` : ""}</div>
    ${R.length ? `<div class="admin-tools"><div class="search">${icon.search}<input id="rq" type="search" placeholder="بحث بالقائمة"></div>
      <select id="rg"><option value="">كل الكروبات</option>${GROUPS.map((g) => `<option>${g}</option>`).join("")}</select>
      <label class="switch"><input type="checkbox" id="ronly"><i></i><span>بس اللي ما سجلوا</span></label></div><div id="rlist"></div>
      ${isAdmin() ? `<button class="btn danger sm mt" id="rclear">مسح القائمة كاملة</button>` : ""}` : ""}`;
  $("#rf").onchange = (e) => e.target.files[0] && importRoster(e.target.files[0]);
  if (!R.length) return;
  const rows = (rs) => rs.map((r) => [r.code, r.name, r.subgroup, ROLE_AR[r.role] || "طالب", liveClaim(r) ? "سجّل" : "ما سجّل"]);
  const head = ["الكود", "الاسم", "الكروب", "الصفة", "الحالة"];
  $("#rcsv").onclick = () => downloadCSV(`roster-status-${today()}.csv`, [head, ...rows(sortR(R))]);
  $("#miss").onclick = () => downloadCSV(`not-registered-${today()}.csv`, [head, ...rows(sortR(R.filter((r) => !liveClaim(r))))]);
  const draw = () => {
    const q = $("#rq").value.trim(), g = $("#rg").value, only = $("#ronly").checked;
    let L = R.filter((r) => (!g || r.subgroup === g) && (!only || !liveClaim(r)) && (!q || normName(r.name).includes(normName(q)) || (r.code || "").toUpperCase().includes(q.toUpperCase())));
    L = sortR(L);
    $("#rlist").innerHTML = `<p class="muted small count">${L.length}</p>` + L.slice(0, 300).map((r) => `<div class="urow ${isStaff() ? "" : "static"}" data-redit="${esc(r.id)}"><div class="u-main"><strong>${esc(r.name)}</strong></div>
      <div class="u-side"><span class="code ${r.code ? "" : "none"}">${esc(r.code || "—")}</span><span class="grp">${esc(r.subgroup)}</span>${r.role && r.role !== "student" ? `<span class="role ${r.role}">${ROLE_AR[r.role]}</span>` : ""}${liveClaim(r) ? `<span class="st ok">سجّل</span>` : `<span class="st open">ما سجّل</span>`}</div></div>`).join("") + (L.length > 300 ? `<p class="muted small">… استخدم البحث لعرض الباقي</p>` : "");
  };
  ["rq", "rg", "ronly"].forEach((id) => ($("#" + id).oninput = draw)); draw();
  $("#rlist").onclick = (e) => { const x = e.target.closest("[data-redit]"); if (x && isStaff()) editRosterRow(R.find((r) => r.id === x.dataset.redit), draw); };
  confirmClick($("#rclear"), async () => {
    await S.api.batch(R.map((r) => ({ op: "delete", path: `roster/${r.id}` })));
    audit("roster_clear", "", `${R.length} سجل`); S.roster = []; toast("انمسحت القائمة"); secRoster();
  }, "يمسح كل القائمة! اضغط للتأكيد");
}
// تصحيح سطر بالقائمة الرسمية (الاسم أو الكروب). الكود يبقى نفسه لأن الدرجات والمعلومات مربوطة بيه
function editRosterRow(r, redraw) {
  if (!r) return;
  const u = S.users.find((x) => x.uid === r.claimedBy && x.code === r.code);
  const b = openSheet(`<div class="form"><h2>تصحيح بالقائمة الرسمية</h2><p class="muted small">الكود <b dir="ltr">${esc(r.code)}</b> يبقى نفسه، لأن الدرجات والمعلومات الخاصة مربوطة بيه.</p>
    <label class="field"><span>الاسم الرسمي</span><input id="rn" value="${esc(r.name)}"></label>
    <label class="field"><span>الكروب</span><select id="rsg">${GROUPS.map((g) => `<option ${g === r.subgroup ? "selected" : ""}>${g}</option>`).join("")}</select></label>
    ${u ? `<p class="muted small">مسجّل بحساب: ${esc(u.name)} — التعديل ينطبق على حسابه هم.</p>` : ""}
    <button class="btn primary block" id="rsv">حفظ التصحيح</button></div>`);
  $("#rsv", b).onclick = async () => {
    const name = cleanName($("#rn", b).value), subgroup = $("#rsg", b).value;
    if (name.length < 6) return toast("الاسم قصير", "err");
    const ops = [{ op: "update", path: `roster/${r.id}`, data: { name, subgroup, k3: nameKey(name) } }];
    if (u) ops.push({ op: "update", path: `users/${u.uid}`, data: { officialName: name, subgroup, mainGroup: subgroup[0], k3: nameKey(name) } });
    try { await S.api.batch(ops); } catch (e) { console.error(e); return toast("تعذر الحفظ", "err"); }
    audit("roster_edit", r.code, `${r.subgroup}→${subgroup} · ${name}`);
    Object.assign(r, { name, subgroup, k3: nameKey(name) }); if (u) Object.assign(u, { officialName: name, subgroup, mainGroup: subgroup[0] });
    closeSheet(); toast("انصحّح ✓"); redraw();
  };
}
const sortR = (L) => [...L].sort((a, b) => a.subgroup.localeCompare(b.subgroup) || (a.code || "~").localeCompare(b.code || "~") || a.name.localeCompare(b.name, "ar"));

async function importRoster(file) {
  let table;
  try { table = await readTable(file); } catch (e) { return toast("تعذر قراءة الملف", "err"); }
  if (table.length < 2) return toast("الملف فارغ أو ما بيه عناوين", "err");
  const head = table[0], body = table.slice(1);
  const g = { name: guessCol(head, ["الاسم", "اسم", "name"]), subgroup: guessCol(head, ["الكروب", "كروب", "المجموعة العملية", "group", "مجموعة"]), code: guessCol(head, ["الكود", "كود", "code", "رمز"]), role: guessCol(head, ["الصفة", "صفة", "الدور", "role"]) };
  const opts = (sel, opt) => `${opt ? `<option value="-1">— بدون —</option>` : ""}${head.map((h, i) => `<option value="${i}" ${i === sel ? "selected" : ""}>${esc(h || "عمود " + (i + 1))}</option>`).join("")}`;
  const b = openSheet(`<div class="form"><h2>استيراد القائمة الرسمية</h2>
    <p class="muted small">${esc(file.name)} · ${body.length} صف</p>
    <div class="two"><label class="field"><span>عمود الاسم</span><select id="c-name">${opts(g.name)}</select></label><label class="field"><span>الكروب (A1–B6)</span><select id="c-sg">${opts(g.subgroup)}</select></label></div>
    <div class="two"><label class="field"><span>الكود</span><select id="c-code">${opts(g.code, true)}</select></label><label class="field"><span>الصفة</span><select id="c-role">${opts(g.role, true)}</select></label></div>
    <label class="switch"><input type="checkbox" id="gen" checked><i></i><span>توليد كود للي ما عنده (حسب نظام السلاسل A–L)</span></label>
    <div id="prev"></div>
    <button class="btn primary block" id="go" disabled>استيراد</button></div>`);
  let parsed = [];
  const run = () => {
    const ci = (id) => +$(id, b).value;
    const [n, s, c, ro] = ["#c-name", "#c-sg", "#c-code", "#c-role"].map(ci);
    const seen = new Map(), bad = [], dup = [];
    parsed = [];
    body.forEach((row, i) => {
      const rec = { k3: nameKey(row[n]), name: cleanName(row[n]), uniId: "", subgroup: normGroup(row[s]), code: c >= 0 ? String(row[c] || "").trim().toUpperCase().replace(/\//g, "") : "", role: ro >= 0 ? roleFrom(row[ro]) : "student" };
      if (!rec.name) return;
      if (!rec.subgroup) { bad.push(`${i + 2}: ${row[s] || "فارغ"}`); return; }
      const key = rec.code || "";
      if (key && seen.has(key)) { dup.push(key); return; }
      if (key) seen.set(key, 1);
      parsed.push(rec);
    });
    if ($("#gen", b).checked) {
      const used = new Set([...parsed.map((r) => r.code), ...S.roster.map((r) => r.code), ...S.users.map((x) => x.code)].filter(Boolean));
      const next = {};
      parsed.forEach((r) => {
        if (r.code) return;
        const old2 = S.roster.find((x) => x.code && normName(x.name) === normName(r.name) && x.subgroup === r.subgroup); if (old2) { r.code = old2.code; return; }
        const L = SERIES[GROUPS.indexOf(r.subgroup)]; let k = next[L] || 1, code;
        do { code = L + String(k++).padStart(2, "0"); } while (used.has(code));
        next[L] = k; used.add(code); r.code = code;
      });
    }
    const codeDup = parsed.map((r) => r.code).filter((x, i, a) => x && a.indexOf(x) !== i);
    const byG = {}; parsed.forEach((r) => (byG[r.subgroup] = (byG[r.subgroup] || 0) + 1));
    $("#prev", b).innerHTML = `<div class="preview">
      <p><strong>${parsed.length}</strong> طالب جاهز للاستيراد</p>
      <div class="gcount" style="grid-template-columns:repeat(${Math.min(6, GROUPS.length)},1fr)">${GROUPS.map((x) => `<span><b dir="ltr">${x}</b>${byG[x] || 0}</span>`).join("")}</div>
      ${bad.length ? `<p class="bad">كروب غير صالح (${bad.length}) — الصف: ${esc(bad.slice(0, 6).join("، "))}${bad.length > 6 ? "…" : ""}</p>` : ""}
      ${dup.length ? `<p class="bad">مكرر — ما ينستورد (${dup.length}): ${esc(dup.slice(0, 5).join("، "))}</p>` : ""}
      <p class="muted small">الصفات: ${["admin", "assistant", "leader"].map((k) => `${ROLE_AR[k]} ${parsed.filter((r) => r.role === k).length}`).join(" · ")}</p>
      ${codeDup.length ? `<p class="bad">كود مكرر: ${esc([...new Set(codeDup)].slice(0, 6).join("، "))} — صلّحه بالملف</p>` : ""}
      <p class="muted small">الصفوف اللي بيها مشكلة ما تنستورد. السجلات الموجودة تتحدث وتبقى مطابقتها.</p></div>`;
    const noKey = parsed.filter((r) => !r.code).length;
    if (noKey) $("#prev", b).querySelector(".preview").insertAdjacentHTML("beforeend", `<p class="bad">${noKey} صف بدون كود — شغّل «توليد كود»</p>`);
    $("#go", b).disabled = !parsed.length || codeDup.length > 0 || noKey > 0;
  };
  $$("select, #gen", b).forEach((x) => (x.onchange = run)); run();
  $("#go", b).onclick = async () => {
    const btn = $("#go", b); btn.disabled = true; btn.textContent = "جاري الاستيراد…";
    const existing = new Map(S.roster.map((r) => [r.id, r]));
    // رقم الوثيقة = الكود
    try {
      await S.api.batch(parsed.map((r) => { const id = r.code; return { op: "set", path: `roster/${id}`, data: existing.has(id) ? r : { ...r, claimedBy: "" }, merge: true }; }));
      audit("roster_import", "", `${parsed.length} طالب من ${file.name}`);
      S.roster = null; closeSheet(); toast(`انستورد ${parsed.length}`); secRoster();
    } catch (e) { console.error(e); toast("تعذر الاستيراد", "err"); btn.disabled = false; btn.textContent = "استيراد"; }
  };
}

/* =================== البطاقات الشخصية =================== */
async function secCards() {
  const sets = (await S.api.query("personalInfo").catch(() => [])).filter((s) => s.kind !== "grade" && s.kind !== "seminars").sort((a, b) => b.createdAt - a.createdAt);
  if (!at("cards")) return;
  sec().innerHTML = `<div class="note-card"><strong>شنو هذا القسم؟</strong> ترفع ملف Excel فيه معلومة تختلف من طالب لطالب — مثل <b>قاعة الامتحان</b> أو <b>مجموعة السمنار</b>. (للدرجات استعمل قسم «الدرجات والنتائج».) كل طالب يشوف السطر الخاص بيه بس (حسب كوده) بتبويب «دراستي» تحت «معلومات تخصّك»، ومحد يشوف معلومات غيره.</div>
    <div class="row-actions"><button class="btn primary" id="newc">${icon.plus.replace(/24/g, "16")} رفع ملف جديد</button></div>
    <div class="clist">${sets.map((s) => `<div class="crow"><div><strong>${esc(s.title)}</strong><small>${fmtDate(s.createdAt)} · ${(s.columns || []).map(esc).join("، ")}${s.rowCount != null ? ` · ${s.rowCount} صف` : ""}</small></div>
      <div class="u-side"><label class="switch sm"><input type="checkbox" data-act="${esc(s.id)}" ${s.active ? "checked" : ""}><i></i></label><button class="btn sm danger" data-del="${esc(s.id)}">حذف</button></div></div>`).join("") || `<div class="empty"><p>ما رفعت أي ملف بعد</p></div>`}</div>`;
  $("#newc").onclick = newCard;
  $$("[data-act]").forEach((x) => (x.onchange = async () => { await S.api.update(`personalInfo/${x.dataset.act}`, { active: x.checked }); toast(x.checked ? "صارت ظاهرة للطلاب" : "انخفت عن الطلاب"); }));
  $$("[data-del]").forEach((x) => confirmClick(x, async () => {
    const id = x.dataset.del, rows = await S.api.query(`personalInfo/${id}/rows`);
    await S.api.batch([...rows.map((r) => ({ op: "delete", path: `personalInfo/${id}/rows/${r.id}` })), { op: "delete", path: `personalInfo/${id}` }]);
    audit("card_delete", id, ""); toast("انحذفت"); secCards();
  }, "متأكد؟"));
}
async function newCard() {
  await ensure();
  const b = openSheet(`<div class="form"><h2>رفع معلومات تخصّ كل طالب</h2>
    <label class="field"><span>العنوان (يشوفه الطالب)</span><input id="ct" maxlength="80" placeholder="قاعات امتحان نصف السنة"></label>
    <label class="field"><span>ملاحظة للطلاب <em>(اختياري)</em></span><input id="cn" maxlength="200" placeholder="احضر قبل الموعد بـ 20 دقيقة"></label>
    <label class="btn file-btn block">اختر ملف Excel / CSV<input type="file" id="cf" accept=".csv,.xlsx,.xls,text/csv" hidden></label>
    <div id="cmap"></div></div>`);
  $("#cf", b).onchange = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    let table; try { table = await readTable(file); } catch { return toast("تعذر قراءة الملف", "err"); }
    if (table.length < 2) return toast("الملف فارغ", "err");
    const head = table[0], body = table.slice(1);
    const kc = guessCol(head, ["الكود", "كود", "code"]), ku = -1;
    $("#cmap", b).innerHTML = `<p class="muted small">${esc(file.name)} · ${body.length} صف</p>
      <label class="field"><span>عمود كود الطالب <em>(حتى نعرف كل سطر لمن)</em></span><select id="kcol">${head.map((h, i) => `<option value="${i}" ${i === kc ? "selected" : ""}>${esc(h)}</option>`).join("")}</select></label>
      <div class="field"><span>شنو يشوف الطالب من الملف؟</span><div class="chips">${head.map((h, i) => `<label class="chip-check"><input type="checkbox" data-col="${i}" ${i !== kc && i !== ku ? "checked" : ""}><span>${esc(h)}</span></label>`).join("")}</div></div>
      <div id="cprev"></div><button class="btn primary block" id="csave">نشر للطلاب</button>`;
    let rows = [];
    const prev = () => {
      const k = +$("#kcol", b).value;
      const cols = $$("[data-col]", b).filter((x) => x.checked).map((x) => +x.dataset.col);
      const unmatched = []; rows = [];
      body.forEach((r) => {
        let key = String(r[k] || "").trim(); if (!key) return;
        key = key.toUpperCase().replace(/\//g, "");
        rows.push({ key, values: Object.fromEntries(cols.map((c) => [head[c], String(r[c] ?? "")])) });
      });
      const known = new Set([...S.roster.map((r) => r.code), ...S.users.map((u) => u.code)].filter(Boolean));
      const unknown = rows.filter((r) => !known.has(r.key)).map((r) => r.key);
      $("#cprev", b).innerHTML = `<div class="preview"><p><strong>${rows.length}</strong> صف جاهز · ${cols.length} عمود</p>
        ${unknown.length ? `<p class="warn-t">أكواد ما تعود لأي طالب معروف (${unknown.length}): ${esc(unknown.slice(0, 6).join("، "))}</p>` : ""}
        ${rows[0] ? `<p class="muted small">مثال (${esc(rows[0].key)}): ${esc(Object.entries(rows[0].values).map(([a, v]) => `${a}: ${v}`).join(" · "))}</p>` : ""}</div>`;
      return cols;
    };
    $$("#kcol, [data-col]", b).forEach((x) => (x.onchange = prev)); prev();
    $("#csave", b).onclick = async () => {
      const title = $("#ct", b).value.trim(); if (!title) return toast("اكتب عنوان", "err");
      const cols = prev(); if (!rows.length || !cols.length) return toast("ماكو بيانات", "err");
      const btn = $("#csave", b); btn.disabled = true; btn.textContent = "جاري النشر…";
      try {
        const id = S.api.newId("personalInfo");
        await S.api.batch(rows.map((r) => ({ op: "set", path: `personalInfo/${id}/rows/${r.key}`, data: { values: r.values } })));
        await S.api.set(`personalInfo/${id}`, { title, note: $("#cn", b).value.trim(), columns: cols.map((c) => head[c]), active: true, rowCount: rows.length, createdAt: NOW });
        audit("card_create", id, `${title} · ${rows.length} صف`); closeSheet(); toast("انتشر — كل طالب يشوف معلوماته بس"); secCards();
      } catch (e) { console.error(e); toast("تعذر النشر", "err"); btn.disabled = false; btn.textContent = "نشر للطلاب"; }
    };
  };
}

/* =================== المواد (حسب المرحلة) =================== */
let subjStage = null;
async function secSubjects() {
  const all = await getSubjects(true).catch(() => []);
  if (subjStage == null) subjStage = currentStage();
  const list = all.filter((x) => x.stage === subjStage);
  const defs = DEFAULT_SUBJECTS[subjStage] || [];
  if (!at("subjects")) return;
  sec().innerHTML = `<p class="muted small">مواد كل مرحلة تظهر بتبويب «المحاضرات». مواد المراحل السابقة تبقى كأرشيف للطلاب.</p>
    <div class="seg small mt">${STAGES.map((st) => `<button class="seg-b ${st === subjStage ? "on" : ""}" data-sst="${st}">${STAGE_NAMES[st]}</button>`).join("")}</div>
    <div class="clist">${list.map((x, i) => `<div class="crow static"><div><strong dir="auto">${esc(x.name)}</strong></div>
      <div class="u-side"><button class="btn sm ghost" data-up="${esc(x.id)}" ${i ? "" : "disabled"} aria-label="لفوق">↑</button><button class="btn sm" data-ren="${esc(x.id)}">تعديل</button><button class="btn sm danger" data-sdel="${esc(x.id)}">حذف</button></div></div>`).join("") || `<div class="empty"><p>ماكو مواد لهالمرحلة</p></div>`}</div>
    <form id="addsub" class="inline mt"><input name="n" maxlength="60" placeholder="اسم مادة جديدة"><button class="btn primary-soft" type="submit">إضافة</button></form>
    ${!list.length && defs.length ? `<button class="btn block mt" id="defs">إضافة مواد المرحلة ${STAGE_NAMES[subjStage]} الافتراضية (${defs.length})</button>` : ""}`;
  $$("[data-sst]").forEach((b) => (b.onclick = () => { subjStage = +b.dataset.sst; secSubjects(); }));
  $("#addsub").onsubmit = async (e) => {
    e.preventDefault(); const n = e.target.n.value.trim(); if (!n) return;
    await S.api.add("subjects", { name: n, stage: subjStage, order: list.length, createdAt: NOW }); audit("subject_create", "", `${n} · ${subjStage}`); S.subjects = null; secSubjects();
  };
  const d = $("#defs"); if (d) d.onclick = async () => {
    await S.api.batch(defs.map((n, i) => ({ op: "set", path: `subjects/${S.api.newId("subjects")}`, data: { name: n, stage: subjStage, order: i, createdAt: NOW } })));
    audit("subject_create", "", `${defs.length} مادة · ${subjStage}`); S.subjects = null; toast("انضافت المواد"); secSubjects();
  };
  $$("[data-ren]").forEach((b) => (b.onclick = async () => {
    const x = list.find((y) => y.id === b.dataset.ren);
    const bd = openSheet(`<form id="rn" class="form"><h2>تعديل المادة</h2><label class="field"><span>الاسم</span><input name="n" maxlength="60" value="${esc(x.name)}"></label>
      <label class="field"><span>المرحلة</span><select name="st">${STAGES.map((st) => `<option value="${st}" ${st === x.stage ? "selected" : ""}>${STAGE_NAMES[st]}</option>`).join("")}</select></label>
      <button class="btn primary block" type="submit">حفظ</button></form>`);
    $("#rn", bd).onsubmit = async (e) => { e.preventDefault(); await S.api.update(`subjects/${x.id}`, { name: e.target.n.value.trim() || x.name, stage: +e.target.st.value }); S.subjects = null; closeSheet(); secSubjects(); };
  }));
  $$("[data-up]").forEach((b) => (b.onclick = async () => {
    const i = list.findIndex((y) => y.id === b.dataset.up); if (i < 1) return;
    const order = list.map((y) => y.id); [order[i - 1], order[i]] = [order[i], order[i - 1]];
    await S.api.batch(order.map((id, k) => ({ op: "update", path: `subjects/${id}`, data: { order: k } }))); S.subjects = null; secSubjects();
  }));
  $$("[data-sdel]").forEach((b) => confirmClick(b, async () => {
    const id = b.dataset.sdel, n = await S.api.count("lectures", { where: [["subject", "==", id]] });
    if (n) return toast(`بهالمادة ${pl(n, "محاضرة")} — احذفها أو انقلها أولاً`, "err");
    await S.api.del(`subjects/${id}`); audit("subject_delete", id, ""); S.subjects = null; secSubjects();
  }, "متأكد؟"));
}

/* =================== المسودات =================== */
async function secDrafts() {
  const list = (await S.api.query("drafts").catch(() => [])).sort((a, b) => (a.isTemplate - b.isTemplate) || ((a.publishAt || 9e15) - (b.publishAt || 9e15)));
  if (!at("drafts")) return;
  sec().innerHTML = `<p class="muted small">المجدولة تنتشر تلقائياً بموعدها إذا مفعّلة الإعدادات المتقدمة (Cloud Functions). بدونها، انشرها من هنا بضغطة.</p>
    <div class="clist">${list.map((d) => `<div class="crow" data-d="${esc(d.id)}"><div><strong>${esc(d.title)}</strong>
      <small>${d.isTemplate ? "قالب" : d.publishAt ? `${icon.clock} ${fmtDateTime(d.publishAt)}${d.publishAt < Date.now() ? " · فات الموعد" : ""}` : "مسودة"} · ${esc(targetLabel(d.target))}</small></div>
      <div class="u-side">${d.isTemplate ? "" : `<button class="btn sm" data-pub="${esc(d.id)}">نشر الآن</button>`}<button class="btn sm danger" data-del="${esc(d.id)}">حذف</button></div></div>`).join("") || `<div class="empty"><p>ماكو مسودات أو قوالب. من نافذة التبليغ الجديد افتح «جدولة / حفظ».</p></div>`}</div>`;
  $$("[data-d]").forEach((r) => (r.onclick = (e) => { if (e.target.closest("button")) return; openCompose({ draft: list.find((d) => d.id === r.dataset.d) }); }));
  $$("[data-pub]").forEach((x) => confirmClick(x, async () => { const d = list.find((y) => y.id === x.dataset.pub); await publish(d, d.id, true); secDrafts(); }, "تأكيد النشر"));
  $$("[data-del]").forEach((x) => confirmClick(x, async () => { await S.api.del(`drafts/${x.dataset.del}`); secDrafts(); }, "متأكد؟"));
}

/* =================== السجل =================== */
const ACT = { grade_edit: "تعديل درجة", approve: "قبول", reject: "رفض", user_edit: "تعديل حساب", user_delete: "حذف حساب", ann_create: "نشر تبليغ", ann_edit: "تعديل تبليغ", ann_delete: "حذف تبليغ", ann_pin: "تثبيت", ctl_switch: "🎛️ مفتاح", ctl_note: "🎛️ شريط تنبيه", ctl_auto: "🎛️ أتمتة", ctl_job: "🎛️ أمر مجدول", ctl_exam: "🎛️ جدول الامتحانات", roster_import: "استيراد القائمة", roster_clear: "مسح القائمة", card_create: "بطاقة جديدة", card_delete: "حذف بطاقة", poll_create: "استبيان", poll_delete: "حذف استبيان", event_create: "موعد", event_edit: "تعديل موعد", event_delete: "حذف موعد", ticket_update: "رد على طلب", lecture_create: "محاضرة جديدة", lecture_edit: "تعديل محاضرة", lecture_delete: "حذف محاضرة", lecture_import: "استيراد محاضرات", site_edit: "تعديل الصفحة الرئيسية", subject_create: "إضافة مادة", subject_delete: "حذف مادة", settings: "الإعدادات" };
// 🧠 «العقل»: يفتح مجسمه (/brain/ — صفحة مستقلة، المفتاح بالتلفون من رابط الإشعار) أو يطلب الرابط من جديد (config/public.brainAsk ← auto.py يدزه خلال نص ساعة)
function secBrain(el) {
  const pk = S.profile && S.profile.brainKey;   // العقل يكتب المفتاح بحسابك (brain.py) ← ينحفظ بالتلفون
  let has = false; try { if (typeof pk === "string" && /^[A-Za-z0-9_-]{43}$/.test(pk)) localStorage.setItem("mucom50.brainKey", pk); has = !!localStorage.getItem("mucom50.brainKey"); } catch {}
  el.innerHTML = `<div class="card-pad">
    <p>${has ? "🔑 مفتاح العقل محفوظ بهالتلفون — يفتحلك النسخة الكاملة." : "⏳ مفتاح العقل بعده ما وصل لحسابك — يوصل وحده خلال نص ساعة. إذا طوّل، دوس «ابعثه مرة ثانية»."}</p>
    <p class="muted small">المجسم: العقل بالنص، والأجزاء حواليه بألوان (أخضر زين · أصفر يراقبه · أحمر يحتاجك)، والدستور حلقة تضوي وقت الفحص، وتحتها «آخر شي سوّاه» و«قائمة التطوير». يتحدّث كل نص ساعة.</p>
    <a class="btn primary block mt" href="/brain/" target="_blank" rel="noopener">🧠 افتح العقل</a>
    <button class="btn block mt" id="brn-ask">📨 ابعثه مرة ثانية</button>
    <p class="muted small mt">المفتاح يوصل لحسابك وحساب أحمد بس، والمنصة تحفظه بتلفونكم وحدها.</p></div>`;
  const b = $("#brn-ask", el);
  b.onclick = async () => {
    b.disabled = true;
    try { await S.api.set("config/public", { brainAsk: Date.now() }, true); toast("انطلب ✓ — المفتاح يوصلك خلال نص ساعة"); }
    catch (er) { b.disabled = false; toast("ما انطلب: " + (er.code || er.message), "err"); }
  };
}
async function secAudit() {
  const list = await S.api.query("audit", { orderBy: [["at", "desc"]], limit: 150 }).catch(() => []);
  if (!at("audit")) return;
  sec().innerHTML = `<p class="muted small">آخر ${list.length} عملية للكادر.</p><ol class="audit">${list.map((a) => `<li><div><strong>${esc(ACT[a.action] || a.action)}</strong> · ${esc(a.actorName || "")}<small>${esc(a.detail || "")}</small></div><time>${fmtDateTime(a.at)}</time></li>`).join("") || `<div class="empty"><p>فارغ</p></div>`}</ol>
    ${list.length ? `<button class="btn mt" id="acsv">تصدير CSV</button>` : ""}`;
  const c = $("#acsv"); if (c) c.onclick = () => downloadCSV(`audit-${today()}.csv`, [["الوقت", "المنفّذ", "العملية", "التفاصيل"], ...list.map((a) => [new Date(a.at).toLocaleString("en-GB"), a.actorName, ACT[a.action] || a.action, a.detail])]);
}

/* =================== 📜 الدستور =================== */
// CONSTITUTION.md (ينشر ويا الموقع) + نتيجة فحصه بهالنسخة (__/constitution.json من pages.yml) + آخر محاولة نشر (GitHub — عام، بدون توكن)
async function secLaw() {
  const el = sec(), nc = { cache: "no-cache" };
  const [md, rep, run] = await Promise.all([
    fetch("CONSTITUTION.md", nc).then((r) => (r.ok ? r.text() : "")).catch(() => ""),
    fetch("__/constitution.json", nc).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    fetch("https://api.github.com/repos/MUCOM50/mucom50.github.io/actions/workflows/pages.yml/runs?per_page=1&exclude_pull_requests=true").then((r) => (r.ok ? r.json() : null)).then((j) => j && (j.workflow_runs || [])[0]).catch(() => null)]);
  if (!at("law")) return;
  if (!md) { el.innerHTML = `<p class="muted pad">ما كدرت أفتح الدستور — يحتاج نت.</p>`; return; }
  const inl = (t) => esc(t).replace(/`([^`]+)`/g, '<code dir="ltr">$1</code>').replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  const A = new Map(((rep && rep.arts) || []).map((a) => [a.n, a]));
  const parts = []; let art = null, pre = [];
  const close = () => { if (pre.length) { parts.push(`<div class="law-pre">${pre.join("")}</div>`); pre = []; } if (art) { parts.push(art.html + `${art.body.length ? `<div class="law-b">${art.body.join("")}</div>` : ""}${art.note}</article>`); art = null; } };
  for (const raw of md.split("\n")) {
    const L = raw.trim();
    const m = L.match(/^\*\*م(\d+)\s*(🤖|👀)\s*(.+?)\*\*$/);
    if (m) {
      close(); const n = +m[1], r = A.get(n), auto = m[2] === "🤖";
      const st = !auto ? `<span class="law-s rv">👀 مراجعة</span>` : !r ? `<span class="law-s">🤖</span>` : r.skip ? `<span class="law-s">⏭️ ${esc(r.msg[0] || "")}</span>` : r.ok ? `<span class="law-s ok">✅ عبرت</span>` : `<span class="law-s no">❌ انكسرت</span>`;
      art = { html: `<article class="law-a ${auto ? "auto" : "rev"}${r && r.ok === false ? " no" : ""}"><h4><i>م${n}</i>${inl(m[3])}${st}</h4>`, body: [],
        note: auto && r && !r.skip && r.msg && r.msg.length ? `<p class="law-n">${r.msg.slice(0, 3).map(esc).join("<br>")}</p>` : "" };
      continue;
    }
    if (/^#\s/.test(L) || L === "---") { close(); continue; }
    if (/^##\s/.test(L)) { close(); parts.push(`<h3 class="law-h">${inl(L.replace(/^##\s*/, ""))}</h3>`); continue; }
    if (/^>/.test(L)) { const t = L.replace(/^>\s?/, ""); if (art) close(); if (t) pre.push(`<p>${inl(t.replace(/^-\s+/, "• "))}</p>`); continue; }
    if (/^\|/.test(L)) { if (/^\|\s*-/.test(L) || /المادة\s*\|/.test(L)) continue; const c = L.split("|").slice(1, -1).map((x) => x.trim()); if (c.length >= 4) parts.push(`<p class="law-x">⚠️ ${inl(c[0])} · ${inl(c[1])} — ${inl(c[2])} (لحد ${inl(c[3])})</p>`); continue; }
    if (!L) continue;
    const h = /^-\s+/.test(L) ? `<p class="law-li">• ${inl(L.replace(/^-\s+/, ""))}</p>` : `<p>${inl(L)}</p>`;
    if (art) art.body.push(h); else parts.push(h);
  }
  close();
  const nA = [...A.values()].filter((a) => a.k === "auto").length, nR = [...A.values()].filter((a) => a.k === "review").length;
  const runLine = run ? (run.status !== "completed" ? `⏳ نشر جديد يدا ينفحص هسة` : run.conclusion === "success" ? `✅ آخر محاولة نشر عبرت ${ago(new Date(run.updated_at).getTime())}` : `❌ آخر محاولة نشر انرفضت ${ago(new Date(run.updated_at).getTime())} — التحديث ما انتشر لحد ما تتعالج`) : "";
  el.innerHTML = `<div class="law">
    <div class="law-top ${rep && rep.pass === false ? "no" : ""}"><b>📜 دستور منصة MUCOM 50</b>
      <span>${rep ? `${rep.pass ? "✅ هالنسخة عبرت كل المواد" : "❌ بيها مادة مكسورة"} · 🤖 ${nA} تنفحص وحدها · 👀 ${nR} مراجعة${rep.exc ? ` · ⚠️ ${rep.exc} استثناء مؤقت` : ""}` : "نتيجة الفحص تطلع بعد أول نشر"}</span>
      ${runLine ? `<small>${runLine}${run && run.html_url ? ` · <a href="${esc(run.html_url)}" target="_blank" rel="noopener">التفاصيل</a>` : ""}</small>` : ""}</div>
    ${parts.join("")}</div>`;
}

/* =================== الإعدادات =================== */
async function secSettings() {
  const [pub, priv, ai] = await Promise.all([S.api.get("config/public"), S.api.get("config/private"), S.api.get("config/ai").catch(() => null)]);
  const FBP = (await import("./ai.js")).FB_PRESETS;
  if (!at("settings")) return;
  sec().innerHTML = `<form id="sf" class="form card-pad">
    <label class="field"><span>المرحلة الحالية للدفعة</span><select name="stage">${STAGES.map((st) => `<option value="${st}" ${st === currentStage() ? "selected" : ""}>${STAGE_NAMES[st]}</option>`).join("")}</select></label>
    <p class="muted small">لما تنتقل الدفعة لمرحلة جديدة غيّرها هنا: التسجيل ياخذها تلقائياً، وتبويب المحاضرات يفتح على موادها، والمراحل القديمة تبقى أرشيف.</p>
    <label class="switch"><input type="checkbox" name="req" ${pub?.requireApproval !== false ? "checked" : ""}><i></i><span>المنصة خاصة: ما أحد يدخل إلا بعد موافقة الكادر (موصى به)</span></label>
    <p class="muted small">مشغّل (الافتراضي): أي أحد يكدر يدخل بحساب Google، بس ما يشوف التبليغات والمحاضرات إلا بعد ما يتطابق ويا القائمة الرسمية. إذا طفيته، أي حساب Google يشوف المحتوى مباشرة.</p>
    <h3 class="mt">✨ المساعد الذكي (Gemini)</h3>
    <p class="muted small">يشغّل «اسأل المنصة» للطلاب، وزر «رتّب النص» بالتبليغات. المفتاح من aistudio.google.com.</p>
    <label class="field"><span>مفتاح Gemini API</span><input name="aik" dir="ltr" autocomplete="off" value="${esc(ai?.key || "")}" placeholder="AIza..."></label>
    <div class="two"><label class="field"><span>النموذج</span><input name="aim" dir="ltr" value="${esc(ai?.model || "gemini-flash-latest")}"></label>
    <label class="switch"><input type="checkbox" name="aie" ${ai?.enabled !== false ? "checked" : ""}><i></i><span>مفعّل للطلاب</span></label></div>
    <label class="field"><span>مفتاح YouTube Data API <em>(اختياري — لبحث فيديوات الشرح بدقة؛ مفعّل بمشروع Google Cloud ومقيّد على موقع المنصة)</em></span><input name="ytk" dir="ltr" autocomplete="off" value="${esc(ai?.ytKey || "")}" placeholder="AIza..."></label>
    <div class="row-actions"><button class="btn" type="button" id="tai">تجربة المفتاح</button><button class="btn" type="button" id="taiall">🧠 افحص الكل</button></div>
    <div id="aiall" class="ai-all" hidden></div>
    <h3 class="mt">🛟 نموذج ذكاء احتياطي</h3>
    <p class="muted small">يشتغل تلقائياً لما Gemini يخلص حده اليومي أو يكون مضغوط، حتى المساعد ما يوكف. مجاني: سوّي حساب بـ Groq (أسهل وأسرع) أو OpenRouter وانسخ المفتاح والصقه هنا. ما يقرا ملفات PDF أو يبحث بالإنترنت — هذني تبقى على Gemini.</p>
    <div class="two"><label class="field"><span>المزوّد</span><select name="fbp">${Object.entries(FBP).map(([k, v]) => `<option value="${k}" ${(ai?.fbUrl || FBP.groq.url) === v.url ? "selected" : ""}>${v.name}</option>`).join("")}<option value="custom" ${ai?.fbUrl && !Object.values(FBP).some((v) => v.url === ai.fbUrl) ? "selected" : ""}>مخصص</option></select></label>
    <label class="field"><span>النموذج</span><input name="fbm" dir="ltr" value="${esc(ai?.fbModel || FBP.groq.model)}"></label></div>
    <label class="field"><span>مفتاح API <em id="fbsite"></em></span><input name="fbk" dir="ltr" type="password" autocomplete="off" value="${esc(ai?.fbKey || "")}" placeholder="gsk_... / sk-or-..."></label>
    <label class="field" id="fbuw" hidden><span>رابط الـ API <em>(OpenAI-compatible)</em></span><input name="fbu" dir="ltr" value="${esc(ai?.fbUrl || FBP.groq.url)}"></label>
    <div class="row-actions"><button class="btn" type="button" id="tfb">تجربة الاحتياطي</button></div>
    <h3 class="mt">🤖 مزوّدين ذكاء إضافيين</h3>
    <p class="muted small">ضيف أكثر من AI (Groq، OpenRouter، Cerebras، Mistral، ChatGPT، DeepSeek، Claude…). يشتغلون بالترتيب إذا اللي قبلهم خلص حده أو تعطل، وبـ Hx50 الطالب يكدر يختار منهم. فعّل «يقرا صور» بس للنموذج اللي يدعم الصور.</p>
    <p class="muted small warn">⚠️ المفاتيح هنا يوصلها أي طالب مقبول (نفس مفتاح Gemini). استعمل مفاتيح مجانية، وإذا المفتاح مدفوع حط حد صرف (spending limit) بحساب المزوّد.</p>
    <div id="xps"></div>
    <div class="row-actions"><button class="btn" type="button" id="xadd">+ ضيف مزوّد</button></div>
    <h3 class="mt">🩺 مفاتيح Hx50 (منفصلة)</h3>
    <p class="muted small">Hx50 تستهلك AI هواية (المريض الافتراضي، قراءة الخط، التقييم)، فخلّيلها مفاتيح من حساب Google ثاني حتى ما تخلّص حد المساعد الذكي مال المنصة. إذا تركتها فارغة، الـ AI بـ Hx50 يبقى مطفي.</p>
    <label class="field"><span>مفتاح Gemini لـ Hx50 <em>(من aistudio.google.com بحساب ثاني)</em></span><input name="hxk" dir="ltr" type="password" autocomplete="off" value="${esc(ai?.hx?.key || "")}" placeholder="AIza..."></label>
    <div class="two"><label class="field"><span>النموذج</span><input name="hxm" dir="ltr" value="${esc(ai?.hx?.model || "gemini-flash-latest")}"></label>
    <label class="switch"><input type="checkbox" name="hxe" ${ai?.hx?.enabled !== false ? "checked" : ""}><i></i><span>الـ AI مفعّل بـ Hx50</span></label></div>
    <label class="switch"><input type="checkbox" name="hxu" ${ai?.hx?.useMain ? "checked" : ""}><i></i><span>إذا خلصت مفاتيح Hx، استعمل مفاتيح المنصة (مو مستحسن)</span></label>
    <div id="hxps"></div>
    <div class="row-actions"><button class="btn" type="button" id="hxadd">+ ضيف مزوّد لـ Hx</button><button class="btn" type="button" id="thx">تجربة مفتاح Gemini مال Hx</button></div>
    <h3 class="mt">🔔 الإشعارات</h3>
    <p class="muted small">حتى توصل الإشعارات للطلاب حتى والمنصة مسدودة. المفتاح من Firebase ← Project settings ← Cloud Messaging ← Web Push certificates.</p>
    <label class="field"><span>Web Push key (VAPID — المفتاح العام)</span><input name="vap" dir="ltr" autocomplete="off" value="${esc(S.pub.vapidKey || "")}" placeholder="BNx..."></label>
    <label class="field"><span>رمز تشغيل الإرسال الفوري <em>(اختياري — GitHub token)</em></span><input name="ghd" dir="ltr" autocomplete="off" type="password" value="${esc(priv?.ghDispatch || "")}" placeholder="github_pat_..."></label>
    <p class="muted small">بدون الرمز الإشعار يوصل خلال ~5–15 دقيقة. ويا الرمز يوصل خلال دقيقة.</p>
    <h3 class="mt">📤 حساب رفع الملازم (Google Drive)</h3>
    <p class="muted small">الملازم اللي ترفعها من «المحاضرات» تنحفظ بدرايف هذا الحساب. يكدر يكون غير حساب دخولك للمنصة.</p>
    <label class="field"><span>Client ID <em>(من Google Cloud ← Credentials ← Web client)</em></span><input name="dci" dir="ltr" autocomplete="off" value="${esc(priv?.driveClientId || "")}" placeholder="123456-abc.apps.googleusercontent.com"></label>
    <label class="field"><span>إيميل حساب الرفع</span><input name="dem" dir="ltr" type="email" value="${esc(priv?.driveEmail || "")}" placeholder="norvixa.studio0@gmail.com"></label>
    <label class="field"><span>🛰 رابط وسيط الرفع <em>(Apps Script — حتى رافعي الملازم يرفعون على Drive الدفعة بدون ربط)</em></span><input name="upr" dir="ltr" autocomplete="off" value="${esc(pub?.upRelay || "")}" placeholder="https://script.google.com/macros/s/…/exec"></label>
    <h3 class="mt">🔔 تنبيهات الإدارة</h3>
    <p class="muted small">مشاكل المنصة (صحة المنصة) والطلبات الجديدة من الطلاب توصلك <b>إشعار على تلفونك تلقائياً</b> — بس خلي الإشعارات مفعّلة بالمنصة على تلفونك. ما تحتاج تربط أي شي.</p>
    <h3 class="mt">📲 تنبيه الطلبات على واتساب <small class="muted">(اختياري — الإشعار يوصلك أصلاً)</small></h3>
    <p class="muted small">كل طلب جديد من الطلاب توصلك رسالة واتساب بيها نوعه وكروبه وموضوعه (بدون اسم الطالب ونص الطلب). تتأخر لحد 5–15 دقيقة.</p>
    <details class="small"><summary class="muted small">شلون أجيب المفتاح؟</summary><ol class="muted small">
      <li>افتح <a href="https://www.callmebot.com/blog/free-api-whatsapp-messages/" target="_blank" rel="noopener">صفحة CallMeBot</a> واحفظ رقم البوت المكتوب بيها (الرقم يتغير أحياناً).</li>
      <li>دز إله من واتساب رقمك هالرسالة بالضبط: <code dir="ltr">I allow callmebot to send me messages</code></li>
      <li>يرد عليك برسالة بيها <b>APIKEY</b> — حطه هنا ويا رقمك واحفظ، وبعدين «رسالة تجربة».</li></ol></details>
    <div class="two"><label class="field"><span>رقمك (دولي)</span><input name="wap" dir="ltr" inputmode="tel" value="${esc(priv?.waPhone || "")}" placeholder="+9647XXXXXXXXX"></label>
      <label class="field"><span>APIKEY</span><input name="wak" dir="ltr" autocomplete="off" value="${esc(priv?.waKey || "")}" placeholder="123456"></label></div>
    <button class="btn block" type="button" id="watest">📲 رسالة تجربة على واتساب</button>
    <details class="mt"><summary class="muted small">متقدم: Webhook (n8n)</summary>
    <label class="field"><span>رابط Webhook</span><input name="wh" dir="ltr" value="${esc(priv?.webhookUrl || "")}" placeholder="https://your-n8n/webhook/mucom50"></label></details>
    <div class="row-actions"><button class="btn primary" type="submit">حفظ</button></div></form>`;
  const f = $("#sf");
  $("#watest").onclick = () => {
    const wap = f.wap.value.replace(/[\s-]/g, ""), wak = f.wak.value.trim();
    if (!/^\+\d{9,15}$/.test(wap) || !wak) return toast("اكتب رقمك والـ APIKEY أول", "err");
    const u = `https://api.callmebot.com/whatsapp.php?${new URLSearchParams({ phone: wap, apikey: wak, text: "✅ تجربة من منصة MUCOM 50 — تنبيه الطلبات يشتغل" })}`;
    fetch(u, { mode: "no-cors" }).then(() => toast("انرسلت — إذا ما وصلتك خلال دقيقة تأكد من الرقم والمفتاح", "ok")).catch(() => window.open(u, "_blank"));
  };
  const XM = await import("./aiproviders.js");
  const provEditor = (rootSel, addSel, init) => {
    const L = (Array.isArray(init) ? init : []).map((x) => ({ ...x }));
    const draw = () => {
      const root = $(rootSel);
      root.innerHTML = L.length ? L.map((x, i) => { const pr = XM.PRESETS[x.preset] || XM.PRESETS.custom; return `<div class="card-pad xp" data-i="${i}" style="border:1px solid var(--line,#ddd);border-radius:12px;margin:8px 0">
        <div class="two"><label class="field"><span>المزوّد ${i + 1}</span><select data-xf="preset">${Object.entries(XM.PRESETS).map(([k, v]) => `<option value="${k}" ${x.preset === k ? "selected" : ""}>${v.name}${v.free ? " (فيه مجاني)" : ""}</option>`).join("")}</select></label>
        <label class="field"><span>النموذج</span><input data-xf="model" dir="ltr" value="${esc(x.model || pr.model)}"></label></div>
        <label class="field"><span>مفتاح API ${pr.site ? `<em><a href="${pr.site}" target="_blank" rel="noopener">منين أجيبه؟</a></em>` : ""}</span><input data-xf="key" dir="ltr" type="password" autocomplete="off" value="${esc(x.key || "")}"></label>
        ${x.preset === "custom" ? `<label class="field"><span>رابط الـ API <em>(OpenAI-compatible)</em></span><input data-xf="url" dir="ltr" value="${esc(x.url || "")}" placeholder="https://…/v1/chat/completions"></label>` : ""}
        <label class="switch"><input type="checkbox" data-xf="vision" ${x.vision ? "checked" : ""}><i></i><span>يقرا صور (لقراءة خط الإيد)</span></label>
        <label class="switch"><input type="checkbox" data-xf="off" ${x.off ? "checked" : ""}><i></i><span>موقّف مؤقتاً</span></label>
        <div class="row-actions"><button class="btn sm" type="button" data-xt="${i}">تجربة</button><button class="btn sm" type="button" data-xu="${i}" ${i ? "" : "disabled"}>⬆︎ قدّمه</button><button class="btn sm ghost danger-t" type="button" data-xd="${i}">حذف</button></div></div>`; }).join("") : `<p class="muted small">ماكو مزوّدين إضافيين بعد.</p>`;
      $$("[data-xf]", root).forEach((el) => {
        const i = +el.closest(".xp").dataset.i, k = el.dataset.xf;
        el.oninput = el.onchange = () => {
          L[i][k] = el.type === "checkbox" ? el.checked : el.value.trim();
          if (k === "preset") { const p = XM.PRESETS[el.value] || XM.PRESETS.custom; L[i].model = p.model; L[i].url = p.url; draw(); }
        };
      });
      $$("[data-xd]", root).forEach((b) => (b.onclick = () => { L.splice(+b.dataset.xd, 1); draw(); }));
      $$("[data-xu]", root).forEach((b) => (b.onclick = () => { const i = +b.dataset.xu; [L[i - 1], L[i]] = [L[i], L[i - 1]]; draw(); }));
      $$("[data-xt]", root).forEach((b) => (b.onclick = async () => {
        const x = L[+b.dataset.xt], pr = XM.PRESETS[x.preset] || XM.PRESETS.custom;
        if (!x.key) return toast("الصق المفتاح أول", "err");
        b.disabled = true;
        try { await XM.callProvider({ kind: pr.kind, url: x.preset === "custom" ? x.url : pr.url, key: x.key, model: x.model || pr.model }, { text: "قل: يشتغل", max: 30 }); toast(`${pr.name} يشتغل ✓ — اضغط حفظ`); }
        catch (e) { toast(`${pr.name} ما اشتغل: ` + String(e.message || "").slice(0, 90) + (/fetch|network/i.test(e.message || "") ? " (ممكن المزوّد يمنع الاتصال من المتصفح)" : ""), "err"); }
        b.disabled = false;
      }));
    };
    draw();
    $(addSel).onclick = () => { L.push({ preset: "groq", model: XM.PRESETS.groq.model, key: "", vision: false }); draw(); };
    return {
      check: () => L.every((x) => !x.key || x.preset !== "custom" || /^https:\/\/\S+$/.test(x.url || "")),
      out: () => L.filter((x) => x.key).map((x, i) => { const pr = XM.PRESETS[x.preset] || XM.PRESETS.custom; return { id: x.id || "x" + Date.now().toString(36) + i, preset: x.preset, name: pr.name, kind: pr.kind, url: x.preset === "custom" ? x.url : pr.url, model: x.model || pr.model, key: x.key, vision: !!x.vision, off: !!x.off }; })
    };
  };
  const XE = provEditor("#xps", "#xadd", ai?.extra);
  const HE = provEditor("#hxps", "#hxadd", ai?.hx?.extra);
  $("#thx").onclick = async () => {
    const key = f.hxk.value.trim(), model = f.hxm.value.trim() || "gemini-flash-latest";
    if (!key) return toast("الصق المفتاح أول", "err");
    try { await XM.callProvider({ kind: "gemini", key, model }, { text: "قل: يشتغل", max: 30 }); toast("مفتاح Hx يشتغل ✓ — اضغط حفظ"); }
    catch (e) { toast("ما اشتغل: " + String(e.message).slice(0, 90), "err"); }
  };
  f.onsubmit = async (e) => {
    e.preventDefault();
    const wh = f.wh.value.trim();
    if (wh && !/^https:\/\//.test(wh)) return toast("الرابط لازم يبدأ بـ https://", "err");
    try {
      const vap = f.vap.value.trim();
      if (vap && !/^[A-Za-z0-9_-]{60,120}$/.test(vap)) return toast("مفتاح الإشعارات شكله مو صحيح", "err");
      const upr = f.upr.value.trim();
      if (upr && !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(upr)) return toast("رابط الوسيط لازم يكون مثل https://script.google.com/macros/s/…/exec", "err");
      await S.api.set("config/public", { requireApproval: f.req.checked, currentStage: +f.stage.value, vapidKey: vap, upRelay: upr }, true);
      S.pub.upRelay = upr;
      S.pub.vapidKey = vap;
      S.pub.currentStage = +f.stage.value;
      const dci = f.dci.value.trim(), dem = f.dem.value.trim();
      if (dci && !/^[\w-]+\.apps\.googleusercontent\.com$/.test(dci)) return toast("الـ Client ID لازم ينتهي بـ apps.googleusercontent.com", "err");
      const wap = f.wap.value.replace(/[\s-]/g, ""), wak = f.wak.value.trim();
      if (wap && !/^\+\d{9,15}$/.test(wap)) return toast("رقم الواتساب لازم بالصيغة الدولية مثل +9647…", "err");
      if (wak && !/^[\w-]{4,40}$/.test(wak)) return toast("الـ APIKEY شكله مو صحيح", "err");
      await S.api.set("config/private", { waPhone: wap, waKey: wak, webhookUrl: wh, driveClientId: dci, driveEmail: dem, ghDispatch: f.ghd.value.trim() }, true);
      const aik = f.aik.value.trim();
      if (aik && !/^[\w.\-]{30,300}$/.test(aik)) return toast("مفتاح Gemini شكله مو صحيح", "err");
      const ytk = f.ytk.value.trim();
      if (ytk && !/^[\w.\-]{30,300}$/.test(ytk)) return toast("مفتاح YouTube شكله مو صحيح", "err");
      const fbk = f.fbk.value.trim(), fbu = f.fbu.value.trim();
      if (fbu && !/^https:\/\/\S+$/.test(fbu)) return toast("رابط الـ API الاحتياطي لازم يبدأ بـ https://", "err");
      if (!XE.check() || !HE.check()) return toast("رابط المزوّد المخصص لازم يبدأ بـ https://", "err");
      const extra = XE.out();
      const hxk = f.hxk.value.trim();
      if (hxk && !/^[\w.\-]{30,300}$/.test(hxk)) return toast("مفتاح Gemini مال Hx شكله مو صحيح", "err");
      const hx = { key: hxk, model: f.hxm.value.trim() || "gemini-flash-latest", enabled: f.hxe.checked, useMain: f.hxu.checked, extra: HE.out() };
      await S.api.set("config/ai", { key: aik, ytKey: ytk, model: f.aim.value.trim() || "gemini-flash-latest", enabled: f.aie.checked, fbKey: fbk, fbUrl: fbu, fbModel: f.fbm.value.trim(), extra, hx }, true);
      (await import("./ai.js")).resetAI();
      S.pub.requireApproval = f.req.checked; audit("settings", "", `approval=${f.req.checked}`); toast("تم الحفظ");
    } catch { toast("تعذر الحفظ", "err"); }
  };
  $("#tai").onclick = async () => {
    const key = f.aik.value.trim(), model = f.aim.value.trim() || "gemini-flash-latest";
    if (!key) return toast("الصق المفتاح أول", "err");
    const { tryModels } = await import("./ai.js");
    try {
      const used = await tryModels(key, model, [{ role: "user", parts: [{ text: "قل: يشتغل" }] }]);
      if (used.model !== model) f.aim.value = used.model;
      toast(`المفتاح يشتغل ✓ (${used.model}) — اضغط حفظ`);
    } catch (e) { toast("ما اشتغل: " + String(e.message).slice(0, 90), "err"); }
  };
  // 🧠 «افحص الكل» (2026-12-12): كل نموذج ومزوّد بطلب صغير من تلفونك — يشتغل؟ خالص حده (دقيقة/يوم)؟ مفتاح غلط؟ كم ياخذ؟ — ونصيحة للضغط
  $("#taiall").onclick = async () => {
    const b = $("#taiall"), box = $("#aiall"); b.disabled = true; box.hidden = false; box.innerHTML = `<p class="muted small">⏳ دا أفحص كل النماذج والمزوّدين…</p>`;
    try {
      const AP = await import("./aiproviders.js"), AB = await import("./aibrain.js");
      const key = f.aik.value.trim(), model = f.aim.value.trim() || "gemini-flash-latest", J = [];
      if (key) for (const m of [...new Set([model, ...AP.GEM_FALLBACK, ...AB.GEMMA])]) J.push({ n: AB.isGemma(m) ? "Gemma" : "Gemini", m, run: () => AB.gemGen(key, m, { contents: [{ role: "user", parts: [{ text: "Reply with one word: OK" }] }], generationConfig: { maxOutputTokens: 16 } }, { models: [m], ms: 25000, think: AB.isGemma(m) ? null : 0 }) });
      const fbk = f.fbk.value.trim(); if (fbk) J.push({ n: "الاحتياطي", m: f.fbm.value.trim(), run: () => AP.callProvider({ kind: "openai", url: f.fbu.value.trim(), key: fbk, model: f.fbm.value.trim() }, { text: "Reply with one word: OK", max: 16, fast: true }) });
      for (const x of XE.out()) if (!x.off) J.push({ n: x.name, m: x.model, run: () => AP.callProvider(x, { text: "Reply with one word: OK", max: 16, fast: true }) });
      if (!J.length) { box.innerHTML = `<p class="muted small">ماكو ولا مفتاح — الصق مفتاح Gemini أول.</p>`; return; }
      const R = await Promise.all(J.map(async (j) => { const t0 = performance.now(); try { await j.run(); return { ...j, ok: 1, ms: Math.round(performance.now() - t0) }; } catch (e) { return { ...j, ok: 0, e, ms: Math.round(performance.now() - t0) }; } }));
      const why = (e) => e.status === 429 ? (e.q && e.q.day ? "⏳ خلص حده اليومي (يتجدد 11 الصبح ببغداد)" : `⏳ مضغوط هسة${e.q && e.q.sec ? ` (يرجع بعد ${Math.ceil(e.q.sec)} ث)` : ""}`)
        : [400, 401, 403].includes(e.status) ? "❌ المفتاح غلط أو موقوف" : e.status === 404 ? "❌ اسم النموذج غلط" : /timeout/.test(e.message || "") ? "⌛ ما رد بالوقت" : `❌ ${esc(String(e.message || e.status || "").slice(0, 60))}`;
      const ok = R.filter((r) => r.ok), lim = R.filter((r) => !r.ok && r.e.status === 429), bad = R.filter((r) => !r.ok && r.e.status !== 429);
      const tips = [];
      if (!R.some((r) => r.ok && !/^(Gemini|Gemma)$/.test(r.n))) tips.push("💡 كل الحمل على حساب Google واحد. ضيف مفتاح <b>Groq</b> أو <b>Cerebras</b> مجاني (من «🤖 مزوّدين ذكاء إضافيين») — كل مزوّد حصة مستقلة، فالضغط يتوزع وما يوكف المساعد.");
      if (lim.some((r) => r.e.q && r.e.q.day && r.m === model)) tips.push("⏳ النموذج الأساسي خلص حده اليومي — المنصة هسة تشتغل على البدائل لحد 11 الصبح ببغداد.");
      if (bad.length) tips.push("❌ اللي مأشّر غلط: بدّل مفتاحه أو شيله، حتى ما يضيّع وقت الطلاب.");
      tips.push(`⚡ الشرح الجاهز للدفعة (🧒): ${+S.pub.eliv ? "آخر تجهيز " + ago(+S.pub.eliv) : "بعده ما تجهّز (يتولّد كل ليلة 2:17)"}.`);
      box.innerHTML = `<p class="ai-all-sum"><b>${ok.length}</b> يشتغل · <b>${lim.length}</b> مضغوط · <b>${bad.length}</b> عاطل</p>
        <div class="ai-all-l">${R.map((r) => `<div class="${r.ok ? "ok" : r.e.status === 429 ? "lim" : "bad"}"><b>${esc(r.n)}</b><code dir="ltr">${esc(r.m || "")}</code><span>${r.ok ? `✅ يشتغل · ${(r.ms / 1000).toFixed(1)} ث` : why(r.e)}</span></div>`).join("")}</div>
        ${tips.map((t) => `<p class="muted small">${t}</p>`).join("")}`;
    } catch (e) { box.innerHTML = `<p class="muted small">ما كدرت أفحص: ${esc(String(e.message || e).slice(0, 80))}</p>`; }
    finally { b.disabled = false; }
  };
  const fbSync = (reset) => {
    const k = f.fbp.value, p = FBP[k]; $("#fbuw").style.display = k === "custom" ? "" : "none";
    if (p && reset) { f.fbu.value = p.url; f.fbm.value = p.model; }
    $("#fbsite").innerHTML = p ? `(من <a href="${p.site}" target="_blank" rel="noopener">${p.site.replace("https://", "")}</a>)` : "";
  };
  f.fbp.onchange = () => fbSync(true); fbSync(false);
  $("#tfb").onclick = async () => {
    const key = f.fbk.value.trim(); if (!key) return toast("الصق مفتاح الاحتياطي أول", "err");
    const b = $("#tfb"); b.disabled = true;
    try { const t = await (await import("./ai.js")).fbChat({ url: f.fbu.value.trim(), key, model: f.fbm.value.trim() }, [{ role: "user", parts: [{ text: "جاوب بكلمة وحدة بالعربي: يشتغل" }] }], "", { max: 20 }); toast(`الاحتياطي يشتغل ✓ «${t.slice(0, 30)}» — اضغط حفظ`); }
    catch (e) { toast("ما اشتغل: " + String(e.message).slice(0, 90), "err"); } finally { b.disabled = false; }
  };
}
