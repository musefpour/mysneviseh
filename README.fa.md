# MYsNevise

[English](./README.md) · [فارسی](./README.fa.md)

ویرایشگر غنی (WYSIWYG) مبتنی بر React با تمرکز روی **فارسی و RTL** — نوار ابزار کامل، تم روشن/تیره، پالت‌های رنگی، حالت سورس HTML، ابزارهای ایرانی (تاریخ جلالی)، و خروجی چاپ / Word / PDF.

**MYsNevise رایگان است.** هستهٔ ادیتور را بدون هزینه نصب و استفاده کنید. اگر به **امکانات خیلی بیشتر** نیاز دارید، با **هزینهٔ اندک** لایسنس در دسترس است.

```bash
npm install mysnevise
```

---

## فهرست مطالب

- [قیمت‌گذاری](#قیمتگذاری)
- [نصب](#نصب)
- [شروع سریع](#شروع-سریع)
- [استایل‌ها](#استایلها)
- [Props](#props)
- [کلید API تلمتری](#کلید-api-تلمتری)
- [لایسنس](#لایسنس)
- [محتوای HTML](#محتوای-html)
- [قابلیت‌ها](#قابلیتها)
- [تم و پالت رنگ](#تم-و-پالت-رنگ)
- [نیازمندی‌ها](#نیازمندیها)
- [TypeScript](#typescript)
- [نمونه‌های بیشتر](#نمونههای-بیشتر)
- [ساخت از سورس](#ساخت-از-سورس)
- [نکات مهم](#نکات-مهم)
- [مجوز](#مجوز)

---

## نصب

```bash
npm install mysnevise
# یا
yarn add mysnevise
# یا
pnpm add mysnevise
```

`react` و `react-dom` باید در پروژهٔ شما نصب باشند (peer dependency، نسخهٔ **۱۶.۸** یا بالاتر).

---

## قیمت‌گذاری

| طرح | هزینه | توضیح |
|------|--------|--------|
| رایگان | **۰** | نصب از npm، استفادهٔ کامل از ادیتور برای کار روزمره |
| امکانات بیشتر | **هزینهٔ اندک** | قابلیت‌های پیشرفته و حالت کامل با لایسنس اختیاری |

بدون لایسنس هم ادیتور کار می‌کند. لایسنس فقط برای کسانی است که امکانات گسترده‌تر می‌خواهند.

---

## شروع سریع

```tsx
import { HtmlEditor } from 'mysnevise'
import 'mysnevise/style.css'

export default function Page() {
  return <HtmlEditor />
}
```

با لایسنس (اختیاری):

```tsx
import { HtmlEditor } from 'mysnevise'
import 'mysnevise/style.css'

export default function Page() {
  return (
    <HtmlEditor
      licenseKey="YOUR_LICENSE_KEY"
      licenseValidateUrl="https://example.com/api/license/validate"
    />
  )
}
```

---

## استایل‌ها

استایل‌های کامپوننت به‌صورت جداگانه منتشر می‌شوند و **باید** یک‌بار در اپلیکیشن import شوند:

```ts
import 'mysnevise/style.css'
```

اگر استایل را وارد نکنید، ادیتور بدون ظاهر درست رندر می‌شود.

---

## Props

| Prop | نوع | پیش‌فرض | توضیح |
|------|-----|---------|--------|
| `apiKey` | `string` | `ALI-WAS-RIGHT-AND-HE-STILL-IS` | در هدر `X-Html-Editor-Api-Key` هنگام تلمتری لود ارسال می‌شود |
| `licenseKey` | `string` | — | کلید لایسنس؛ همراه با `licenseValidateUrl` به سرور ارسال می‌شود |
| `licenseValidateUrl` | `string` | — | آدرس `POST` اعتبارسنجی. اگر خالی باشد، چک لایسنس انجام نمی‌شود |
| `siteUrl` | `string` | `window.location.origin` | شناسهٔ سایت برای اعتبارسنجی لایسنس |
| `locale` | `EditorLocale` | ذخیره‌شده / `fa` | زبان کنترل‌شدهٔ UI |
| `onLocaleChange` | `(locale) => void` | — | وقتی کاربر زبان را عوض می‌کند |
| `palette` | `ColorPaletteId` | — | پالت رنگ کنترل‌شده (`firoozeh`، `lapis`، `ruby`، `saffron`، `emerald`، `classic`، `custom`) |
| `defaultPalette` | `ColorPaletteId` | `firoozeh` (یا ذخیره‌شده) | پالت اولیه در حالت کنترل‌نشده |
| `onPaletteChange` | `(id) => void` | — | وقتی کاربر پالت را عوض می‌کند |
| `customPalette` | `{ accent: string; gold: string }` | — | رنگ‌های قالب سفارشی کنترل‌شده |
| `defaultCustomPalette` | `{ accent: string; gold: string }` | فیروزه‌ای / طلایی | رنگ اولیهٔ قالب سفارشی |
| `onCustomPaletteChange` | `(colors) => void` | — | وقتی رنگ قالب سفارشی عوض می‌شود |

```ts
import type { HtmlEditorProps } from 'mysnevise'

const props: HtmlEditorProps = {
  apiKey: '...',
  licenseKey: '...',
  licenseValidateUrl: 'https://...',
  siteUrl: 'https://my-site.example',
  locale: 'fa',
  defaultPalette: 'firoozeh',
}
```

---

## کلید API تلمتری

هنگام لود، ادیتور به سرویس تلمتری درخواست می‌زند و کلید API را در **هدر** می‌فرستد (نه داخل body):

```http
POST https://api.usefpour.com/api/m/v1/html-editor/telemetry/load
Content-Type: application/json
X-Html-Editor-Api-Key: ALI-WAS-RIGHT-AND-HE-STILL-IS

{ "siteUrl": "https://your-page.example/" }
```

اگر `apiKey` خالی باشد، همان مقدار پیش‌فرض داخلی استفاده می‌شود.

---

## لایسنس

### رفتار

| وضعیت | نتیجه |
|--------|--------|
| `licenseValidateUrl` خالی / تعریف‌نشده | ادیتور کامل، بدون بررسی لایسنس |
| URL هست ولی `licenseKey` خالی است | حالت رایگان + بنر راهنما |
| اعتبارسنجی موفق | حالت کامل (`full`) |
| شبکه / رد لایسنس / خطای سرور | حالت رایگان (`free`) + بنر |

در حالت رایگان، ادیتور همچنان قابل استفاده است؛ فقط بنر «حالت رایگان» نمایش داده می‌شود. امکانات خیلی بیشتر با **هزینهٔ اندک** از طریق لایسنس فعال می‌شود.

### قرارداد API سرور

درخواست:

```http
POST {licenseValidateUrl}
Content-Type: application/json
Accept: application/json

{
  "licenseKey": "YOUR_KEY",
  "siteUrl": "https://your-site.example"
}
```

پاسخ موفق پیشنهادی:

```json
{ "ok": true }
```

یا:

```json
{ "valid": true }
```

پاسخ رد:

```json
{
  "ok": false,
  "message": "لایسنس منقضی شده است."
}
```

قواعد تشخیص:

- وضعیت HTTP غیر از ۲xx → لایسنس نامعتبر
- اگر بدنه JSON باشد و `ok` یا `valid` صریحاً `false` باشد → رد
- خطای شبکه → حالت رایگان با پیام خطا

### مثال با متغیر محیطی (Vite)

```env
VITE_LICENSE_KEY=your-key
VITE_LICENSE_VALIDATE_URL=https://example.com/api/license/validate
VITE_HTML_EDITOR_API_KEY=your-api-key
```

```tsx
<HtmlEditor
  apiKey={import.meta.env.VITE_HTML_EDITOR_API_KEY}
  licenseKey={import.meta.env.VITE_LICENSE_KEY}
  licenseValidateUrl={import.meta.env.VITE_LICENSE_VALIDATE_URL}
/>
```

---

## محتوای HTML

> **نسخهٔ ۱.۰.۰:** props عمومی برای `value` / `onChange` هنوز در API عمومی نیست. محتوا داخل خود ادیتور نگهداری می‌شود.

### رفتار فعلی

- هنگام بارگذاری، متن نمونهٔ داخلی نمایش داده می‌شود.
- با هر ویرایش بصری، HTML از DOM به state داخلی همگام می‌شود.
- دکمهٔ **«سورس HTML»** در فوتر، حالت ویرایش خام HTML را باز می‌کند.
- خروجی‌های **چاپ**، **Word** و **PDF** از همان HTML فعلی ساخته می‌شوند.

### دریافت HTML از رابط کاربری

1. روی **سورس HTML** کلیک کنید.
2. متن HTML کامل در textarea قابل کپی است.
3. با بازگشت به **ویرایش بصری**، تغییرات سورس اعمال می‌شود.

### برنامه‌ریزی برای نسخهٔ بعدی

```tsx
// Planned — not available in v1.0.0
<HtmlEditor
  value={html}
  defaultValue="<p>محتوای اولیه</p>"
  onChange={(nextHtml) => setHtml(nextHtml)}
/>
```

اگر برای پروژهٔ خودتان همین حالا به `value` / `onChange` نیاز دارید، در Issues یا پشتیبانی درخواست بدهید تا در نسخهٔ بعدی اضافه شود.

---

## قابلیت‌ها

### قالب‌بندی متن

- پررنگ، مورب، زیرخط، خط‌خورده
- زیرنویس / بالانویس
- رنگ متن و هایلایت پس‌زمینه
- حذف قالب‌بندی
- قالب‌کش (Format Painter)

### پاراگراف و ساختار

- پاراگراف، عنوان ۱–۳، بلوک کد (`pre`)
- فاصله خطوط قابل تنظیم
- لیست نقطه‌ای / شماره‌دار
- Todo list
- نقل‌قول، خط افقی، شکست صفحه (برای چاپ)
- افزایش / کاهش تورفتگی
- پانوشت (Footnote) با ارجاع خودکار

### تراز و جهت

- تراز چپ / وسط / راست / تمام‌عرض
- جهت بلوک **RTL** و **LTR** (مناسب فارسی و انگلیسی در یک سند)

### رسانه و پیوند

- لینک با کپشن و URL
- تصویر از URL یا فایل محلی
- تغییر اندازهٔ تصویر با گیره
- منوی راست‌کلیک تصویر: چینش (Square، Tight، پشت/روی متن و …)، تراز، افکت
- ویدئو / صوت از URL
- جدول با تنظیم سطر، ستون، ضخامت و رنگ بردر

### درج سریع

- ایموجی (با جستجو و بارگذاری تدریجی)
- نمادهای یونیکد
- تاریخ / ساعت / تاریخ‌زمان میلادی
- گروه **ابزارهای ایرانی**: تاریخ جلالی، تاریخ و ساعت جلالی، تاریخ جلالی کامل

### نمایش و خروجی

- تم روشن / تیره (فقط ادیتور)
- پالت‌های رنگی از پیش‌تعریف‌شده
- تمام‌صفحه (خروج با `Esc`)
- Word wrap و Spell check
- چاپ
- دانلود Word (`.doc`)
- دانلود PDF

### تاریخچه

- واگرد / ازنو (`Ctrl+Z` / `Ctrl+Y`)

### زبان رابط

- زبان UI از طریق `locale` (پیش‌فرض فارسی، به‌همراه انگلیسی، عربی، چینی و چند زبان دیگر)
- رنگ قالب سفارشی با `customPalette`

---

## تم و پالت رنگ

تم و پالت از داخل نوار ابزار قابل تغییرند و در `localStorage` ذخیره می‌شوند:

| کلید | مقدار |
|------|--------|
| `mysnevise-theme` | `light` یا `dark` |
| `mysnevise-palette` | شناسهٔ پالت |
| `mysnevise-palette-custom` | رنگ اصلی / دوم سفارشی |
| `mysnevise-locale` | شناسهٔ زبان (`fa`، `en`، `ar`، …) |

پالت‌های موجود:

| شناسه | برچسب |
|--------|--------|
| `firoozeh` | فیروزه‌ای (پیش‌فرض) |
| `lapis` | لاجوردی |
| `ruby` | یاقوتی |
| `saffron` | زعفرانی |
| `emerald` | زمردی |
| `classic` | کلاسیک |

---

## نیازمندی‌ها

| مورد | نسخه |
|------|------|
| React | `>= 16.8.0` |
| React DOM | `>= 16.8.0` |
| مرورگر | مدرن با پشتیبانی از `contentEditable` و `fetch` |

وابستگی‌های داخلی پکیج (نیازی به نصب جداگانه نیست):

- `lucide-react` — آیکون‌ها
- `emojibase` / `emojibase-data` — داده‌های ایموجی
- `html2canvas` + `jspdf` — خروجی PDF

---

## TypeScript

پکیج همراه با تایپ‌ها منتشر می‌شود:

```ts
import {
  HtmlEditor,
  type HtmlEditorProps,
  type ColorPaletteId,
  type EditorLocale,
  DEFAULT_HTML_EDITOR_API_KEY,
} from 'mysnevise'
```

ورودها (exports):

| مسیر | توضیح |
|------|--------|
| `mysnevise` | کامپوننت و تایپ‌ها |
| `mysnevise/style.css` | استایل‌های لازم |

پشتیبانی از ESM و CommonJS:

```ts
// ESM
import { HtmlEditor } from 'mysnevise'

// CJS
const { HtmlEditor } = require('mysnevise')
```

---

## نمونه‌های بیشتر

### فقط ادیتور، بدون لایسنس

```tsx
import { HtmlEditor } from 'mysnevise'
import 'mysnevise/style.css'

export function Demo() {
  return (
    <main style={{ maxWidth: 960, margin: '0 auto', padding: 24 }}>
      <HtmlEditor locale="fa" defaultPalette="firoozeh" />
    </main>
  )
}
```

### با لایسنس و `siteUrl` سفارشی

```tsx
<HtmlEditor
  licenseKey={process.env.NEXT_PUBLIC_MYS_LICENSE_KEY}
  licenseValidateUrl="https://license.example.com/validate"
  siteUrl="https://app.example.com"
/>
```

### داخل فرم (تا قبل از پشتیبانی `onChange`)

تا وقتی props محتوا اضافه نشده، برای ذخیرهٔ HTML می‌توانید از حالت **سورس HTML** در UI استفاده کنید، یا منتظر نسخهٔ بعدی با API کنترل‌شده بمانید.

---

## ساخت از سورس

```bash
npm install
npm run build:lib
```

خروجی در پوشهٔ `dist/` قرار می‌گیرد و همان چیزی است که روی npm منتشر می‌شود.

| دستور | کار |
|--------|-----|
| `npm run dev` | دموی توسعه با Vite |
| `npm run build:lib` | بیلد کتابخانه برای انتشار |
| `npm run prepublishOnly` | قبل از publish به‌صورت خودکار `build:lib` را اجرا می‌کند |

---

## نکات مهم

1. **حتماً** `mysnevise/style.css` را import کنید.
2. ادیتور **رایگان** است؛ بدون `licenseValidateUrl` آزاد لود می‌شود. امکانات خیلی بیشتر با **هزینهٔ اندک** لایسنس در دسترس است.
3. خروجی PDF به DOM و canvas وابسته است؛ در SSR مستقیم صدا نزنید (کامپوننت برای کلاینت طراحی شده).
4. ادیتور روی `contentEditable` و `document.execCommand` بنا شده؛ برای سندهای خیلی پیچیده ممکن است HTML تولیدشده بین مرورگرها کمی متفاوت باشد.
5. کلید API تلمتری در هدر `X-Html-Editor-Api-Key` است، نه داخل body.

---

## مجوز

MIT © MYS Components
