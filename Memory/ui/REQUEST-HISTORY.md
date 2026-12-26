# Ui / Ui.Vision — Request, Error & Test History

آخرین به‌روزرسانی: 2026-12-26

این سند فقط یافته‌هایی را ثبت می‌کند که در گفتگو یا خروجی ابزارها شواهد مشخص داشته‌اند. «پاسخ موفق Host» با «موفقیت قابل مشاهده در UI» یکی نیست.

## 2026-12-11 — Windows UI Automation قدیمی

### تغییر برنامه پیش‌فرض MP3
- پنجره Settings با Process برابر `ApplicationFrameHost` شناسایی شد.
- صفحه Choose default apps by file type از طریق UI باز شد.
- AutomationId ردیف MP3:
  `SystemSettings_DefaultApps_FileExtensionList_.mp3_Button`
- ردیف MP3 گاهی Offscreen بود؛ `ScrollItemPattern.ScrollIntoView` آن را قابل دسترسی کرد.
- روش عملیاتی موفق: Find → Focus → Enter → Find Target → Focus → Enter → Verify.
- انتخاب Windows Media Player و تغییر MP3 بین Windows Media Player و KMPlayer در آزمایش‌های ثبت‌شده تأیید شد.
- در آزمایش قدیمی، پسوند `.3gp` اشتباهاً به KMPlayer متصل شد؛ بدون درخواست کاربر تغییرش نده.
- `UserChoice` و Hash ویندوز را دستکاری نکن.
- تابع `Set-CSDefaultApp` فقط برای MP3 طراحی/آزمایش شده؛ موفقیت مسیر دستی UI را نباید به تمام مسیرهای تابع تعمیم داد.

## 2026-12-26 — Ui.Vision Desktop و ChatShell Host

### معماری و وضعیت رابط
- پروژه فعال: `C:\Users\SM\Desktop\ChatShell_Updated`.
- کاربر خواست دکمه‌های شیشه‌ای قبلی ChatShell با یک دکمه ساده با عنوان «Ui.Vision» جایگزین شوند.
- پیش از تغییر UI بک‌آپ تهیه شده بود.
- Host اختصاصی در `127.0.0.1:8766` قرار دارد و از مسیر محلی توکن می‌خواند.
- اجرای Desktop از طریق Ui.Vision توانست Rhino 9 را باز کند؛ کاربر بازشدن Rhino را تأیید کرد و سپس آن را Minimize کرد.

### Request 0180 — بررسی uiv.files

**DONE / VERIFIED**
- `uiv.files` یک object واقعی است.
- متدهای own آن دقیقاً:
  - `list`
  - `exists`
  - `remove`
  - `exportToDownloads`

**محدودیت ایمنی**
- وجود متدهای `remove` و `exportToDownloads` صرفاً شناسایی شده است؛ این دو متد بدون نیاز مشخص و مجوز کاربر اجرا نشوند.

### Request 0185 — اجرای run_macro

**FAILED**
- فراخوانی `run_macro` بدون تعیین ماکرو یا اسکریپت خطا برگرداند.
- Host فایل `Files_API_Inspector.js` را به‌عنوان Browser macro تفسیر کرد.
- Ui.Vision browser side panel در آن لحظه متصل نبود.

**نتیجه**
- اجرای Browser macro بدون اتصال Side Panel را مفروض نگیر.
- خطا را به معنی خرابی کامل Host یا همه ابزارهای Desktop تعمیم نده.

### Request 0193 — انتخاب ماکرو با get_macro

**FAILED / API ASSUMPTION REJECTED**
- آرگومان `macro` به‌تنهایی ارسال شد؛ پاسخ محتوای `Prepared_Files_Reader.d.js` بود.
- آرگومان `name` به‌تنهایی نیز ارسال شد؛ همان محتوای `Prepared_Files_Reader.d.js` برگشت.
- بنابراین این دو نام آرگومان در آن فراخوانی ماکروی هدف را انتخاب نکردند.

**قانون ادامه**
- این فرض را تکرار نکن.
- پیش از استفاده مجدد، schema یا امضای واقعی ابزار `get_macro` را کشف و با خروجی ابزار تأیید کن.

### Request 0196 — مأموریت Desktop و پخش موسیقی

**HOST-LEVEL RESULT — VERIFIED**
- وضعیت گزارش‌شده: `STATE: COMPLETED`
- Exit code: `0`
- Duration: `17.58 seconds`
- پاسخ Host: `isError=False`

**هدف مأموریت**
- Minimize کردن Chrome.
- بازکردن پوشه Music روی Desktop.
- دوبارکلیک روی فایل موسیقی.

**END-TO-END UI / AUDIO — UNVERIFIED**
- خروجی بالا فقط پایان درخواست بدون خطای سطح Host را ثابت می‌کند.
- به‌تنهایی ثابت نمی‌کند همه کلیک‌ها انجام شده‌اند یا صدای موسیقی واقعاً پخش شده است.
- تا مشاهده یا تأیید مستقل، نتیجه پخش باید UNVERIFIED بماند.

## Ui.Vision MCP Host — قرارداد و کد

منبع اصلی: `tools/UiVisionMcpHost.js`
نسخه پشتیبان همین پوشه: `Memory/ui/UiVisionMcpHost.js`

مشخصات مشاهده‌شده در سورس:
- Node.js با `child_process.spawn`، `http`، `fs` و `path`.
- اجرای `npx.cmd -y uivision-mcp-bridge`.
- متغیر محیطی `UIVISION_MCP_PORT=50888`.
- RPC با پروتکل JSON-RPC `2025-03-26`.
- timeout هر RPC برابر 60,000 ms.
- لاگ محلی در پوشه `%LOCALAPPDATA%\ChatShell\UiVisionMcp`.
- احراز هویت Header: `X-UiVision-Token`.
- Endpointها: `GET /health`، `GET /tools`، `POST /call`.
- Host روی `127.0.0.1:8766` گوش می‌دهد.

## مواردی که هنوز نباید موفق فرض شوند

- اتصال دائمی و بدون وقفه Browser side panel.
- اجرای موفق Browser macro در حالت Side Panel قطع.
- انتخاب ماکروی موردنظر با آرگومان‌های `macro` یا `name` برای `get_macro`.
- پخش شنیدنی موسیقی در Request 0196.
- موفقیت هر مأموریت UI صرفاً بر اساس Exit code یا `isError=False`.
- امضای متدها/ابزارهایی که هنوز با schema یا آزمایش مشخص تأیید نشده‌اند.

## مسیر ادامه

1. قبل از فراخوانی هر ابزار، فهرست ابزارها و schema واقعی آن را از Host/MCP بخوان.
2. نوع اجرا را روشن کن: Desktop macro یا Browser macro؛ برای Browser macro اتصال Side Panel را بررسی کن.
3. مأموریت را به هدف‌های قابل مشاهده تقسیم کن و برای هر مرحله Screenshot/Verify داشته باش.
4. پس از حداکثر سه چرخه ناموفق، روش جایگزین انتخاب کن.
5. نتیجه Host، نتیجه UI و نتیجه نهایی موردنظر کاربر را جدا ثبت کن.
6. پس از هر Request جدید، شماره، ورودی مؤثر، خروجی واقعی، خطا، نتیجه تأیید و وضعیت نهایی را به همین سند اضافه کن.
