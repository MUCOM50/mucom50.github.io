// الحالة المشتركة والصلاحيات
import { NOW } from "./data.js";

export const S = {
  api: null, user: null, profile: undefined, pub: {},
  anns: [], live: [], older: [], moreOlder: true, annsLoaded: false,
  reads: new Map(), checked: new Set(), known: null,
  tab: "feed", cat: "all", q: "", adminSec: "match",
  users: null, roster: null, userFilter: "pending", userQ: "",
  unsubs: [], installEvt: null, swReg: null
};

export const role = () => (S.profile ? S.profile.role : "");
// المساعدين صلاحياتهم كاملة مثل الممثل
export const isStaff = () => role() === "admin" || role() === "assistant";
export const isAdmin = isStaff;
export const isOwner = () => !!S.profile && S.profile.role === "admin" && S.profile.code === "V1";
// الليدر: إدارة جزئية — يقبل ويطابق طلاب كروبه فقط، وما ينشر تبليغات
export const isLeader = () => role() === "leader" && !!(S.profile && S.profile.leaderOf) && S.profile.status === "approved";
export const canManage = () => isStaff() || isLeader();
export const canPost = () => isStaff();
export const isExpired = (a) => !!(a.expiresAt && a.expiresAt < Date.now());

// هل الهدف (all / A / A3) يشمل الطالب؟
export const targetsMe = (t, p = S.profile) => !!p && (t === "all" || t === p.mainGroup || t === p.subgroup);
export function visibleAnn(a) {
  if (isStaff()) return true;
  if (isExpired(a)) return false;
  return targetsMe(a.target);
}
export const audienceOf = (target, users) =>
  users.filter((u) => u.status !== "rejected" && (target === "all" || u.mainGroup === target || u.subgroup === target));

// سجل التدقيق — منو سوّى شنو
export async function audit(action, target, detail = "") {
  if (!canManage()) return;
  try { await S.api.add("audit", { actor: S.user.uid, actorName: S.profile.name, action, target: String(target || ""), detail: String(detail).slice(0, 300), at: NOW }); }
  catch (e) { console.warn("audit", e); }
}

// قائمة الحسابات (للكادر) — id الوثيقة = uid
export async function getUsers(force = false) {
  if (!S.users || force) S.users = (await S.api.query("users", isLeader() && !isStaff() ? { where: [["subgroup", "==", S.profile.leaderOf]] } : {})).map((u) => ({ ...u, uid: u.id }));
  return S.users;
}

// المرحلة الحالية للدفعة (من الإعدادات)، وإلا مرحلة الطالب
export const currentStage = () => +(S.pub && S.pub.currentStage) || +(S.profile && S.profile.stage) || 1;
// المواد: مجموعة صغيرة تنحمّل مرة وحدة
export async function getSubjects(force = false) {
  if (!S.subjects || force) S.subjects = (await S.api.query("subjects")).sort((a, b) => a.stage - b.stage || (a.order ?? 99) - (b.order ?? 99) || a.name.localeCompare(b.name));
  return S.subjects;
}
