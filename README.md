<div dir="rtl" lang="ar">

# بلجن فيجما العربي — Roeia Figma Arabic

بلجن Figma مجاني ومفتوح المصدر من **شركة رؤية** يساعد المصممين العرب على بناء واجهات عربية صحيحة من أول لحظة: يعبّي التصميم بمحتوى عربي واقعي، يعكس الإطارات من LTR إلى RTL، ينبّه على النصوص المعرّضة للفيض، ويطبّق مقاسات خط عربية موصى بها.

**جرّب المحاكاة التفاعلية قبل التثبيت:** [صفحة التجربة](https://roieaapps-collab.github.io/roeia-figma-arabic/demo/) — إطار متجر تجريبي تقدر تعبّيه وتعكسه وتفحصه بنفسك.

## ماذا يفعل؟

### ١) تعبئة محتوى عربي
يملأ طبقات النص المحددة بمحتوى عربي واقعي حسب الفئة: أسماء أشخاص (سعودية/مصرية)، أسماء منتجات وأسعار (ر.س/ج.م)، عناوين مدن وأحياء، نصوص واجهة (أزرار وعناوين وأوصاف)، أرقام هواتف وأرقام طلبات. يتعرف على فئة كل طبقة من اسمها تلقائيًا، ويستخدم بذرة عشوائية بترتيب متجدد فلا تتكرر النتائج حتى تنفد البيانات.

### ٢) انعكاس RTL
يعكس إطارًا مصممًا من الشمال لليمين إلى اليمين للشمال: يعكس ترتيب عناصر Auto Layout الأفقية والمسافات الجانبية، يبدّل زوايا الانحناء يمينًا ويسارًا، يضبط محاذاة النصوص لليمين، ويقلب الأيقونات الاتجاهية (التي يدل اسمها على اتجاه مثل arrow / chevron / back / next) مع استثناء الأيقونات التي لا تُعكس أبدًا (تشغيل، ساعة، شعار…).

### ٣) فحص فيض النصوص
بعد التعبئة أو الانعكاس، يقدّر عرض كل نص مقابل عرض طبقته بنموذج متوسط عرض الحرف لكل خط وحجم، ويعرض قائمة بالطبقات المعرّضة للفيض أو القريبة من الحد — تنبيه مبكر قبل التسليم.

### ٤) مقاسات خط عربية
إعدادات جاهزة لمقياس خط عربي مريح: عرض 32، عناوين 24، عناوين فرعية 18، نص أساسي 16، واجهة 13، تعليقات 12 — بارتفاعات سطر مناسبة للعربية (1.7 افتراضيًا)، واقتراح خطوط عربية: IBM Plex Sans Arabic وCairo وTajawal وغيرها.

## التثبيت

### الاستيراد اليدوي (المتاح الآن)
1. نزّل المشروع من [GitHub](https://github.com/roieaapps-collab/roeia-figma-arabic) وفك ضغطه.
2. افتح Figma واذهب إلى **Plugins → Development → Import plugin from manifest…**
3. اختر ملف `manifest.json` من مجلد المشروع.
4. شغّل البلجن من **Plugins → Development → Roeia Figma Arabic**.

### Figma Community
نسخة مجتمع فيجما قيد الإعداد؛ إلى أن تُنشر يعطيك الاستيراد اليدوي نفس البلجن كاملًا.

## الاستخدام

1. حدّد إطارًا أو طبقات نص في تصميمك.
2. شغّل البلجن واختر الأداة:
   - **تعبئة:** اختر اللهجة (سعودي/مصري) واضغط «املأ» — كل طبقة تأخذ محتوى يناسب اسمها.
   - **انعكاس RTL:** حدّد الإطار واضغط «اعكس» ليتحول إلى RTL كامل.
   - **فحص الفيض:** يعرض قائمة بالطبقات المعرّضة للفيض لتعدّلها.
   - **الخطوط:** طبّق مقاسًا عربيًا موصى به على النصوص المحددة.
3. راجع النتيجة وعدّل ما يلزم — البلجن يعمل بالكامل داخل فيجما دون أي اتصال بشبكة.

## للمطورين

```bash
node --test
```

يشغّل اختبارات الوحدة (انعكاس، تعبئة، فيض، مقاسات) على منطق نقي في `src/` قابل للاختبار خارج فيجما. بنية المشروع:

| الملف | الوصف |
|---|---|
| `manifest.json` | بيان البلجن لفيجما |
| `code.js` | نقطة دخول بيئة البلجن |
| `ui.html` | واجهة البلجن |
| `src/data.js` | مجموعات البيانات العربية |
| `src/fill.js` | منطق التعبئة (بذرة وترتيب متجدد) |
| `src/mirror.js` | منطق الانعكاس على نموذج شجرة عقد |
| `src/overflow.js` | تقدير فيض النصوص |
| `src/presets.js` | مقاسات الخط العربية |
| `demo/` | محاكاة ويب تفاعلية للبلجن |

## لقطات

- [المحاكاة التفاعلية على الويب](https://roieaapps-collab.github.io/roeia-figma-arabic/demo/) — جرّب التعبئة والانعكاس وفحص الفيض على إطار متجر تجريبي.

## الرخصة

MIT © 2026 شركة رؤية (Roeia) — انظر [LICENSE](LICENSE).

</div>

---

## English summary

**Roeia Figma Arabic** is a free, open-source Figma plugin by Roeia that helps Arabic designers build correct RTL interfaces from the start:

- **Arabic content fill** — fills text layers with realistic Saudi/Egyptian names, products, prices (SAR/EGP), city addresses, UI texts, phone and order numbers, with seeded no-repeat rotation and category inference from layer names.
- **RTL mirroring** — mirrors an LTR frame to RTL: reverses horizontal Auto Layout order and padding, swaps corner radii, right-aligns text, and flips directional icons (arrow/chevron/back/next…) while never flipping play/clock/logo icons.
- **Overflow check** — estimates text width per font/size against layer width and lists layers at risk of overflow.
- **Arabic type presets** — a recommended Arabic type scale (display 32 → caption 12) with Arabic-friendly line heights and font suggestions (IBM Plex Sans Arabic, Cairo, Tajawal…).

Install manually via **Plugins → Development → Import plugin from manifest…** and select `manifest.json`. Try the interactive web simulation in [`demo/`](demo/). Run tests with `node --test`. MIT © 2026 Roeia.
