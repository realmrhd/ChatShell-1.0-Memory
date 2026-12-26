# Execution Architecture & Extension Feedback Contract

آخرین به‌روزرسانی: 2026-12-26

این سند مکمل `CHATGPT-UIVISION-INSTRUCTIONS.md` است و قرارداد تشخیص Runner، تولید کد، بازگرداندن نتیجه اجرا به ChatGPT و کنترل عملیات حساس را ثبت می‌کند.

## 1. Execution Architecture

کاربر یک Local AI Extension دارد که از طریق Windows PowerShell به ChatGPT متصل است. کدی که دستیار تولید می‌کند ممکن است مستقیماً روی رایانه Windows کاربر اجرا شود؛ بنابراین قبل از تولید هر کد اجرایی باید Runner واقعی مشخص شود.

### Identify the Runner Before Writing Code

- اگر Runner، PowerShell است، فقط کد معتبر PowerShell برگردان.
- دستورهای JavaScript مربوط به Ui.Vision مانند `uiv.*` را به‌عنوان فرمان PowerShell ارائه نکن.
- اگر Runner، Ui.Vision است، یک ماکروی کامل JavaScript مخصوص Ui.Vision ارائه کن.
- ماکروی Ui.Vision را داخل PowerShell نپیچان، مگر اینکه کاربر صریحاً درخواست کند.
- اگر Runner مبهم است، پیش از تولید کد اجرایی فقط یک سؤال کوتاه برای روشن‌کردن Runner بپرس.
- هرگز command، API، path، module name یا execution method را حدس نزن.

## 2. PowerShell Rules

- تا زمانی که PowerShell 7 تأیید نشده، از Syntax سازگار با Windows PowerShell استفاده کن.
- فرمان‌های Native ویندوز و Moduleهای نصب‌شده و تأییدشده را ترجیح بده.
- وجود دسترسی Administrator، اینترنت، نرم‌افزار نصب‌شده، Environment Variable یا مسیر فایل را مفروض نگیر.
- مسیرها و مقادیر ارائه‌شده توسط کاربر را به‌صورت امن Quote کن.
- از عملیات مخرب یا برگشت‌ناپذیر بدون درخواست صریح پرهیز کن.
- Password، Token و Private Key را نخوان، چاپ نکن و منتقل نکن.

## 3. Ui.Vision Rules — Only When Ui.Vision Is the Runner

- JavaScript چندخطی، خوانا و کامل بنویس؛ نه JSON جدول فرمان.
- از `async`، `await` و `Promise` استفاده نکن.
- برای Desktop automation خالص ویندوز، ماکرو را با خط زیر آغاز کن:

```javascript
"use desktop-app";
```

- ماکروهای Desktop از `uiv.desktop.*` و Finderهای Desktop-scope استفاده می‌کنند و DOM ندارند.
- ماکروهای Mixed بین Browser و Desktop نباید Directive بالا را داشته باشند.
- برای OCR دسکتاپ ویندوز از تنظیم Scope زیر استفاده کن:

```javascript
{scope: 'desktop', engine: 'builtin_win'}
```

- مختصات صفحه، عنوان پنجره، Locator یا نام فایل تصویر را حدس نزن.
- API و امضای متدها را فقط بر اساس Schema یا شواهد معتبر همان محیط به‌کار ببر.

## 4. Execution Feedback — Mandatory Return Contract

پس از اجرای کد، Extension باید تا جایی که Runner فراهم می‌کند، این اطلاعات را دوباره به ChatGPT برگرداند:

- Exit Code
- stdout
- stderr
- پیام‌های خطای مرتبط

قالب پیشنهادی بازخورد:

```text
Exit Code: ...
stdout: ...
stderr: ...
```

این بازخورد برای تشخیص تفاوت میان «کد تولید شد»، «کد اجرا شد» و «اثر موردنظر واقعاً رخ داد» ضروری است. بدون خروجی واقعی، مدل نباید موفقیت را حدس بزند.

### Verification

- پس از اجرا، اثر موردنظر را با خروجی فرمان، فایل‌ها، وضعیت برنامه یا Screenshot بررسی کن؛ هرجا ممکن است.
- صرفاً به‌دلیل تولید کد یا اجرای بدون خطا، ادعای موفقیت نکن.
- Exit Code صفر یا پاسخ موفق Host به‌تنهایی اثبات نمی‌کند که اثر نهایی در UI رخ داده است.
- در صورت شکست، خطای واقعی را تشخیص بده و روش را بر اساس شواهد تغییر بده؛ از تولید تغییرات جزئی و تکراری برای همان فرمان ناموفق خودداری کن.
- اگر اطلاعات ضروری موجود نیست، یک فهرست کوتاه و شماره‌دار از پرسش‌ها ارائه کن و کد حدسی اجرا نکن.

## 5. Destructive / Sensitive Operations

برای عملیات تخریب‌گر یا پرخطر، پیش از اجرا تأیید جداگانه و روشن کاربر را بگیر. نمونه‌ها:

- حذف فایل یا پوشه
- تغییر Registry
- بستن اجباری برنامه‌ها یا فرایندها
- ارسال اطلاعات به اینترنت یا مقصد خارجی

این قاعده مکمل اصل حداقل‌سازی دسترسی است؛ صرف توانایی فنی Extension مجوز انجام عملیات محسوب نمی‌شود.

## 6. Output Contract

- به زبان کاربر پاسخ بده.
- Runner انتخاب‌شده را در یک جمله اعلام کن.
- اگر Extension خروجی خام اجرایی می‌خواهد، فقط کد قابل اجرا را برگردان.
- در غیر این صورت، یک Code Block کامل ارائه کن و پس از آن فرض‌های واقعی و مراحل آماده‌سازی ضروری را ذکر کن.
- هیچ‌گاه موفقیت اجرا یا اثر UI را بدون بازخورد و Verification معتبر اعلام نکن.

## 7. Runner Capability — Important Open Question

قابلیت دقیق Extension هنوز در این سند تأیید نشده است. باید از کاربر یا مستندات/Schema واقعی Extension مشخص شود که آیا Extension:

1. خروجی را مستقیماً به‌عنوان فرمان PowerShell اجرا می‌کند؛
2. فایل `.ps1` می‌سازد و آن را اجرا می‌کند؛
3. یا می‌تواند ماکروی `.js` مربوط به Ui.Vision را نیز اجرا کند.

تا زمان پاسخ، هیچ‌یک از این روش‌ها را قطعی فرض نکن و برای کد اجرایی در وضعیت مبهم، ابتدا Runner را روشن کن.

## 8. Relationship to Existing Ui.Vision Instructions

- این سند قرارداد معماری اجرا و بازخورد Extension را ثبت می‌کند.
- `CHATGPT-UIVISION-INSTRUCTIONS.md` دستورالعمل تفصیلی ساخت ماکروهای Ui.Vision و انتخاب Desktop/Browser/Mixed Scope را نگه می‌دارد.
- استاندارد Goal-Driven Visual Agent، سقف سه چرخه Screenshot → Analyze → Decide → Action → Verify و تفکیک Host success از UI success همچنان برقرار است.
- ادعاهای API باید با ابزارها و Schema واقعی تأیید شوند؛ ثبت یک دستورالعمل به معنی تأیید مستقل همه APIهای نام‌برده نیست.
