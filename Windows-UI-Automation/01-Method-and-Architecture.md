# روش کار و معماری — Windows UI Automation

## 0. قانون اصلی: تحقیق و اجرا در یک Session

برای هر مأموریت UI Automation، قبل از نوشتن کد باید کل مسیر در همان Session بررسی شود؛ کدنویسی بر اساس حدس یا تجربه ناقص ممنوع است. ترتیب اجباری:

1. **تحقیق درباره خودِ کار در Windows:** جستجو کن که در نسخه دقیق ویندوز و برنامه هدف، کاربر عادی چگونه آن کار را انجام می‌دهد؛ مثلاً اجرای Notepad، واردکردن متن و ذخیره فایل روی Desktop. مسیر منوها، پنجره‌ها، رفتار نسخه‌ها و محدودیت‌ها را از منابع معتبر مشخص کن.
2. **تحقیق درباره UI ویندوز:** جداگانه جستجو کن که هر مرحله در رابط کاربری کجا قرار دارد و برای کشف/تعامل با آن از کدام فناوری استفاده می‌شود: Win32 window APIs، UI Automation (UIA)، Control Patterns، یا در صورت نیاز API/COM برنامه.
3. **تبدیل تحقیق به نقشه اجرا:** مراحل انسانی را به پنجره‌ها، کنترل‌ها، خواص UIA، Patternها و روش تأیید پس از عمل نگاشت کن. اگر کنترل UIA در دسترس نیست، این محدودیت را پیش از اجرا روشن کن و مسیر جایگزین را صریحاً از UIA جدا نگه دار.
4. **نوشتن اسکریپت کامل:** کد PowerShell را بر اساس یافته‌های تحقیق بنویس؛ شناسایی هدف، guardهای ایمنی، اقدام و read-back verification باید در همان اسکریپت و یک اجرای منسجم باشند.
5. **اجرای مرحله‌ای در همان Session:** ابتدا discovery و validation؛ سپس فقط وقتی target دقیق شناسایی شد action؛ در پایان بررسی نتیجه واقعی. خروجی و خطاها را در همان Session تحلیل کن و در صورت نیاز نسخه کامل اصلاح‌شده بده.

جستجوی صرفاً نام ابزار یا یک قطعه کد آماده کافی نیست. تحقیق باید پاسخ دهد: کاربر در UI دقیقاً چه می‌کند؟ پنجره/کنترل مربوط کجاست؟ UIA چه چیزی از آن می‌بیند؟ کدام Pattern عمل را انجام می‌دهد؟ نتیجه را چگونه مستقل تأیید می‌کنیم؟

**اصل مهم:** کاربر نباید مجبور شود خودش پنجره‌ها را دستی پیدا یا فعال کند، وقتی این کار را می‌توان با شناسایی و اعتبارسنجی قابل‌اتکا در اسکریپت انجام داد. بااین‌حال اگر هویت پنجره/کنترل قطعی نیست، هیچ ورودی به UI ارسال نکن.

## 1. چرخه استاندارد بررسی

### مرحله A — شناسایی پنجره

- پنجره foreground را با Win32 API و `GetForegroundWindow` دریافت کن.
- HWND را به Process ID متصل کن؛ نام Process، مسیر اجرایی در صورت دسترسی و عنوان پنجره را ثبت کن.
- اگر پنجره فعال متعلق به برنامه موردنظر نیست، قبل از هر اقدامی این موضوع را گزارش کن؛ حدس نزن.
- برای برنامه‌ای که تازه اجرا شده، `MainWindowHandle` را به‌تنهایی حقیقت قطعی فرض نکن؛ پنجره‌های top-level متعلق به PID را نیز فهرست و تطبیق بده.

### مرحله B — کشف عناصر

با `AutomationElement.FromHandle(hwnd)` ریشه UIA پنجره را بساز و درخت Control View را بخوان. برای هر عنصر، حداقل این موارد را ثبت کن:

| Property | کاربرد |
|---|---|
| `Name` | نام قابل‌نمایش یا دسترس‌پذیر عنصر |
| `ControlType` | نوع کنترل مانند Button، Edit، Window |
| `AutomationId` | شناسه کمکی؛ به‌تنهایی معیار کافی نیست |
| `IsEnabled` | فعال بودن کنترل |
| `IsOffscreen` | خارج از محدوده قابل‌مشاهده بودن |
| `ClassName` | شاهد تکمیلی برای تشخیص کنترل |
| `ProcessId` | ارتباط عنصر با Process |
| `NativeWindowHandle` | HWND مرتبط، اگر موجود باشد |

درخت UIA ممکن است ناقص باشد. بعضی برنامه‌ها رابط را با Chromium، Electron، ترمینال، Canvas یا کنترل‌های سفارشی می‌سازند و تمام محتوای بصری را به شکل عناصر UIA عرضه نمی‌کنند.

### مرحله C — فعال‌سازی امن پنجره (Foreground gate)

هر زمان اجرای کد به تعامل UI رسید:

1. پنجره هدف را از روی Process، عنوان و HWND مشخص کن؛ به پنجره‌ای که صرفاً آخرین بار دیده شده تکیه نکن.
2. وضعیت پنجره را بررسی کن و در صورت نیاز آن را restore کن.
3. `SetForegroundWindow` را درخواست کن، اما مقدار بازگشتی آن را اثبات focus تلقی نکن.
4. پس از مکث کوتاه، `GetForegroundWindow` و `GetWindowThreadProcessId` را دوباره بخوان.
5. HWND و PID foreground باید با پنجره هدف تطبیق داشته باشند. در صورت نیاز عنوان و نام Process را نیز کنترل کن.
6. اگر تطبیق برقرار نشد، هیچ SendKeys، کلیک مختصاتی یا عمل UIA انجام نده؛ گزارش تشخیصی ثبت کن و متوقف شو.
7. اگر پنجره هدف عوض شد یا بسته شد، از ابتدا آن را کشف کن.

Windows ممکن است فعال‌سازی foreground را به دلایل سیاست‌های مدیریت focus محدود کند. این فقط یک فرضیه تشخیصی است؛ علت را از روی mismatch به‌تنهایی تعیین نکن. راهکار جایگزین نباید با فرستادن کلید به پنجره نامشخص همراه باشد.

### مرحله D — اعتبارسنجی هدف

پیش از هر عمل، چند شاهد را با هم تطبیق بده:

- پنجره والد و Process درست باشد.
- `Name` و `ControlType` با هدف کاربر تطبیق داشته باشند.
- `AutomationId` در صورت وجود فقط شاهد تکمیلی باشد.
- `IsEnabled = true` و `IsOffscreen = false` باشد.
- عنصر در دسترس باشد و الگوی مناسب مانند `InvokePattern`، `ValuePattern`، `SelectionItemPattern` یا `TextPattern` را واقعاً ارائه کند.
- در صورت ابهام، هیچ عملی انجام نده؛ شواهد بیشتر جمع‌آوری کن.

### مرحله E — اجرا و تأیید

- پیش از کلیک یا تایپ، هدف را دوباره از درخت زنده بخوان.
- فقط از Pattern متناسب با نوع کنترل استفاده کن؛ از کلیک مختصاتی به‌عنوان راه‌حل پیش‌فرض استفاده نکن.
- پس از عمل، وضعیت عنصر یا نتیجه برنامه را دوباره بخوان.
- موفقیت فقط زمانی ثبت شود که تغییر مورد انتظار در UI یا داده واقعی برنامه مشاهده شود.

## 2. سه مسیر اتوماسیون

### مسیر ۱: Windows UI Automation

برای کشف پنجره‌ها، کنترل‌ها، متن قابل‌دسترسی و اجرای Patternهای UIA.

### مسیر ۲: API یا COM خود برنامه

اگر برنامه API پایدار و مستند دارد، ممکن است از UIA مطمئن‌تر باشد. نمونه تاریخی این پروژه Photoshop COM است. این مسیر نباید به‌اشتباه «اتصال UIA» نامیده شود.

### مسیر ۳: Command / Scripting Bridge

برای برنامه‌هایی که فرمان یا اسکریپت داخلی می‌پذیرند. نمونه تاریخی این پروژه Rhino Python از طریق ChatShell Bridge است. این روش هم جایگزین کشف UIA نیست؛ مکمل آن است.

## 3. مدل ثبت شواهد

هر آزمایش باید این اطلاعات را داشته باشد:

- تاریخ و نسخه برنامه و ویندوز
- روش استفاده‌شده: UIA / COM / API / Bridge / Script
- پنجره foreground، عنوان، HWND و Process ID
- مشخصات عنصر هدف و Patternهای موجود
- اقدام انجام‌شده
- نتیجه مشاهده‌شده پس از اقدام
- خطا و متن دقیق آن
- وضعیت: `CONFIRMED`، `FAILED` یا `NOT TESTED`

## 4. قواعد ایمنی

- تغییر Default Apps، Registry، تنظیمات امنیتی، مجوزها یا تنظیمات سیستمی بدون اجازه صریح ممنوع است.
- مشاهده یک دکمه یا پیدا کردن AutomationId مجوز کلیک نیست.
- عنصر Offscreen یا غیرقابل‌دسترسی را کنترل موفق گزارش نکن.
- اگر عنصر ناپدید شد یا پنجره تغییر کرد، هدف را دوباره شناسایی کن.
- پس از هر تغییر مهم، نتیجه واقعی را بررسی کن.
- mismatch در foreground یک توقف اجباری است؛ هیچ ورودی صفحه‌کلید یا ماوس نباید پس از آن ارسال شود.

## 5. محدودیت‌های شناخته‌شده

- UIA در بعضی پنجره‌های ترمینال، رابط‌های Electron و کنترل‌های سفارشی ممکن است فقط بخشی از رابط را نشان دهد.
- `AutomationId` ممکن است خالی، تکراری یا در نسخه‌های مختلف متغیر باشد.
- `Offscreen = false` به‌تنهایی تضمین نمی‌کند که کنترل قابل‌کلیک یا قابل‌استفاده است.
- پیدا شدن کنترل، وجود Pattern مناسب را تضمین نمی‌کند.
- PID و HWND با بسته‌شدن یا بازشدن دوباره برنامه تغییر می‌کنند.
- خروجی موفق یک API یا Bridge، به‌تنهایی موفقیت تغییر بصری/هندسی را ثابت نمی‌کند.
- درخواست SetForegroundWindow ممکن است به تغییر واقعی foreground منجر نشود؛ فقط read-back مستقل HWND/PID نتیجه را مشخص می‌کند.

### Foreground mismatch: diagnostic sequence

When the foreground PID differs from the launched process PID, do not immediately retry SendKeys or UIA. First enumerate top-level windows using `EnumWindows` and collect HWND, owner PID, process name, title, class, visibility, minimized state, and rectangle. Compare every window owned by the target PID with the process object's `MainWindowHandle`. Record foreground identity before and after a foreground request. Attempt activation only against a visible candidate whose owner PID is the intended process, then verify with a fresh `GetForegroundWindow` + `GetWindowThreadProcessId` read. This is diagnostic only: a mismatch means stop, not redirect input to the current foreground window. Do not infer the cause until the data distinguishes stale/zero MainWindowHandle, process-launch indirection, multiple top-level windows, or OS foreground policy.
