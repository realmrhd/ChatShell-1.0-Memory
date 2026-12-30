# Ui / Ui.Vision — Request, Error & Test History

آخرین به‌روزرسانی: 2026-12-31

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


## 2026-12-26 — تکمیل تاریخچه اتصال MCP، تشخیص پنجره و اجرای Desktop

### Request 0122 — تشخیص Foreground PID

**FAILED — تشخیص هدف اشتباه بود**
- مقایسه PID مربوط به Ui.Vision Desktop با پنجره/فرایند Chrome و Extension، دو مؤلفه متفاوت را با هم اشتباه گرفته بود.
- نتیجه اولیه برای تعیین پنجره فعال قابل اتکا نبود.

**درس**
- قبل از مقایسه PID، نوع مؤلفه و مالک پنجره را مشخص کن: Ui.Vision Desktop، Chrome، یا Chrome Extension.
- PID یک برنامه را به‌عنوان PID پنجره/Extension دیگر فرض نکن.

### Request 0127 — شناسایی پنجره واقعی Chrome و Extension

**DONE / VERIFIED**
- بررسی بعدی مؤلفه واقعی Chrome/Extension را شناسایی کرد و تفسیر اشتباه Request 0122 را اصلاح کرد.

### Request 0131 — browser_snapshot

**DONE / VERIFIED**
- ابزار browser_snapshot با موفقیت اجرا شد.
- این موفقیت فقط دریافت snapshot مرورگر را ثابت می‌کند؛ نه انتقال تصویر یا کنترل کامل Desktop را.

### Request 0132 — Screenshot واقعی Chrome

**CAPTURE DONE / DELIVERY INCOMPLETE**
- Screenshot واقعی Chrome با ابعاد 1341×878 گرفته شد.
- خروجی Adapter حدود 159,275 کاراکتر و شامل PNG Base64 بود.
- تصویر به‌صورت attachment قابل مشاهده در ChatGPT منتقل نشده بود.

**درس**
- گرفتن Screenshot و تحویل تصویر به ChatGPT دو مرحله مستقل‌اند.
- وجود PNG Base64 در پاسخ متنی به معنی وجود attachment قابل مشاهده نیست.
- پس از capture، وجود تصویر در مقصد را جداگانه Verify کن.

### معماری اتصال و پورت‌ها — وضعیت ثبت‌شده در این نشست

- ChatShell Bridge: 127.0.0.1:8765
- UiVision MCP Host / Adapter: 127.0.0.1:8766
- MCP Bridge: 50888
- در وضعیت ثبت‌شده، Adapter فرایند MCP Bridge را راه‌اندازی می‌کرد.
- اجرای دستی یک shell جداگانه npx احتمالاً اضافه و غیرضروری بود؛ اما تا وقتی مالکیت و وابستگی فرایندها بررسی نشده، هیچ shell یا سرویسی را نبند.
- در یک بررسی وضعیت، Chrome Extension فعال گزارش شد؛ در بررسی دیگری وضعیت Extension متصل نبود. این‌ها وضعیت‌های زمان‌مند هستند. قبل از هر Browser macro، اتصال فعلی Side Panel/Extension را همان لحظه بررسی کن.
- ChatShell Bridge و Adapter را تا تعیین قطعی مالکیت فرایندها باز نگه دار.

### درخواست کاهش Shellهای باز

**DECISION — NO UNVERIFIED PROCESS TERMINATION**
- کاربر خواست Shellهای غیرضروری شناسایی شوند و ChatShell به‌جای حدس دستی آن‌ها را ببندد.
- Adapter فرایند MCP Bridge را اجرا می‌کند؛ بنابراین shell دستی npx ممکن است غیرضروری باشد.
- چون دسترسی مستقیم و شواهد کافی برای تعیین مالکیت همه فرایندها وجود نداشت، هیچ Shell بسته نشد.

**درس**
- احتمالاً اضافی بودن مجوز بستن نیست.
- پیش از Stop/Close، PID، Parent PID، command line، پورت‌های Listen و وابستگی سرویس را بررسی کن.
- خاموش‌کردن Bridge یا Adapter می‌تواند اتصال فعال را قطع کند.

### Request 0196 — اجرای سناریوی Desktop از طریق Ui.Vision

**HOST EXECUTION — DONE**
- گزارش Host: STATE: COMPLETED
- Exit code: 0
- Duration: 17.58 seconds
- isError=False

**USER-OBSERVED RESULT — PARTIALLY VERIFIED**
- کاربر تأیید کرد اجرای سناریوی Ui.Vision باعث بازشدن واقعی Rhino 9 شد.
- کاربر سپس Rhino را خودش Minimize کرد تا به گفت‌وگوی ChatGPT بازگردد.
- بنابراین بازشدن Rhino از مسیر Desktop در این سناریو تأیید کاربر دارد.
- این تأیید را نباید به موفقیت همه مراحل دیگر همان سناریو، از جمله پخش واقعی صدا، تعمیم داد.

**درس**
- تأیید کاربر از مشاهده واقعی UI، شاهد قوی‌تری از Exit code است.
- هر جزء مأموریت را جدا ثبت کن: اجرای Host، تغییر پنجره، بازشدن برنامه، و نتیجه نهایی.

## درس‌های پایدار حاصل از خطاها

1. تفکیک لایه‌ها: Ui.Vision Desktop، Browser Extension/Side Panel، MCP Bridge، Adapter و ChatShell Bridge اجزای جدا هستند؛ خطای یک جزء را به کل سامانه تعمیم نده.
2. کشف Schema قبل از اجرا: نام آرگومان حدسی مثل macro یا name را بدون schema معتبر به ابزار نده.
3. تشخیص نوع Macro: Browser macro به اتصال Side Panel نیاز دارد؛ در وضعیت disconnected، اجرای آن را موفق فرض نکن.
4. تشخیص پنجره با شواهد: PID، Process، HWND و عنوان پنجره را با هم تطبیق بده؛ foreground PID به‌تنهایی ممکن است متعلق به مؤلفه دیگری باشد.
5. Capture در برابر Delivery: Screenshot گرفته‌شده، Base64 برگشتی و attachment قابل مشاهده سه وضعیت متفاوت‌اند.
6. Host success در برابر UI success: HTTP 200، isError=False، STATE: COMPLETED و Exit code صفر فقط شواهد لایه اجرا هستند؛ نتیجه قابل مشاهده باید جدا Verify شود.
7. عدم تکرار کورکورانه: پس از سه چرخه ناموفق Screenshot → Analyze → Decide → Action → Verify، شواهد و روش را بازبینی کن.
8. عدم بستن Shell با حدس: ابتدا Parent/Child و مالکیت پورت‌ها را بررسی کن؛ سرویس‌های وابسته را باز نگه دار.
9. حفظ تاریخچه خطا: خطاهای اصلاح‌شده را حذف نکن؛ علت، اصلاح، و محدودیت نتیجه را کنار هم ثبت کن.
10. گزارش مستقیم: طبق خواست کاربر، خروجی تست در همان پنجره PowerShell چاپ شود؛ فایل گزارش اضافی روی Desktop نساز.
11. تغییرات پروژه: فقط مسیر فعال ChatShell_Updated را هدف بگیر؛ پوشه قدیمی ChatShell بدون اجازه تغییر نکند.
12. مرزبندی وضعیت‌ها: هر نتیجه را با وضعیت DONE/TESTED، FAILED، PARTIAL یا PROPOSED و همراه شواهد ثبت کن.


## 2026-12-26 — افزودن دستورالعمل پایه ChatGPT برای Ui.Vision

**DONE / COMMITTED**
- فایل جدید: `Memory/ui/CHATGPT-UIVISION-INSTRUCTIONS.md`
- محتوای فایل شامل دستورالعمل کامل تولید ماکروهای JavaScript قابل اجرا، تفکیک Desktop/Browser/Mixed scope، قواعد JavaScript، OCR، مدیریت Focus، Verification و قالب درخواست کاربر است.
- فهرست فایل‌های `Memory/ui/README.md` به‌روزرسانی شد تا سند جدید قابل پیدا کردن باشد.
- متن قالب درخواست و فهرست فایل‌های همراه (ماکرو Exportشده، لاگ، Screenshot و تصاویر Vision) نیز ثبت شد.
- این سند یک دستورالعمل پیشنهادی برای استفاده در Custom GPT یا ابتدای گفتگو است؛ قابلیت‌ها و APIهای ذکرشده باید هنگام اجرای واقعی با نسخه و ابزارهای در دسترس تطبیق داده شوند.


## 2026-12-26 — قرارداد معماری اجرا و بازخورد Extension

**DONE / COMMITTED**
- سند جدید: `Memory/ui/EXECUTION-ARCHITECTURE-AND-EXTENSION-FEEDBACK.md`
- قرارداد تشخیص Runner پیش از تولید کد ثبت شد: PowerShell فقط کد PowerShell؛ Ui.Vision فقط ماکروی کامل JavaScript؛ در حالت مبهم ابتدا سؤال روشن‌کننده.
- قواعد سازگاری Windows PowerShell، ممنوعیت حدس‌زدن API/path/module و حفاظت از Password/Token/Private Key ثبت شد.
- قواعد Ui.Vision ثبت شد: عدم استفاده از async/await/Promise؛ Directive `"use desktop-app";` فقط برای Desktop-only؛ Mixed macro بدون آن؛ OCR با `scope: 'desktop'` و `engine: 'builtin_win'`.
- الزام بازگرداندن Exit Code، stdout، stderr و خطاهای مرتبط به ChatGPT ثبت شد.
- الزام Verification اثر واقعی و تفکیک اجرای کد از موفقیت UI ثبت شد.
- برای حذف فایل، تغییر Registry، بستن اجباری برنامه‌ها و ارسال اطلاعات به اینترنت، تأیید جداگانه کاربر الزامی شد.
- پرسش باز درباره توانایی واقعی Extension ثبت شد: اجرای مستقیم PowerShell، ساخت/اجرای فایل `.ps1` یا اجرای ماکروی `.js` مربوط به Ui.Vision. هیچ‌کدام تا زمان تأیید مفروض نیست.
- `README.md` برای معرفی سند جدید به‌روزرسانی شد.

**OPEN / NOT YET CONFIRMED**
- Runner و روش دقیق اجرای قابل پشتیبانی توسط Extension هنوز از سوی کاربر مشخص نشده است؛ پیش از تولید کد اجرایی در وضعیت مبهم باید سؤال شود.


## 2026-12-31 — ChatShell extension: memory injection disabled and Copilot remains open

### Automatic ChatGPT new-chat memory insertion

**DONE / USER-VERIFIED**
- Previous behavior: `scanPage()` called `checkNewChatMemory()`; on a new ChatGPT route, the function fetched `/memory/full` and inserted a project-memory prefix plus memory text into the composer.
- A previous patch restricted `isNewChatRoute()` to `chatgpt.com` and `chat.openai.com`. The user confirmed the Gemini-side `checkNewChatMemory` issue no longer appeared after reload.
- The user then requested complete removal of automatic memory text from new ChatGPT chats.
- The targeted patch replaced the single automatic call `checkNewChatMemory();` inside `scanPage()` with a comment. It did not delete `checkNewChatMemory()`, `/memory/full`, the memory API, or other ChatShell features.
- The patch script checked that exactly one call matched, created a timestamped backup, ran `node --check`, wrote UTF-8 without BOM, and verified the call was absent.
- User confirmed: **“حل شد”** — the unwanted memory text no longer appears.
- Result: automatic new-chat memory composer injection is disabled. The underlying memory endpoint/functions remain in source but are no longer triggered by page scanning.

### Gemini isolation

**DONE / USER-VERIFIED**
- The root of the Gemini false trigger was route detection based on pathname `/` without hostname validation. Gemini also uses `/`.
- `isNewChatRoute()` was changed to return true only on `chatgpt.com` or `chat.openai.com`, and only for `/` or `/c/new`.
- User confirmed `checkNewChatMemory` no longer appeared on Gemini after extension reload.

### Copilot compatibility

**OPEN / NOT FIXED**
- The user reports ChatShell still does not run on Copilot.
- Copilot domains were previously added to manifest/helper host lists, but that only establishes declared host coverage; it does not prove the script works on Copilot.
- The source excerpt shows a generic multi-host composer helper (`chatshellFindComposer()`) with broad selectors, but the main ChatShell UI code has its own composer logic. Do not assume the helper is used by all execution paths.
- Next diagnosis must separate:
  1. whether Chrome injects `content.js` on the actual Copilot hostname,
  2. whether the extension toolbar is created,
  3. whether the correct Copilot composer is found,
  4. whether the run request reaches ChatShell and receives a response.
- Avoid changing all host selectors at once. First establish the failing layer with one focused check.

### Source excerpt quality findings

**OBSERVED — NOT YET PATCHED**
- The user pasted a large source excerpt preceded by numbers 1 through 999. These appear to be line numbers from the editor, not individual errors.
- Several Persian comments and the memory-prefix string are visibly mojibake (examples begin with sequences such as `Ã˜`, `Ãƒ`, and `Û`). This indicates text was decoded or re-encoded with the wrong character encoding at some point.
- Mojibake in comments is usually cosmetic; mojibake in a user-visible string would display corrupted Persian if that code path executes. It is not automatically a JavaScript syntax/runtime error.
- The pasted excerpt alone does not contain a concrete browser Console error message for all 999 numbered lines. Do not label every line as an error.
- The top-level safe runtime guard monkey-patches `chrome.runtime.sendMessage` when available. It is separate from the removed memory auto-injection call; do not remove or rewrite it without a reproducible error and a clear compatibility reason.
- The long-text helper and MutationObserver debounce wrapper are also separate patches. Their presence is not proof they are currently failing.

### Current confirmed state
- Gemini memory-route false trigger: fixed and user-confirmed.
- ChatGPT automatic memory insertion: disabled and user-confirmed.
- Memory API/functions: retained in source; automatic page-scan trigger removed.
- Copilot execution: still unresolved.
- Mojibake: observed; not yet corrected.
- GitHub update in this entry documents the local behavior. It does not claim the local extension source has been pushed.


## 2026-12-31 — Desktop audit, runtime baseline, and project-folder decision

### Request 0163 — Targeted main-project check

**DONE / USER-PROVIDED OUTPUT**
- Checked root: C:\Users\SM\Desktop\ChatShell_Updated.
- Required paths all existed: Start-ChatShell.ps1, chatshell.token, extension\manifest.json, extension\content.js, extension\background.js, tools\UiVisionMcpHost.js, and Docs\Project-Memory.md.
- .git did not exist in this root; Git status reported that it is not a Git repository.
- The output showed ChatShell startup PID 12992 running this exact script: C:\Users\SM\Desktop\ChatShell_Updated\ChatShell_Updated_BACKUP_20261226_065059\Start-ChatShell.ps1.
- This confirms the main development root is structurally present, but not that all its files match the backup or GitHub.

### Request 0164 — Create canonical Desktop shortcut

**DONE / USER-VERIFIED BY CONSOLE OUTPUT**
- Created C:\Users\SM\Desktop\ChatShell-UPDATE.lnk.
- Shortcut target and working directory: C:\Users\SM\Desktop\ChatShell_Updated.
- No project files were moved, copied, merged, or deleted.

### Folder and extension audit — evidence and current decision

**OBSERVED**
- ChatShell_Updated, its dated backup, and the local GitHub-main clone had identical Start-ChatShell.ps1 SHA-256: 7A66C4711E7D71714BBC9FCBA6339A6494F05E90B5A28D43EC7F23ED2AC8C9E9 (70,864 bytes).
- Backup extension content.js: SHA-256 0C2BFD76021F744D12CF459AD2AC4849A248CE0892C4E9D7C53213A4DE043C3F, 2,452 lines. This matched the extension file in the local GitHub-main clone.
- Active development extension ChatShell_Updated\extension\content.js: SHA-256 441A2240B7C32A009ED351E09F8AE36A03134F5166CCDA2AE835CD7D9E7864D3, 2,491 lines. It is not byte-identical to the backup/GitHub-main version.
- A prior audit showed the active development extension contains the runtime guard and the disabled automatic memory-injection trigger. The backup baseline does not contain the same complete set of changes; wholesale replacement would risk losing newer behavior.
- The user most recently identified the backup extension path as the one loaded/working in Chrome. Earlier path evidence conflicted, so the exact loaded path must be rechecked only when preparing a controlled extension switch.

**CURRENT OPERATING DECISION**
- Development root: C:\Users\SM\Desktop\ChatShell_Updated, opened through Desktop shortcut ChatShell-UPDATE.
- Current Bridge process: keep PID 12992 on the already-running backup startup script. Do not launch another Bridge.
- Runtime extension: keep the backup extension as the known-good baseline for now; do not replace it with the differing development extension until a controlled test is ready.
- Local Git clone: C:\Users\SM\Desktop\ChatShell-1.0-Memory, separate from the development root. The development root itself has no .git.
- No project folder was renamed, moved, deleted, or merged.

**NEXT STEP — NOT YET EXECUTED**
- Compare the two extension versions by function and preserve all verified fixes, especially:
  1. automatic project-memory insertion into new ChatGPT chats remains disabled;
  2. ChatGPT-specific route detection remains hostname-restricted and does not trigger on Gemini;
  3. existing memory APIs and manual ChatShell functions remain intact;
  4. runtime messaging guard changes are retained where compatible.
- Then prepare one controlled, backed-up extension deployment and verify the actual Chrome-loaded path. Do not overwrite the whole extension folder blindly.
- Do not push local extension source changes to GitHub unless the user explicitly asks or approves. This commit is a documentation-only memory update.
