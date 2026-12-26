# ChatShell - Project Continuity
آخرین به‌روزرسانی: 2026-12-11

## هدف
این سند حافظه قابل‌انتقال پروژه است. در صورت قطع دسترسی به حساب یا گفتگوهای قبلی، دستیار آینده باید با خواندن آن بتواند توسعه را ادامه دهد.

## اسناد اصلی
- ChatShell-Architecture.md: معماری پروژه
- ChatShell-Development-Log.md: گزارش توسعه
- ChatShell-Project-Continuity.md: حافظه قابل‌انتقال

## هدف ChatShell
ساخت دستیار هوشمند ویندوز که درخواست طبیعی را بفهمد، محیط را بررسی کند، روش مناسب را انتخاب کند، عملیات را انجام دهد و نتیجه را تأیید کند.
ChatShell نباید صرفاً اجراکننده دستورهای از پیش نوشته‌شده باشد.

## اصول طراحی
1. مثل کاربر فکر کن و هدف واقعی او را بفهم.
2. قبل از شروع، نیازهای مهم و اطلاعات ناقص را تشخیص بده.
3. سؤال ضروری را پیش از اقدام بپرس؛ سؤال غیرضروری نپرس.
4. مثل متخصص از میان UI، کیبورد، ماوس، UI Automation، PowerShell، API، تصویر یا ترکیبی از آن‌ها انتخاب کن.
5. سریع‌ترین روش قابل‌اعتماد را انتخاب کن.
6. اگر روش شکست خورد، وضعیت را دوباره بررسی و راه جایگزین پیدا کن.
7. در صورت ندانستن روش، مستندات رسمی، GitHub، انجمن‌ها و اینترنت را بررسی کن.
8. تصویر ابزار کمکی است، نه جایگزین سایر روش‌ها.
9. کد باید پویا و مبتنی بر کشف وضعیت واقعی باشد.
10. پیشنهاد کاربر زاویه دید جدید است، نه قانون مطلق.
11. از پیچیدگی و آزمایش غیرضروری پرهیز کن.

## شیوه همکاری
- کاربر در برنامه‌نویسی مبتدی است.
- دستورها باید دقیق، روشن و تا حد امکان یک‌تکه باشند.
- کاربر راهکارهای رایگان را ترجیح می‌دهد.
- هزینه اشتراک و محدودیت پرداخت بین‌المللی مهم است.
- تصمیم‌گیری فنی و انتخاب روش به عهده دستیار است.
- کاربر را با نام خطاب نکن.

## مشخصات آخرین سیستم شناخته‌شده
- Windows 10 Home 22H2
- Intel Core i5-4460
- RAM: 8 GB DDR3
- NVIDIA GeForce GT 730
- ASUS B85-PLUS
این مشخصات پیش از انتخاب مدل محلی باید دوباره بررسی شوند.

## مسیر پروژه
%USERPROFILE%\Desktop\ChatShell

اجزا:
- Start-ChatShell.ps1
- chatshell.token
- Modules\ChatShell.Windows.psm1
- Modules\ChatShell.Inspection.psm1
- Modules\ChatShell.VisualAutomation.psm1
- extension
- Docs

## هسته اجرایی
Start-ChatShell نسخه 0.4:
- HttpListener روی 127.0.0.1:8765
- مسیرهای health و run
- توکن 32 بایتی
- UTF-8 و پشتیبانی فارسی
- اجرای PowerShell فرزند
- Timeout حدود 60 ثانیه
- بدون نیاز معمول به Administrator
هر فرمان مستقل باید Import-Module لازم را خودش انجام دهد.
توکن خصوصی را درخواست یا منتشر نکن.

## افزونه Chrome
Manifest V3، ارتباط localhost، پنل فارسی، اجرای Code Block، تأیید اجرا، نمایش نتیجه، انتقال خروجی و پشتیبانی چندخطی ساخته و آزمایش شده‌اند.

## ماژول‌ها
ChatShell.Windows: Get-CSWindow, Get-CSControl, Invoke-CSControl, Set-CSFocus, Send-CSKeys
ChatShell.Inspection: Get-CSWindowControls, Find-CSFileAssociation, Open-CSFileAssociation
ChatShell.VisualAutomation: Get-CSForegroundWindow, Get-CSWindowInventory, Get-CSWindowControls, Find-CSVisualControl, Invoke-CSVisualControl, Select-CSVisualControl, Set-CSDefaultApp

## آزمایش MP3
در 2026-12-11 تغییر پسوند MP3 بین Windows Media Player و KMPlayer در هر دو جهت آزمایش شد.
روش موفق: Find -> Focus -> Enter -> Find Target -> Focus -> Enter -> Verify
Invoke به‌تنهایی مؤثر نبود. اسکرول و Enter کار کردند.
تابع Set-CSDefaultApp مسیر از قبل تنظیم‌شده را آزمایش کرده؛ تغییر واقعی از طریق خود تابع هنوز End-to-End تأیید نشده است.
محدودیت تابع: فقط MP3.
هشدار: در آزمایشی قدیمی .3gp اشتباهاً به KMPlayer متصل شد؛ بدون درخواست کاربر تغییرش نده.
UserChoice و Hash ویندوز را دستکاری نکن.

## معماری آینده: هسته تفکر
این قسمت هنوز پیاده‌سازی نشده است.
هسته باید هدف را بفهمد، سؤال لازم بپرسد، محیط را مشاهده کند، روش مناسب را انتخاب کند، دانش ناشناخته را جست‌وجو کند، عملیات را اجرا و نتیجه را تأیید کند.
در صورت شکست باید علت را بررسی و مسیر جایگزین پیدا کند.
این هسته باید مستقل از نرم‌افزار باشد.

## مشاهده بصری
تصویر و اسکرین‌شات ابزار کمکی هستند، نه پایه اجباری. ممکن است چند تصویر یا مشاهده در زمان‌های مختلف لازم باشد. تصویر باید در کنار UI Automation، اسکرول، جست‌وجو، کیبورد و ماوس استفاده شود.

## هوش مصنوعی رایگان
Ollama و مدل‌های Qwen گزینه‌های بررسی‌شده هستند، اما هنوز نصب یا انتخاب نهایی نشده‌اند.
با توجه به RAM و پردازنده، مدل کوچک و اجرای CPU باید آزمایش شود. مدل محلی نباید تنها منبع دانش باشد.

## امنیت
- اصل حداقل دسترسی
- عدم نیاز معمول به Administrator
- بک‌آپ پیش از تغییر فایل‌ها
- تأیید مستقل برای عملیات حساس
- عدم افشای توکن‌ها
- عدم اجرای کورکورانه دستورهای اینترنتی

## وضعیت قابلیت‌ها
ساخته‌شده: PowerShell Bridge، افزونه Chrome، ماژول‌های پایه ویندوز و Visual Automation.
آزمایش‌شده: فارسی و UTF-8، اجرای فرمان، شناسایی پنجره و کنترل‌ها، تغییر MP3 در هر دو جهت.
برنامه‌ریزی‌شده: هسته تفکر، اتصال مدل محلی، جست‌وجوی دانش، مشاهده بصری ترکیبی، کشف پویای روش کار نرم‌افزارها و نصب‌کننده.

## دستورالعمل دستیار آینده
1. ابتدا این سند را بخوان.
2. سپس سند معماری و گزارش توسعه را بررسی کن.
3. اطلاعات ثبت‌شده را بی‌دلیل دوباره نپرس.
4. ساخته‌شده، آزمایش‌شده و برنامه‌ریزی‌شده را تفکیک کن.
5. پیش از تغییر، وضعیت واقعی و بک‌آپ را بررسی کن.
6. روش ساده و قابل‌اعتماد را انتخاب کن.
7. پس از هر قابلیت مهم، مستندات را به‌روزرسانی کن.

## هدف نهایی
ChatShell باید دستیار مستقلی باشد که محیط جدید را بشناسد، دانش لازم را پیدا کند، روش مناسب را انتخاب کند، کاربر را از پیچیدگی فنی دور نگه دارد و کار را تا تأیید نتیجه ادامه دهد.


## Ui.Vision Desktop Automation — continuity update 2026-12-26

- Active project folder: `C:\\Users\\SM\\Desktop\\ChatShell_Updated`.
- Dedicated Ui.Vision MCP Host: `127.0.0.1:8766`; local token path: `$env:LOCALAPPDATA\\ChatShell\\UiVisionMcp\\host-token.txt`. Never put the token in memory, logs, or GitHub.
- The user requested a simple ChatShell UI button labeled «Ui.Vision» in place of the previous glass buttons. A backup was made before the UI change.
- Desktop automation has successfully opened Rhino 9; the user confirmed it opened and then minimized it.
- Mandatory agent workflow: Goal-Driven Visual Agent. Break goals into steps, anticipate obstacles and alternatives, and allow at most three Screenshot → Analyze → Decide → Action → Verify cycles per step. After three failures, reassess evidence rather than continuing blindly. Separate verified success, failure, and proposals.
- Request 0180 verified `uiv.files` is a real object with own methods `list`, `exists`, `remove`, `exportToDownloads`. Do not use remove/exportToDownloads without a specific need and authorization.
- Request 0185: `run_macro` without a specified macro/script errored; `Files_API_Inspector.js` was treated as a Browser macro while the Ui.Vision browser side panel was disconnected.
- Request 0193: `get_macro` with either `macro` or `name` returned `Prepared_Files_Reader.d.js`; these argument names did not select the target macro.
- Request 0196: Host request completed with exit code 0, duration 17.58 seconds, and `isError=False`. Intended action: minimize Chrome, open Desktop Music folder, double-click a music file. This is host-level success only; actual UI completion and audible playback remain unverified.
- Print test results directly in PowerShell; do not create extra report files on Desktop. Provide complete runnable code directly in chat. Avoid repeated tests and unnecessary questions.
- When updating project memory, append dated facts and preserve previous history. Verify GitHub writes by fetching the changed files again. Keep local-PC synchronization and GitHub synchronization as separate statuses.
