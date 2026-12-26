import { categoryNames } from "./categories.js";
export const sections = {
  brand: [
    "هویت و رنگ‌ها",
    {
      name: ["نام برند", "ELORA"],
      mark: ["مونوگرام", "E"],
      logo: ["لوگوی تصویری", "", "image"],
      caption: ["زیرنویس لوگو", "WOMEN’S FASHION"],
      cream: ["پس‌زمینه", "#f8f3e9", "color"],
      cream2: ["پس‌زمینه دوم", "#ede2d1", "color"],
      coffee: ["رنگ اصلی", "#654b38", "color"],
      ink: ["متن", "#30251e", "color"],
      muted: ["متن فرعی", "#735f51", "color"],
      line: ["خطوط", "#d9c9b5", "color"],
    },
  ],
  home: [
    "ویترین و خانه",
    {
      signature: ["عنوان انگلیسی", "ELORA ATELIER"],
      headline: ["تیتر بالا", "استایلِ تو،"],
      headline2: ["تیتر پایین", "امضای الورا"],
      intro: ["توضیح", "کالکشن زنانه را با چرخاندن ویترین ببین."],
      cta: ["دکمه", "ورود به فروشگاه"],
      background: ["تصویر پس‌زمینه", "/assets/showroom.webp", "image"],
      showroom: ["عنوان بوتیک سه‌بعدی", "بوتیک سه‌بعدی"],
      roomImage: ["تصویر بوتیک", "/assets/showroom.webp", "image"],
      featured: [
        "شناسه‌های URL ویترین به ترتیب، هر خط یک محصول (خالی یعنی خودکار)",
        "",
        "area",
      ],
      sampleMode: ["محصولات نمایشی", "auto", "mode"],
    },
  ],
  nav: [
    "منو و فوتر",
    {
      banner: ["نوار بالای سایت", "ELORA · بوتیک پوشاک زنانه"],
      channel: ["عنوان لینک بله", "کانال الورا در بله"],
      menu: [
        "منو به ترتیب، هر خط عنوان | مسیر",
        "خانه | /\nفروشگاه | /shop\nبوتیک سه‌بعدی | /showroom\nدرباره ما | /about\nتماس | /contact",
        "links",
      ],
      bottom: [
        "چهار عنوان موبایل به ترتیب",
        "خانه\nفروشگاه\nعلاقه‌مندی‌ها\nحساب کاربری",
        "area",
      ],
      footer: [
        "لینک‌های فوتر، هر خط عنوان | مسیر",
        "فروشگاه | /shop\nبوتیک سه‌بعدی | /showroom\nدرباره ما | /about\nتماس | /contact",
        "links",
      ],
      footnote: ["متن فوتر", "© ELORA", "area"],
    },
  ],
  shop: [
    "کاتالوگ و دسته‌ها",
    {
      shopTitle: ["عنوان فروشگاه", "فروشگاه الورا"],
      shopIntro: ["زیرعنوان", "کالکشن پوشاک زنانه"],
      categories: [
        "دسته‌های منو، هر خط یک دسته. دسته‌های دارای محصول هم نمایش داده می‌شوند.",
        categoryNames.join("\n"),
        "area",
      ],
      sizeNote: ["توضیح راهنمای سایز", "", "area"],
      productNote: ["متن مشترک صفحات محصول", "", "area"],
    },
  ],
  story: [
    "درباره ما",
    {
      storyImage: ["تصویر", "/assets/hero-wide.webp", "image"],
      storyLabel: ["عنوان انگلیسی", "Our story"],
      storyTitle: ["تیتر", "الورا، زیبایی فراتر از زمان."],
      storySub: ["عنوان داستان", "سادگی، ظرافت، ماندگاری."],
      story: [
        "متن داستان",
        "الورا، بوتیکی برای کشف استایل زنانه با پالت طبیعی و نگاه کلاسیک. در دنیای الورا، پوشاک به شکلی مرتب و با توجه به جزئیات نمایش داده می‌شود تا انتخاب مدل، رنگ و سایز آسان باشد.",
        "area",
      ],
      storyButton: ["دکمه", "کشف کالکشن"],
    },
  ],
  contact: [
    "تماس و پشتیبانی",
    {
      contactTitle: ["عنوان", "ارتباط با الورا"],
      contactSub: ["زیرعنوان", "با ما در ارتباط باش."],
      contactText: [
        "توضیحات",
        "برای پرسش درباره محصولات، سفارش‌ها و پشتیبانی، از کانال رسمی الورا در بله استفاده کنید.",
        "area",
      ],
      contactImage: ["تصویر", "/assets/showroom.webp", "image"],
      bale: ["نشانی بله", "https://ble.ir/arzansariemahsaelora", "url"],
      details: ["تلفن، نشانی و ساعات پاسخ‌گویی", "", "area"],
    },
  ],
  checkout: [
    "خرید و ارسال",
    {
      cartTitle: ["سبد", "سبد خرید"],
      checkoutTitle: ["تسویه", "تکمیل سفارش"],
      shipping: [
        "هزینه ثابت ارسال به تومان، خالی یعنی مقدار هاست",
        "",
        "amount",
      ],
      paused: ["توقف سفارش جدید", false, "check"],
      policy: ["شرایط ارسال و مرجوعی", "", "area"],
      paymentTitle: ["نتیجه پرداخت", "نتیجه پرداخت"],
    },
  ],
  account: [
    "ورود و حساب",
    {
      loginTitle: ["عنوان ورود", "ورود به الورا"],
      loginText: ["توضیح ورود", "کد یک‌بارمصرف به ایمیل شما ارسال می‌شود."],
      accountTitle: ["عنوان حساب", "حساب کاربری من"],
      favoriteTitle: ["علاقه‌مندی", "علاقه‌مندی‌ها"],
    },
  ],
  seo: [
    "سئو",
    {
      title: ["عنوان مرورگر", "ELORA | فروشگاه پوشاک زنانه"],
      description: [
        "توضیحات سایت",
        "الورا، کالکشن پوشاک زنانه و استایل کلاسیک",
        "area",
      ],
    },
  ],
};
export const fields = Object.assign(
  {},
  ...Object.values(sections).map((x) => x[1]),
);
export const defaults = Object.fromEntries(
  Object.entries(fields).map(([k, v]) => [k, v[1]]),
);
export const lines = (s) =>
  s
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
export const links = (s) =>
  lines(s).map((l) => l.split("|").map((v) => v.trim()));
export const categoriesFor = (s, items) => [
  ...new Set([
    ...lines(s.categories),
    ...items.map((p) => p.category).filter(Boolean),
  ]),
];
export function featuredItems(s, items) {
  const picks = lines(s.featured)
    .map((slug) => items.find((p) => p.slug === slug))
    .filter(Boolean);
  return [...new Set(picks.length ? picks : items)].slice(0, 8);
}
