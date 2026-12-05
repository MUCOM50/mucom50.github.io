# مكتبة androidbrowserhelper تشير لبعض مكوّناتها بالاسم (ComponentName) — لازم أسماؤها تبقى كما هي،
# وإلا التطبيق يطفى أول ما ينفتح (هذا اللي مسكه فحص المحاكي بنسخة 1.0.5)
-keep class com.google.androidbrowserhelper.** { *; }
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
