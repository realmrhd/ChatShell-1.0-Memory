# Ui / Ui.Vision Memory

آخرین به‌روزرسانی: 2026-12-31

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


## 2026-12-31 — ChatGPT memory auto-injection disabled; multi-host extension notes

- Automatic project-memory insertion into the ChatGPT new-chat composer has been disabled in the active local extension by removing only the automatic `checkNewChatMemory();` call from `scanPage()`.
- The memory functions and `/memory/full` API were retained; this change disables automatic composer injection, not the underlying memory endpoint.
- The host restriction inside `isNewChatRoute()` remains ChatGPT-only (`chatgpt.com` and `chat.openai.com`), so Gemini and other supported AI sites must not trigger ChatGPT project-memory behavior.
- The user confirmed that after reloading the extension and refreshing ChatGPT, the unwanted new-chat memory text no longer appears. Treat this as USER-VERIFIED.
- A timestamped local backup was created by the patch script before editing `content.js`. Exact backup path was printed in the user's PowerShell output; do not guess its timestamp.
- The change was local and successful according to the user's confirmation. Do not claim the extension source itself was committed to GitHub; this update records the implementation and outcome in project memory.
- Copilot support is still unresolved: host entries exist in the multi-host helper and manifest history, but the user previously reported that ChatShell did not run on Copilot. Domain permission alone does not prove compatible composer detection, UI injection, or execution. Diagnose those layers separately before changing code.
- Source review also showed mojibake (garbled Persian text) in comments and in the memory-prefix string. This is an encoding/content-quality issue, not by itself proof of a JavaScript runtime error. Do not perform a broad encoding rewrite without checking the actual saved file and intended Persian text.
- The long sequence of numbers 1–999 supplied with the source appears to be editor line numbering, not 999 distinct error messages. Ask for the actual Console error text/stack only if a specific runtime failure remains.

## Current extension safety rules

1. Never auto-insert project memory into a new chat unless the user explicitly re-enables that behavior.
2. Keep memory retrieval API and manual ChatShell execution separate from automatic composer injection.
3. Restrict ChatGPT-specific memory behavior by hostname, not pathname alone; `/` is also a valid path on other AI websites.
4. Treat Copilot as a separate compatibility task: verify content-script injection, actual composer selector, toolbar placement, and run request/response independently.
5. Preserve unrelated extension functions when patching; take a timestamped backup and run `node --check`.
6. Do not push extension source changes unless the user asks or approves; this memory update is a documentation-only GitHub change.


## 2026-12-31 — Desktop folder audit and canonical working paths

**CURRENT DECISION — DOCUMENTATION / NO FILES MOVED**
- The Desktop audit confirmed that C:\Users\SM\Desktop\ChatShell_Updated contains the current development tree, including Start-ChatShell.ps1, chatshell.token, extension, tools\UiVisionMcpHost.js, Docs\Project-Memory.md, and Memory.
- The root ChatShell_Updated is **not** a Git repository (.git is absent). The separate local Git clone is C:\Users\SM\Desktop\ChatShell-1.0-Memory, which tracks realmrhd/ChatShell-1.0-Memory.
- A Desktop shortcut was successfully created: C:\Users\SM\Desktop\ChatShell-UPDATE.lnk, targeting C:\Users\SM\Desktop\ChatShell_Updated. This is a shortcut only; it did not move, merge, or delete any project files.
- The running ChatShell startup process was observed as PID 12992, launched from ChatShell_Updated\ChatShell_Updated_BACKUP_20261226_065059\Start-ChatShell.ps1.
- The backup and main-root Start-ChatShell.ps1 files were previously verified to have the same SHA-256: 7A66C4711E7D71714BBC9FCBA6339A6494F05E90B5A28D43EC7F23ED2AC8C9E9 (70,864 bytes).
- Extension comparison from the Desktop audit: the backup extension content.js matched the GitHub-main local clone at SHA-256 0C2BFD76021F744D12CF459AD2AC4849A248CE0892C4E9D7C53213A4DE043C3F (2,452 lines); the active development extension at ChatShell_Updated\extension\content.js differed, SHA-256 441A2240B7C32A009ED351E09F8AE36A03134F5166CCDA2AE835CD7D9E7864D3 (2,491 lines).
- The user most recently identified the backup extension folder as the loaded/working extension. Earlier path evidence was inconsistent; verify the actual Chrome extension path before any future switch.
- **Operational choice for now:** keep the already-running Bridge on the backup startup script and keep using the backup extension as the known-good runtime baseline. Do not start a second Bridge or replace/reload the extension until a controlled comparison preserves the newer fixes.
- **Development choice:** use ChatShell_Updated as the single named development root via the ChatShell-UPDATE shortcut. It is not yet a Git checkout; do not claim changes in this folder are automatically tracked or pushed.
- Next technical task: compare/reconcile the active development content.js against the backup baseline, preserving the user-verified disabled automatic project-memory insertion and Gemini hostname isolation. Do not copy the entire backup extension over the development extension.
