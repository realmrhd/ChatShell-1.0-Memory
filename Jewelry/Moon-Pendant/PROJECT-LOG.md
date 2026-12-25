# Moon Pendant — Project Memory

آخرین به‌روزرسانی ثبت‌شده: 2026-12-25
نرم‌افزار: Rhino 9 / Python Editor
مسیر محلی پروژه: `F:\Moon-Project`
تصویر مرجع اصلی: `moon2.png`

## 1. هدف و مشخصات طراحی
- آویز گردنبند برگرفته از تصویر ماه؛ شکل کلی دیسک/مدال باشد، نه کره.
- سطح جلویی محدب و پشت تقریباً تخت.
- ضخامت واقعی و لبهٔ مناسب چاپ سه‌بعدی.
- حلقهٔ اتصال زنجیر به‌صورت یکپارچه با بدنه.
- ناحیهٔ سفید: مات و برجسته‌تر.
- ناحیهٔ سیاه: براق/پولیش و پایین‌تر.
- ارتفاع دو ناحیه مستقل و قابل تنظیم در پارامترهای کد.
- حفظ دهانه‌های شاخص و پرتوهای برخوردی؛ جزئیات ریز غیرضروری می‌توانند ادغام شوند.
- قطر شروع کد: 40 mm و قابل تغییر.
- اول ساخت نسخهٔ بزرگ/قابل تنظیم، سپس کوچک‌سازی.

## 2. اصول همکاری و اعتبارسنجی
- همیشه کد کامل ارائه شود، نه patch پراکنده؛ قبل از تحویل، ساختار و تورفتگی یکدست بررسی شود.
- قبل از تغییر فایل مهم، نسخهٔ قبلی/backup حفظ شود.
- بین «ارسال دستور»، «اجرای ChatShell»، «اجرای واقعی Rhino» و «نتیجهٔ تأییدشده» تفاوت گذاشته شود.
- موفقیت اجرای ChatShell یا بازشدن Python Editor به معنی ساخته‌شدن مدل نیست.
- برای تأیید ساخت، خروجی Command History/Python Editor و گزارش JSON بررسی شود.
- Mesh.Valid و Mesh.IsClosed به‌تنهایی چاپ‌پذیری یا نبود self-intersection را ثابت نمی‌کنند.
- از retestهای بی‌دلیل پرهیز شود.

## 3. دارایی‌ها و فایل‌های شناخته‌شده در سیستم محلی
- `moon2.png`: 2307×2307، grayscale 8-bit، 1,078,730 bytes.
- `moon_source_crop.png`: 1447×1447، grayscale 8-bit، 978,197 bytes.
- `moon_height_16bit.png`: 1447×1447، grayscale 16-bit، 2,437,218 bytes.
- `moon_material_mask.png`: 1447×1447، grayscale 8-bit، 101,998 bytes.
- `Moon_Crater_Mesh_V1.3.py`
- `Moon_Relief_V1.2.py`
- `Moon_Mesh_Audit_V1.0.py`
- `moon_stage3_maps.zip`
- `README.txt`
- پوشهٔ `Reports/` با 3 گزارش JSON تحلیل دهانه‌ها و 2 گزارش ممیزی مش.
توجه: این‌ها در سابقهٔ پروژه روی رایانه ثبت شده‌اند؛ حضور/همگام‌سازی همهٔ فایل‌ها در این شاخه باید جداگانه با GitHub تأیید شود.

## 4. تاریخچه نسخه‌ها و نتایج
### V1.2 — Relief
- نام آبجکت گزارش‌شده: `Moon_Relief_V1_2`.
- ممیزی قبلی: PASS؛ 140401 vertices، 280800 edges، 140400 faces، 540 boundary، non-manifold=0، Euler=1.
- این نتیجه مربوط به نسخهٔ قبلی است و نباید به V2.3 نسبت داده شود.

### V1.3 — Crater Mesh
- پیش‌نمایش contour از source/height با ابعاد 1447.
- 23 contour موقت.
- تحلیل Grasshopper: 33138 segments با step=4 و 7 levels؛ پیش‌نمایش در یک مرحله ابتدا خالی بود.
- نتیجهٔ نهایی تولید آویز از این مرحله تأیید نشده است.

### V2.3 — Convex Pendant + Integrated Bail
پارامترهای ثبت‌شده:
- `DIAMETER_MM = 40.0`
- `BODY_THICKNESS_MM = 2.6`
- `DOME_RISE_MM = 1.8`
- `MAP_RELIEF_MM = 1.35`
- `MATTE_HEIGHT_MM = 0.55`
- `POLISHED_HEIGHT_MM = 0.00`
- `MASK_TRANSITION = 0.08`
- `ANGULAR_SEGMENTS = 420`
- `RADIAL_RINGS = 180`
- `BAIL_MAJOR_RADIUS_MM = 2.4`
- `BAIL_TUBE_RADIUS_MM = 0.85`
- `BAIL_CENTER_OUTSET_MM = 0.45`

قابلیت‌های موردنظر کد:
- خواندن PNG خاکستری 8/16-bit.
- ساخت سطح محدب از height map شانزده‌بیتی.
- اعمال ارتفاع مستقل بر اساس material mask.
- ساخت حلقه torus، تبدیل به mesh و Boolean union.
- بررسی معتبر بودن، بسته بودن و تک‌جزئی بودن مش نهایی.
- تولید گزارش JSON.

**وضعیت واقعی V2.3: در انتظار اجرای موفق در Rhino.** هیچ نتیجهٔ موفقی برای Boolean union یا ساخت نهایی ثبت نشده است.

## 5. خطاها و اصلاحات ثبت‌شده
### خطای PNG: `unknown png filter`
- علت محتمل: تفاوت رفتار byte indexing در Python 2.7/IronPython و Python 3.
- اصلاح در فایل GitHub: خواندن filter byte با سازگاری هر دو حالت:
  `filter_type = ord(filter_byte) if not isinstance(filter_byte, int) else filter_byte`
- فایل GitHub پس از اصلاح دوباره fetch شده و وجود خط تأیید شده است.
- مشخص نیست خطای گزارش‌شده از کدام نسخهٔ محلی اجرا شده؛ بنابراین رفع قطعی خطا در Rhino هنوز تأیید نشده است.

### SyntaxError: `'[' was never closed`
- در کد کامل دستی که در گفتگو ارائه شد، خط ساخت Generic List اشتباه تایپی داشت.
- خط درست:
  `union_inputs = System.Collections.Generic.List[Rhino.Geometry.Mesh]()`
- این خطا پیش از اجرای هندسه رخ داده است.

### IndentationError: `unindent does not match any outer indentation level`
- پس از تلاش برای اصلاح خط بالا، Python Editor خط 711 را گزارش کرد.
- علت محتمل: ناسازگاری تورفتگی/Tab و Space در نسخهٔ کپی‌شده.
- پاسخ بعدی: یک نسخهٔ کامل با تورفتگی 4 فاصله‌ای و کد بازنویسی‌شده ارائه شد.
- آن نسخه هنوز در Rhino اجرا و تأیید نشده است.

## 6. فایل کد مرجع
- نسخهٔ کد مرجع GitHub که پیش از ثبت این حافظه fetch شده:
  `Moon-Project/Moon_Pendant_Convex_V2.0.py` در شاخهٔ `chatshell-initial-import`.
- Blob SHA زمان بررسی: `a1507da2b85edff955925c59037822920fec956a`.
- این نسخه در ابتدای فایل خود را V2.3 معرفی می‌کند، با وجود نام فایل V2.0.
- نسخهٔ کامل بازقالب‌بندی‌شده‌ای که در گفتگو برای Rhino Python Editor داده شد، هنوز به‌عنوان نسخهٔ تست‌شده ثبت نمی‌شود.
- نکتهٔ قابل بررسی در نسخهٔ مرجع: نام گزارش JSON در تابع write_report هنوز `Moon_Pendant_V2_2_` است، با اینکه نسخه 2.3 است.

## 7. اقدام بعدی
1. اجرای کامل نسخهٔ یکپارچهٔ V2.3 در Rhino 9 Python Editor.
2. ثبت دقیق خروجی، خطا یا پیام موفقیت.
3. اگر مدل ساخته شد: بررسی شکل ظاهری، اندازه‌ها، اتصال حلقه، مش، لبه‌های naked، اجزای جدا، self-intersection و قابلیت چاپ.
4. ثبت اسکرین‌شات‌های Rhino و گزارش JSON در همین پوشه.
5. اصلاح نسخهٔ کامل کد و افزایش شماره نسخه فقط پس از مشاهدهٔ نتیجهٔ واقعی.
