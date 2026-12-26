"use client";
import { useState } from "react";
import { Upload } from "./Editors.jsx";
import { CheckCircle2, AlertCircle } from "lucide-react";

export function Photos({ form, field }) {
  const photos = form.gallery || [];
  const [url, set] = useState("");
  function add(src) {
    if (
      src &&
      src !== form.image &&
      !photos.includes(src) &&
      photos.length < 8
    ) {
      field("gallery", [...photos, src]);
      set("");
    }
  }
  return (
    <fieldset className="gallery-edit">
      <legend>گالری محصول · تا ۸ عکس تکمیلی</legend>
      {photos.map((src, i) => (
        <div className="studio-row" key={src}>
          <img alt={"تصویر " + (i + 1)} src={src} />
          <button
            type="button"
            className="btn outline"
            disabled={!i}
            onClick={() => {
              const list = [...photos];
              [list[i], list[i - 1]] = [list[i - 1], list[i]];
              field("gallery", list);
            }}
          >
            یک ردیف بالاتر
          </button>
          <button
            type="button"
            className="btn outline"
            onClick={() =>
              field(
                "gallery",
                photos.filter((v) => v !== src),
              )
            }
          >
            حذف
          </button>
        </div>
      ))}
      {photos.length < 8 && (
        <>
          <Upload change={add} />
          <label>
            یا نشانی عکس تکمیلی
            <input
              value={url}
              dir="ltr"
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <button
            className="btn outline"
            type="button"
            disabled={
              !url.trim() ||
              photos.includes(url.trim()) ||
              form.image === url.trim()
            }
            onClick={() => add(url.trim())}
          >
            افزودن به گالری
          </button>
        </>
      )}
    </fieldset>
  );
}

export function Dispatch({ order, transition }) {
  const [saving, set] = useState(false);
  const sent = order.status === "shipped";
  return (
    <form
      className="form dispatch"
      onSubmit={async (e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const carrier = data.get("carrier").trim(),
          code = data.get("code").trim();
        set(true);
        try {
          await transition(
            order.id,
            "shipped",
            code ? { carrier, code } : undefined,
          );
        } finally {
          set(false);
        }
      }}
    >
      <h3>{sent ? "مشخصات مرسوله" : "ارسال سفارش"}</h3>
      <label>
        روش یا شرکت ارسال
        <input
          required
          minLength={2}
          name="carrier"
          maxLength={60}
          defaultValue={order.shipment?.carrier || ""}
        />
      </label>
      <label>
        کد رهگیری
        <input
          required
          dir="ltr"
          name="code"
          pattern="[0-9۰-۹٠-٩a-zA-Z\-]{4,60}"
          title="۴ تا ۶۰ حرف انگلیسی، رقم یا خط تیره"
          defaultValue={order.shipment?.code || ""}
        />
      </label>
      <div className="studio-actions">
        <button disabled={saving} className="btn dark">
          {sent ? "ذخیره رهگیری" : "ثبت ارسال و رهگیری"}
        </button>
        {!sent && (
          <button
            disabled={saving}
            type="button"
            className="btn outline"
            onClick={() => transition(order.id, "shipped")}
          >
            ارسال بدون کد
          </button>
        )}
      </div>
    </form>
  );
}

export function Readiness({ data, products }) {
  if (!data) return null;
  const checks = [
    [
      "ورود ایمیلی",
      data.emailReady && !data.testSender,
      !data.emailReady
        ? "تنظیمات ناقص است"
        : data.testSender
          ? "آزمایشی، فقط ایمیل مالک Resend"
          : "فرستنده اختصاصی تنظیم شده",
    ],
    [
      "پرداخت",
      !data.offline && data.paymentConfigured,
      data.offline
        ? "پرداخت آفلاین"
        : data.paymentConfigured
          ? "اطلاعات بلوپال ثبت شده"
          : "اطلاعات درگاه یا آدرس سایت ناقص است",
    ],
    [
      "ارسال",
      data.shipping !== null,
      data.shipping === null
        ? "هزینه مشخص نشده"
        : data.shipping.toLocaleString("fa-IR") + " تومان",
    ],
    [
      "ثبت سفارش",
      data.enabled,
      data.enabled
        ? "فعال"
        : data.ordersOn
          ? "متوقف یا تنظیمات ناقص"
          : "در هاست غیرفعال است",
    ],
    [
      "کاتالوگ",
      products.some(
        (p) => p.active && p.variants.some((v) => v.active && v.stock > 0),
      ),
      "محصول فعال با موجودی قابل خرید",
    ],
  ];
  return (
    <section className="admin-panel readiness">
      <h2>وضعیت فروشگاه</h2>
      <p>
        بر اساس تنظیمات ذخیره‌شده است. تحویل ایمیل و تراکنش بانکی واقعی باید
        جداگانه تست شوند.
      </p>
      {checks.map(([name, ok, info]) => (
        <div key={name} className="studio-row">
          <b>{name}</b>
          <span data-ready={ok}>
            {ok ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
            {name === "کاتالوگ" && !ok ? "محصول موجود پیدا نشد" : info}
          </span>
        </div>
      ))}
    </section>
  );
}
