"use client";
import { useState } from "react";
import { sections, defaults } from "../../lib/appearance.js";
import { UploadCloud } from "lucide-react";
export function Upload({ change }) {
  const [msg, set] = useState("");
  async function upload(e) {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = "";
    if (file.size > 2097152) return set("حجم تصویر بیشتر از ۲ مگابایت است.");
    set("در حال بارگذاری…");
    try {
      const r = await fetch("/api/admin/upload", {
        method: "POST",
        body: file,
      });
      const data = await r.json();
      if (!r.ok) throw Error(data.error);
      change(data.url);
      set("تصویر بارگذاری شد. تغییرات را ذخیره کنید.");
    } catch (e) {
      set(e.message);
    }
  }
  return (
    <div className="upload-field">
      <label>
        <UploadCloud size={18} /> بارگذاری تصویر عمومی تا ۲ مگابایت
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={upload}
        />
      </label>
      <small role="status">{msg}</small>
    </div>
  );
}
export function Editor({ group, site, setSite, save, busy }) {
  const [title, fields] = sections[group];
  const update = (k, v) => setSite((s) => ({ ...s, [k]: v }));
  return (
    <form className="admin-panel form" onSubmit={save}>
      <h2>{title}</h2>
      <div className="studio-fields">
        {Object.entries(fields).map(([k, [label, , type]]) => {
          const v = site[k],
            control = { value: v, onChange: (e) => update(k, e.target.value) };
          return (
            <div
              key={k}
              className={
                ["links", "area", "image"].includes(type) ? "wide" : ""
              }
            >
              <label>
                {label}
                {type === "mode" ? (
                  <select {...control}>
                    <option value="auto">خودکار در کاتالوگ خالی</option>
                    <option value="off">مخفی</option>
                    <option value="on">نمایش کنار محصولات واقعی</option>
                  </select>
                ) : type === "check" ? (
                  <input
                    type="checkbox"
                    checked={v}
                    onChange={(e) => update(k, e.target.checked)}
                  />
                ) : ["area", "links"].includes(type) ? (
                  <textarea rows={5} {...control} />
                ) : (
                  <input
                    type={type === "color" ? "color" : "text"}
                    dir={
                      ["image", "url", "amount"].includes(type) ? "ltr" : "auto"
                    }
                    {...control}
                  />
                )}
              </label>
              {type === "image" && (
                <div className="media-row">
                  {v && <img alt="" src={v} />}
                  <Upload change={(url) => update(k, url)} />
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="studio-actions">
        <button disabled={busy} className="btn dark">
          ذخیره تنظیمات
        </button>
        <button
          type="button"
          className="btn outline"
          onClick={() =>
            setSite((s) => ({
              ...s,
              ...Object.fromEntries(
                Object.keys(fields).map((k) => [k, defaults[k]]),
              ),
            }))
          }
        >
          بازنشانی این بخش
        </button>
      </div>
    </form>
  );
}
export function Staff({ staff, submit, busy }) {
  const [email, set] = useState("");
  return (
    <section className="admin-panel">
      <h2>دسترسی مدیران</h2>
      <p>
        فقط مالک می‌تواند مدیر اضافه کند. مدیر جدید به محتوای سایت، مشتریان و
        سفارش‌ها دسترسی دارد. ایمیل مالک از هاست تعیین می‌شود.
      </p>
      <form
        className="form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (
            confirm("دسترسی مدیریت برای " + email + " فعال شود؟") &&
            (await submit({ action: "add", email }))
          )
            set("");
        }}
      >
        <label>
          ایمیل مدیر جدید
          <input
            required
            dir="ltr"
            type="email"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <button disabled={busy} className="btn dark">
          اعطای دسترسی
        </button>
      </form>
      {staff.map((v) => (
        <div className="studio-row" key={v}>
          <bdi>{v}</bdi>
          <button
            disabled={busy}
            className="btn outline"
            onClick={() =>
              confirm("دسترسی " + v + " لغو شود؟") &&
              submit({ action: "remove", email: v })
            }
          >
            لغو دسترسی
          </button>
        </div>
      ))}
    </section>
  );
}
const draft = { slug: "", title: "", body: "", active: false };
export function Pages({ pages, submit, busy }) {
  const [page, set] = useState(draft);
  return (
    <section className="admin-panel">
      <h2>صفحه‌های سفارشی</h2>
      <p>
        برای نمایش در منو یا فوتر، مسیر صفحه منتشرشده را در بخش منو وارد کنید.
      </p>
      {pages.map((p) => (
        <div key={p.slug} className="studio-row">
          <button className="btn outline" onClick={() => set(p)}>
            {p.title} · {p.active ? "منتشرشده" : "پیش‌نویس"}
          </button>
          <bdi>/pages/{p.slug}</bdi>
        </div>
      ))}
      <button className="btn outline" onClick={() => set(draft)}>
        صفحه جدید
      </button>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          submit({ action: "page", page });
        }}
      >
        <label>
          عنوان
          <input
            required
            value={page.title}
            onChange={(e) => set({ ...page, title: e.target.value })}
          />
        </label>
        <label>
          شناسه انگلیسی صفحه، تغییر شناسه صفحه جدید می‌سازد
          <input
            dir="ltr"
            required
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            value={page.slug}
            onChange={(e) => set({ ...page, slug: e.target.value })}
          />
        </label>
        <label>
          متن
          <textarea
            required
            rows={10}
            value={page.body}
            onChange={(e) => set({ ...page, body: e.target.value })}
          />
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={page.active}
            onChange={(e) => set({ ...page, active: e.target.checked })}
          />
          انتشار
        </label>
        <button disabled={busy} className="btn dark">
          ذخیره صفحه
        </button>
      </form>
    </section>
  );
}
