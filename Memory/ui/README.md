# Ui / Ui.Vision Memory

آخرین به‌روزرسانی: 2026-12-26

این پوشه حافظه اختصاصی تمام کارهای ثبت‌شده مرتبط با Windows UI Automation، Ui.Vision Desktop و اتصال آن به ChatShell است. سوابق قبلی در اسناد عمومی پروژه حذف نشده‌اند؛ این پوشه آن‌ها را یک‌جا و با ارجاع به کدهای واقعی متمرکز می‌کند.

## اسناد این پوشه

- `REQUEST-HISTORY.md` — خطاها، درخواست‌ها، یافته‌های API، وضعیت‌های تأییدشده و موارد نامشخص.\n- `CHATGPT-UIVISION-INSTRUCTIONS.md` — دستورالعمل آماده برای ساخت ماکروهای JavaScript کامل Ui.Vision، انتخاب Scope، OCR و Verification.\n- `EXECUTION-ARCHITECTURE-AND-EXTENSION-FEEDBACK.md` — قرارداد تشخیص Runner، قواعد PowerShell/Ui.Vision، بازگرداندن Exit Code/stdout/stderr، Verification و تأیید عملیات تخریب‌گر.
- `LESSONS-LEARNED.md` — درس‌های پایدار، قواعد تشخیص خطا و استانداردهای جلوگیری از تکرار.
- `UiVisionMcpHost.js` — نسخه پشتیبان متنی از Host که در `tools/UiVisionMcpHost.js` قرار دارد.
- کد اصلی و مرجع اجرا همچنان `tools/UiVisionMcpHost.js` است؛ این کپی برای نگهداری تاریخچه و بازیابی است.

## پروژه و مسیرها

- پروژه فعال ویندوز: `C:\Users\SM\Desktop\ChatShell_Updated`
- Host اختصاصی Ui.Vision: `127.0.0.1:8766`
- پورت MCP داخلی: `50888`
- فایل Host: `tools/UiVisionMcpHost.js`
- فایل توکن محلی: `$env:LOCALAPPDATA\ChatShell\UiVisionMcp\host-token.txt`
- فایل log محلی Host: `$env:LOCALAPPDATA\ChatShell\UiVisionMcp\host.log`

**امنیت:** مقدار توکن محرمانه است. آن را در حافظه، GitHub، خروجی PowerShell، گزارش‌ها یا پیام‌ها چاپ/ذخیره نکن. فقط مسیر فایل توکن ثبت شده است.

## معماری Host

Host یک HTTP adapter محلی Node.js است:
- HTTP فقط روی loopback یعنی `127.0.0.1` گوش می‌دهد.
- پورت HTTP برابر 8766 و پورت MCP برابر 50888 است.
- با `npx.cmd -y uivision-mcp-bridge` فرایند MCP را اجرا می‌کند.
- پیام‌های JSON-RPC را از stdin/stdout فرایند فرزند عبور می‌دهد.
- timeout فراخوانی RPC برابر 60 ثانیه است.
- `GET /health` وضعیت آماده‌بودن و ابزارهای شناسایی‌شده را می‌دهد.
- مسیرهای محافظت‌شده با Header به نام `X-UiVision-Token` احراز هویت می‌شوند.
- `GET /tools` فهرست ابزارها را می‌خواند.
- `POST /call` ابزار MCP مشخص‌شده را اجرا می‌کند.
- سقف بدنه درخواست POST برابر 1,000,000 بایت است.
- Host نتیجه `bridge_status` را در وضعیت آخر نگه می‌دارد.

این توضیحات بر اساس سورس موجود در همین مخزن است؛ تغییرات نسخه‌های بعدی باید با خواندن فایل واقعی بررسی شوند.

## استاندارد عملیاتی اجباری

### Goal-Driven Visual Agent

1. درخواست طبیعی را به مراحل اجرایی کوچک و قابل‌تأیید تبدیل کن.
2. پیش از اجرا، موانع محتمل و مسیر جایگزین را مشخص کن.
3. برای هر مرحله حداکثر سه چرخه Screenshot → Analyze → Decide → Action → Verify مجاز است.
4. بعد از سه شکست، کورکورانه تکرار نکن؛ شواهد را دوباره تحلیل و مسیر جایگزین انتخاب کن یا با تشخیص روشن متوقف شو.
5. DONE/TESTED، FAILED و PROPOSED را جدا نگه دار.
6. موفقیت Host یا HTTP به‌تنهایی موفقیت واقعی رابط کاربری را اثبات نمی‌کند.
7. سریع‌ترین مسیر قابل‌اعتماد را انتخاب کن و از تست‌های تکراری و سؤال‌های غیرضروری پرهیز کن.

## قواعد همکاری و بازیابی

- خروجی تست‌ها مستقیم در پنجره PowerShell چاپ شود؛ گزارش متنی اضافی روی Desktop نساز.
- کدهای اجرایی را کامل و آماده اجرا ارائه کن.
- قبل از تغییر مهم فایل‌ها بک‌آپ تهیه کن.
- فایل قدیمی `ChatShell` را به‌جای `ChatShell_Updated` تغییر نده.
- از API یا امضای تأییدنشده حدس نساز؛ ابتدا ابزارها و آرگومان‌های واقعی را بررسی کن.
- متدهای مخرب یا خروجی‌بر مانند `remove` و `exportToDownloads` بدون نیاز مشخص و مجوز صریح اجرا نشوند.
- سوابق این پوشه افزایشی هستند؛ اطلاعات قبلی حذف نشوند مگر کاربر صریحاً درخواست کند.

## اسناد مرتبط دیگر

- `Docs/ChatShell-Development-Log.md` — تاریخچه عمومی توسعه و سوابق قدیمی UI Automation.
- `Docs/ChatShell-Project-Continuity.md` — اصول کلی و تاریخچه تداوم پروژه.
- `Memory/ACTIVE-STATE.md` — وضعیت فعال ChatShell و یادداشت Ui.Vision.
- `tools/UiVisionMcpHost.js` — منبع اصلی کد Host.
