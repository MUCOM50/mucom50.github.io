// 🚚 صفحة النقل (/move/) — الشرح بـ js/move.js
import { answer, onOld, onNew, makeFile, saveFile, loadFile, said, fmt, NEW } from "../js/move.js";
const $ = (id) => document.getElementById(id), st = $("st");
const show = (cls, t) => { st.className = cls || ""; st.textContent = t; };
$("dom").textContent = (onNew() ? location.host : NEW.replace(/^https:\/\//, ""));
const ui = (k, x) => {
  if (k === "wait") return show("", x);
  if (k === "err") { show("err", "ما زبط: " + x); if (onNew()) $("load").hidden = false; else $("file").hidden = false; return; }
  show("ok", (k === "in" ? "✓ وصلت بياناتك: " : "✓ انتقلت للعنوان الجديد: ") + said(x));
  if (k === "in") { $("go").hidden = false; setTimeout(() => location.replace("../"), 2500); }
  else $("lead").textContent = "تگدر تسد هالصفحة — كمّل بالعنوان الجديد.";
};
if (!answer(ui)) {
  if (onNew()) {   // بلا رمز: رجّع من ملف
    $("load").hidden = false; $("go").hidden = false;
    const inp = Object.assign(document.createElement("input"), { type: "file", accept: ".wcc,application/octet-stream", hidden: true });
    document.body.appendChild(inp);
    $("load").onclick = () => inp.click();
    inp.onchange = async () => {
      const f = inp.files && inp.files[0]; if (!f) return;
      show("", "⏳ دا نرجّع النسخة…");
      try { show("ok", "✓ رجعت: " + said(await loadFile(f))); } catch (e) { show("err", e.message || String(e)); }
      inp.value = "";
    };
  } else if (onOld()) {   // بلا رمز: جهّز ملف نسخة
    const b = $("file"); b.hidden = false;
    b.onclick = async () => {
      b.disabled = true; show("", "⏳ دا نجهّز الملف…");
      try {
        const { file, st: s } = await makeFile();
        show("ok", `✓ جاهز (${fmt(s.size)}) — دوس «احفظ الملف»`);
        b.disabled = false; b.textContent = "💾 احفظ الملف";
        b.onclick = () => saveFile(file).then((how) => { if (how !== "cancel") show("ok", "✓ انحفظ — افتح المنصة الجديدة ← «رجّع بياناتي» ← «من ملف نسخة»"); });
      } catch (e) { b.disabled = false; show("err", e.message || String(e)); }
    };
  }
}
