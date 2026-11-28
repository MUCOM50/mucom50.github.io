// =====================================================================
//  إعدادات Firebase
//  على Firebase Hosting: اتركها فارغة — التطبيق ياخذ الإعدادات تلقائياً.
//  على استضافة ثانية: انسخ القيم من Firebase Console → ⚙ Project settings → Your apps
//  فارغة ومو على Firebase Hosting = وضع تجريبي ببيانات وهمية.
// =====================================================================
export const firebaseConfig = {
  apiKey: "AIzaSyATyfYp0bm_N6vk9ABLNijUCqkQkFluUfw",
  authDomain: "mucom50.firebaseapp.com",
  projectId: "mucom50",
  storageBucket: "mucom50.firebasestorage.app",
  messagingSenderId: "938382863552",
  appId: "1:938382863552:web:74023b94e5d5711eb75125"
};

// (اختياري — المرحلة المتقدمة) مفتاح الإشعارات الكاملة
// Firebase Console → Project settings → Cloud Messaging → Web Push certificates → Generate key pair
export const vapidKey = "";

export const APP = {
  name: "MUCOM 50",
  subtitle: "المنصة الرسمية للدفعة",
  college: "كلية الطب — الجامعة المستنصرية"
};

// تقسيم المجاميع: كل مجموعة وعدد مجاميعها الفرعية. لو تغيّر التقسيم بمرحلة جاية عدّله هنا
// (حد أقصى 4 مجاميع رئيسية × 9 فرعية). الترتيب يحدد حرف السلسلة بالأكواد: A1=A … B6=L
export const GROUP_LAYOUT = { A: 6, B: 6 };

// المراحل الدراسية
export const STAGES = [1, 2, 3, 4, 5, 6];

// المواد الافتراضية (تنضاف بضغطة من الإدارة ← المواد). بعدها كل التعديل من التطبيق
export const DEFAULT_SUBJECTS = {
  3: ["Pathology", "Pharmacology", "Microbiology", "Parasitology", "Community Medicine", "Internal Medicine", "Clinical Skills", "اللغة العربية"]
};
