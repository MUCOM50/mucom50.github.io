// ✍️ «دفتري» المستقل (/write/): المكتبة والكتابة بدون المنصة — ما يحمّل Firebase، ولا يقرا ولا يكتب عليه أي شي.
//    نفس الملفات اللي داخل المنصة (reader.js و inklib.js) ونفس التخزين بالتلفون، فالي تكتبه هنا يطلع هناك والعكس.
import { firebaseConfig } from "./config.js";
import { openLibrary } from "./inklib.js";

const DEMO = new URLSearchParams(location.search).has("demo");
// الـ service worker نفسه مال المنصة (بنفس الرابط بالضبط حتى ما يتبدل): «دفتري» ينفتح بدون نت
async function ensureSW() {
  try {
    if (!("serviceWorker" in navigator) || DEMO) return;
    if (await navigator.serviceWorker.getRegistration("../")) return;
    const q = new URLSearchParams({ apiKey: firebaseConfig.apiKey, projectId: firebaseConfig.projectId, messagingSenderId: firebaseConfig.messagingSenderId || "", appId: firebaseConfig.appId });
    await navigator.serviceWorker.register("../sw.js?" + q.toString(), { scope: "../", updateViaCache: "none" });
  } catch (e) { console.warn("sw", e); }
}
// التثبيت كتطبيق (أندرويد وكروم): زر يطلع بس إذا المتصفح يسمح
let installEvt = null;
function installBtn() {
  const box = document.querySelector(".lib-acts"); if (!box || !installEvt || box.querySelector("[data-install]")) return;
  const b = document.createElement("button"); b.className = "lib-new"; b.dataset.install = "1"; b.innerHTML = "<b>📲</b><span>ثبّته كتطبيق</span>";
  b.onclick = async () => { const e = installEvt; installEvt = null; b.remove(); try { await e.prompt(); } catch {} };
  box.appendChild(b);
}
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e; installBtn(); });
addEventListener("appinstalled", () => { installEvt = null; const b = document.querySelector("[data-install]"); if (b) b.remove(); });

openLibrary({ standalone: true }).then(installBtn).catch((e) => {
  console.error(e);
  document.body.insertAdjacentHTML("beforeend", `<p class="ink-ns">ما كدرت أفتح «دفتري» — حدّث الصفحة.</p>`);
});
ensureSW();
