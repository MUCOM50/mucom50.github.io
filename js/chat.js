// الدردشة العامة للدفعة: رسائل قصيرة، رسالة كل 15 ثانية، والكادر يحذف ويكتم
import { NOW, ROLES } from "./data.js";
import { S, isStaff, audit } from "./state.js";
import { $, $$, esc, toast, confirmClick, linkify, ago } from "./ui.js";

const LIMIT = 60, GAP = 15; // آخر 60 رسالة، وفاصل 15 ثانية بين رسائل نفس الشخص
let unsub = null, msgs = [], lastSent = 0, replyTo = null, atBottom = true, editing = null;
const EDIT_MIN = 15; // دقائق يكدر بيها يعدّل رسالته

export function stopChat() { if (unsub) { unsub(); unsub = null; } }

export function renderChat(v) {
  stopChat();
  const p = S.profile || {};
  const open = S.pub.chatOpen !== false, muted = !!p.chatMuted;
  v.innerHTML = `<section class="chat">
    <div class="chat-rules">💬 دردشة الدفعة العامة · كل الرسائل تطلع باسمك وكودك · احترموا بعض، والكادر يحذف أي رسالة مسيئة${isStaff() ? ` · <button class="lnk" id="ch-toggle">${open ? "سد الدردشة" : "افتح الدردشة"}</button>` : ""}</div>
    <div id="ch-log" class="ch-log"><div class="skel"></div></div>
    <div id="ch-reply"></div>
    ${!open && !isStaff() ? `<div class="attn-ok">الدردشة مسدودة حالياً من الكادر.</div>` : muted ? `<div class="attn-ok">انكتمت من الدردشة من قبل الكادر. إذا تعتقد هذا خطأ راسل الممثلية من «الطلبات».</div>` : `
    <form id="ch-f" class="ai-f"><textarea name="t" rows="1" maxlength="500" placeholder="اكتب رسالة…" dir="auto"></textarea><button class="btn primary" type="submit">إرسال</button></form>`}
  </section>`;
  const tg = $("#ch-toggle", v); if (tg) tg.onclick = async () => {
    try { await S.api.set("config/public", { chatOpen: !open }, true); S.pub.chatOpen = !open; audit("chat_toggle", "", String(!open)); renderChat(v); } catch { toast("تعذر", "err"); }
  };
  const log = $("#ch-log", v);
  log.onscroll = () => { atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 60; };
  unsub = S.api.watch("chat", { orderBy: [["createdAt", "desc"]], limit: LIMIT }, (list) => {
    msgs = list.slice().reverse(); draw(log);
  });
  const f = $("#ch-f", v); if (!f) return;
  f.t.oninput = () => { f.t.style.height = "auto"; f.t.style.height = Math.min(120, f.t.scrollHeight) + "px"; };
  f.t.onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey && matchMedia("(hover:hover)").matches) { e.preventDefault(); f.requestSubmit(); } };
  f.onsubmit = async (e) => {
    e.preventDefault();
    const text = f.t.value.trim(); if (!text) return;
    if (editing) {
      const id = editing.id;
      if (text === editing.text) { cancelEdit(f); return; }
      try { await S.api.update(`chat/${id}`, { text, editedAt: NOW }); cancelEdit(f); toast("انعدلت ✓"); }
      catch (err) { console.error(err); toast("ما تكدر تعدّل بعد 15 دقيقة من الإرسال", "err"); }
      return;
    }
    const wait = Math.ceil(GAP - (Date.now() - lastSent) / 1000);
    if (wait > 0) return toast(`انتظر ${wait} ثانية قبل الرسالة الجاية`);
    const btn = f.querySelector("button"); btn.disabled = true;
    const id = S.api.newId("chat");
    const data = { uid: S.user.uid, name: p.officialName || p.name, code: p.code || "", subgroup: p.subgroup, role: p.role, text, createdAt: NOW };
    if (replyTo) data.replyTo = { id: replyTo.id, name: replyTo.name, text: String(replyTo.text).slice(0, 80) };
    try {
      await S.api.batch([{ op: "set", path: `chat/${id}`, data }, { op: "set", path: `users/${S.user.uid}/meta/chat`, data: { lastAt: NOW } }]);
      lastSent = Date.now(); f.t.value = ""; f.t.style.height = "auto"; replyTo = null; $("#ch-reply", v).innerHTML = ""; atBottom = true;
    } catch (err) { console.error(err); toast(/permission/i.test(err.message) ? "ما تكدر ترسل هسه — انتظر شوية وجرّب" : "تعذر الإرسال", "err"); }
    finally { btn.disabled = false; }
  };
}

function cancelEdit(f) {
  editing = null; if (f) { f.t.value = ""; f.t.style.height = "auto"; f.querySelector("button").textContent = "إرسال"; }
  const box = $("#ch-reply"); if (box) box.innerHTML = "";
}
function draw(log) {
  if (!log || !document.body.contains(log)) return stopChat();
  const me = S.user.uid;
  if (!msgs.length) { log.innerHTML = `<div class="empty"><p>ماكو رسائل بعد — كون أول واحد يسلّم 👋</p></div>`; return; }
  let lastDay = "";
  log.innerHTML = msgs.map((m) => {
    const d = m.createdAt ? new Date(m.createdAt) : new Date(), day = d.toDateString();
    const sep = day !== lastDay ? `<div class="ch-day">${d.toLocaleDateString("ar-IQ", { weekday: "long", day: "numeric", month: "long" })}</div>` : "";
    lastDay = day;
    const mine = m.uid === me, staff = m.role && m.role !== "student";
    return `${sep}<div class="cm ${mine ? "me" : ""}" data-m="${esc(m.id)}">
      ${mine ? "" : `<div class="cm-who"><b>${esc(m.name || "")}</b>${staff ? `<i class="role ${m.role}">${ROLES[m.role] || ""}</i>` : ""}<small dir="ltr">${esc(m.code || m.subgroup || "")}</small></div>`}
      ${m.replyTo ? `<div class="cm-rep">↩︎ ${esc(m.replyTo.name)}: ${esc(m.replyTo.text)}</div>` : ""}
      <div class="cm-t" dir="auto">${linkify(m.text || "")}</div>
      <div class="cm-f"><time>${d.toLocaleTimeString("ar-IQ", { hour: "numeric", minute: "2-digit" })}${m.editedAt ? " · معدّلة" : ""}</time>
        ${mine && Date.now() - d.getTime() < EDIT_MIN * 6e4 ? `<button class="lnk" data-edit="${esc(m.id)}">تعديل</button>` : ""}
        <button class="lnk" data-rep="${esc(m.id)}">رد</button>
        ${mine || isStaff() ? `<button class="lnk danger-t" data-del="${esc(m.id)}">حذف</button>` : ""}
        ${isStaff() && !mine ? `<button class="lnk" data-mute="${esc(m.uid)}">كتم</button>` : ""}</div></div>`;
  }).join("");
  if (atBottom) log.scrollTop = log.scrollHeight;
  $$("[data-rep]", log).forEach((b) => (b.onclick = () => {
    replyTo = msgs.find((x) => x.id === b.dataset.rep);
    const box = $("#ch-reply"); if (!box || !replyTo) return;
    box.innerHTML = `<div class="ch-replying">↩︎ رد على ${esc(replyTo.name)}: ${esc(String(replyTo.text).slice(0, 60))}<button class="lnk" id="ch-x">إلغاء</button></div>`;
    $("#ch-x").onclick = () => { replyTo = null; box.innerHTML = ""; };
    const t = document.querySelector("#ch-f textarea"); if (t) t.focus();
  }));
  $$("[data-edit]", log).forEach((b) => (b.onclick = () => {
    const m = msgs.find((x) => x.id === b.dataset.edit), f = $("#ch-f"); if (!m || !f) return;
    editing = m; replyTo = null; f.t.value = m.text; f.t.dispatchEvent(new Event("input")); f.t.focus();
    f.querySelector("button").textContent = "حفظ";
    const box = $("#ch-reply"); if (box) { box.innerHTML = `<div class="ch-replying">✏️ تعديل رسالتك<button class="lnk" id="ch-x">إلغاء</button></div>`; $("#ch-x").onclick = () => cancelEdit(f); }
  }));
  $$("[data-del]", log).forEach((b) => confirmClick(b, async () => {
    const m = msgs.find((x) => x.id === b.dataset.del);
    try { await S.api.del(`chat/${b.dataset.del}`); if (m && m.uid !== S.user.uid) audit("chat_delete", m.uid, `${m.name}: ${String(m.text).slice(0, 120)}`); }
    catch { toast("تعذر الحذف", "err"); }
  }, "متأكد؟"));
  $$("[data-mute]", log).forEach((b) => confirmClick(b, async () => {
    const m = msgs.find((x) => x.uid === b.dataset.mute);
    try { await S.api.update(`users/${b.dataset.mute}`, { chatMuted: true }); audit("chat_mute", b.dataset.mute, m ? m.name : ""); toast("انكتم — تكدر ترجعه من «كل الحسابات»"); }
    catch { toast("تعذر", "err"); }
  }, "كتم هالشخص؟"));
}
