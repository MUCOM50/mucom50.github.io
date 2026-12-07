// 🪟 الطبقات فوق الصفحة وزر الرجوع — مشتركة بين «دفتري» ومعرض الصور.
//   كل طبقة إلها خطوة بسجل المتصفح: زر الرجوع يسد اللي فوق بس. الاستبدال (ملف بمكان ملف) بدون خطوة جديدة.
//   window.__rdOpen = اكو طبقة فوق: الورقة والمحاضرات والزون ما يتحركون ويا زر الرجوع.
const STACK = [];
const setOpen = () => { window.__rdOpen = STACK.length > 0; };
addEventListener("popstate", () => {
  if (!STACK.length) return;
  window.__navHandled = true; // المحاضرات والورقة والدراسة ما يتحركون
  const top = STACK.pop();
  try { top(true); } catch (e) { console.error(e); }
  setTimeout(setOpen, 0); // ui.js يشيك __rdOpen بنفس الحدث — يبقى true لحد ما يخلص
}, true);
export function overlay(fn) { STACK.push(fn); window.__rdOpen = true; try { history.pushState({ rd: STACK.length }, ""); } catch {} }
export function swap(oldFn, fn) { const i = STACK.lastIndexOf(oldFn); if (i < 0) return overlay(fn); STACK[i] = fn; }
export function back(fn) {
  if (STACK[STACK.length - 1] === fn && history.state && history.state.rd) { try { history.back(); return; } catch {} }
  const i = STACK.lastIndexOf(fn); if (i >= 0) STACK.splice(i, 1); fn(true); setOpen();
}
export function dropOverlay(fn) { const i = STACK.lastIndexOf(fn); if (i >= 0) STACK.splice(i, 1); setOpen(); }
export const overlays = () => STACK.length;
