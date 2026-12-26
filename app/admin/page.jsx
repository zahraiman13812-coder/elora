"use client";
import { useEffect, useState } from "react";
import { Photos, Dispatch, Readiness } from "./Tools.jsx";
import SizeChartEditor, {
  chartForSave,
} from "../../components/SizeChartEditor.jsx";
import { Editor, Staff, Pages, Upload } from "./Editors.jsx";
import { sections, categoriesFor, defaults } from "../../lib/appearance.js";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Settings,
  Users,
  FileText,
  Boxes,
  SlidersHorizontal,
} from "lucide-react";
import { standardSizes } from "../../lib/categories.js";
import EmailLogin from "../../components/EmailLogin.jsx";
const empty = () => ({
  slug: "",
  name: "",
  category: "کت و مانتو",
  description: "",
  image: "/assets/blazer.webp",
  model_url: "",
  active: false,
  size_chart: [],
  variants: [],
});
const newVariant = () => ({
  size: "",
  color: "",
  sku: "",
  price_toman: "",
  stock: "",
  active: true,
});
const money = (n) => Number(n).toLocaleString("fa-IR") + " تومان";
export default function Admin() {
  const [control, setControl] = useState(null),
    [site, setSite] = useState(defaults),
    [loading, setLoading] = useState(true),
    [search, setSearch] = useState("");
  const [logged, setLogged] = useState(false),
    [products, setProducts] = useState([]),
    [orders, setOrders] = useState([]),
    [form, setForm] = useState(empty),
    [tab, setTab] = useState("overview"),
    [msg, setMsg] = useState(""),
    [busy, setBusy] = useState(false);
  async function api(url, method = "GET", body) {
    const r = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
    const d = await r.json();
    if (!r.ok) throw Error(d.error || "خطا");
    return d;
  }
  async function refresh() {
    try {
      const data = await api("/api/admin/control");
      setControl(data);
      setSite(data.site);
      setLogged(true);
      setMsg("");
      const [p, o] = await Promise.allSettled([
        api("/api/admin/products"),
        api("/api/admin/orders"),
      ]);
      if (p.status === "fulfilled") setProducts(p.value.products);
      if (o.status === "fulfilled") setOrders(o.value.orders);
      if ([p, o].some((x) => x.status === "rejected"))
        setMsg(
          "محصولات یا سفارش‌ها بارگیری نشدند. ساختار پایگاه داده را بررسی کنید.",
        );
    } catch (e) {
      setLogged(false);
      setMsg(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  async function submit(data) {
    setBusy(true);
    setMsg("");
    try {
      const result = await api("/api/admin/control", "POST", data);
      setControl((c) => ({
        ...c,
        ...result,
        ...(data.action === "save" ? { site: data.site } : {}),
        ...(result.page
          ? {
              pages: [
                ...c.pages.filter((p) => p.slug !== result.page.slug),
                result.page,
              ],
            }
          : {}),
      }));
      setMsg("تغییرات ذخیره شد.");
      return true;
    } catch (e) {
      setMsg(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  function field(k, v) {
    setForm((p) => ({ ...p, [k]: v }));
  }
  function vfield(i, k, v) {
    setForm((p) => ({
      ...p,
      variants: p.variants.map((x, j) => (i === j ? { ...x, [k]: v } : x)),
    }));
  }
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      let d = {
        ...form,
        size_chart: chartForSave(form.size_chart),
        variants: form.variants.map((v) => ({
          ...v,
          price_toman: Number(v.price_toman),
          stock: Number(v.stock),
        })),
      };
      await api("/api/admin/products", "POST", d);
      setForm(empty());
      await refresh();
      setMsg("محصول ذخیره شد.");
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function transition(id, status, shipment) {
    let reference;
    if (status === "paid") {
      reference = prompt(
        "فقط پس از بررسی دریافت وجه واقعی، شناسه تراکنش یا رسید را وارد کنید:",
      );
      if (!reference) return;
    }
    if (
      !confirm(
        status === "paid"
          ? "دریافت وجه واقعی این سفارش را تأیید می‌کنید؟"
          : "تغییر وضعیت سفارش را تأیید می‌کنید؟",
      )
    )
      return;
    try {
      await api("/api/admin/orders", "PATCH", {
        id,
        status,
        reference,
        shipment,
      });
      await refresh();
      setMsg(shipment ? "مشخصات مرسوله ذخیره شد." : "وضعیت به‌روز شد.");
    } catch (e) {
      setMsg(e.message);
    }
  }
  if (!logged)
    return (
      <main className="admin-login">
        <span className="signature">ELORA · STUDIO</span>
        <h1>مدیریت الورا</h1>
        {loading ? (
          <p>در حال بررسی…</p>
        ) : (
          <EmailLogin
            onSuccess={async () => {
              await refresh();
            }}
          />
        )}
        <p role="status">{msg}</p>
        <a href="/">بازگشت به فروشگاه</a>
      </main>
    );
  const tabs = [
    ["overview", "نمای کلی", LayoutDashboard],
    ["products", "محصولات", Package],
    ["inventory", "موجودی", Boxes],
    ["orders", "سفارش‌ها", ShoppingBag],
    ["customers", "مشتریان", Users],
    ...Object.entries(sections).map(([id, [label]]) => [
      id,
      label,
      SlidersHorizontal,
    ]),
    ["pages", "صفحه‌های جدید", FileText],
    ...(control.role === "owner" ? [["staff", "مدیران", Settings]] : []),
  ];
  const rows = products
    .flatMap((p) =>
      p.variants.filter((v) => v.active).map((v) => ({ ...v, product: p })),
    )
    .sort((a, b) => a.stock - b.stock);
  const matches = (val) =>
    String(val).toLowerCase().includes(search.trim().toLowerCase());
  const customers = [...new Map(orders.map((o) => [o.phone, o])).values()];
  function go(id) {
    setTab(id);
    setMsg("");
    setSearch("");
    window.scrollTo(0, 0);
  }
  return (
    <main className="admin-shell studio">
      <aside className="studio-side">
        <a href="/" className="studio-brand">
          ELORA <small>STUDIO</small>
        </a>
        <label className="studio-select">
          بخش مدیریت
          <select value={tab} onChange={(e) => go(e.target.value)}>
            {tabs.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <nav aria-label="مدیریت فروشگاه">
          {tabs.map(([id, label, Icon]) => (
            <button
              key={id}
              aria-current={tab === id ? "page" : undefined}
              onClick={() => go(id)}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>
      </aside>
      <div className="studio-body">
        <div className="admin-head">
          <div>
            <small>
              {control.role === "owner" ? "مالک فروشگاه" : "مدیر فروشگاه"}
            </small>
            <h1>{tabs.find((t) => t[0] === tab)?.[1]}</h1>
          </div>
          <div>
            <a
              className="btn outline"
              href="/"
              target="_blank"
              rel="noreferrer"
            >
              مشاهده سایت
            </a>{" "}
            <button
              className="btn outline"
              onClick={async () => {
                try {
                  await api("/api/admin/logout", "POST");
                  location.replace("/admin");
                } catch (e) {
                  setMsg(e.message);
                }
              }}
            >
              خروج
            </button>
          </div>
        </div>
        {msg && (
          <p role="status" className="admin-status">
            {msg}
          </p>
        )}
        {tab === "overview" && (
          <>
            <div className="studio-welcome">
              <span>ELORA / ATELIER</span>
              <h2>مدیریت ویترین الورا</h2>
              <button className="btn light" onClick={() => go("home")}>
                ویرایش ویترین
              </button>
            </div>
            <div className="studio-kpi">
              {[
                [
                  "محصول فعال",
                  products.filter((p) => p.active).length,
                  "products",
                ],
                [
                  "در انتظار بررسی",
                  orders.filter((o) => o.status === "pending").length,
                  "orders",
                ],
                [
                  "تنوع ناموجود",
                  rows.filter((v) => !v.stock).length,
                  "inventory",
                ],
              ].map(([label, n, id]) => (
                <button key={id} onClick={() => go(id)}>
                  <strong>{n.toLocaleString("fa-IR")}</strong>
                  {label}
                </button>
              ))}
            </div>
            <Readiness data={control.readiness} products={products} />
            <section className="admin-panel">
              <h2>آخرین سفارش‌ها</h2>
              {orders.slice(0, 5).map((o) => (
                <div key={o.id} className="studio-row">
                  <span>{o.customer_name}</span>
                  <b>{money(o.total_toman)}</b>
                </div>
              ))}
              {!orders.length && <p>هنوز سفارشی ثبت نشده است.</p>}
            </section>
          </>
        )}
        {Object.hasOwn(sections, tab) && (
          <Editor
            group={tab}
            site={site}
            setSite={setSite}
            busy={busy}
            save={(e) => {
              e.preventDefault();
              submit({ action: "save", revision: control.revision, site });
            }}
          />
        )}
        {tab === "staff" && control.role === "owner" && (
          <Staff staff={control.staff} busy={busy} submit={submit} />
        )}
        {tab === "pages" && (
          <Pages pages={control.pages} busy={busy} submit={submit} />
        )}
        {["products", "inventory", "orders", "customers"].includes(tab) && (
          <input
            className="studio-search"
            type="search"
            aria-label="جستجو"
            placeholder="جستجو در این بخش…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        )}
        {tab === "inventory" && (
          <section className="admin-panel">
            <h2>موجودی به ترتیب کمترین</h2>
            {rows
              .filter((v) => matches([v.product.name, v.sku, v.size, v.color]))
              .map((v) => (
                <div className="studio-row" key={v.id}>
                  <span>
                    {v.product.name} · {v.size} · {v.color} · {v.sku}
                  </span>
                  <b>{v.stock} عدد</b>
                  <button
                    className="btn outline"
                    onClick={() => {
                      setForm({ ...v.product });
                      go("products");
                    }}
                  >
                    ویرایش
                  </button>
                </div>
              ))}
            {!rows.length && <p>هنوز تنوع فعالی ثبت نشده است.</p>}
          </section>
        )}
        {tab === "customers" && (
          <section className="admin-panel">
            <h2>خریداران ۱۰۰ سفارش اخیر</h2>
            {customers
              .filter((o) => matches([o.phone, o.customer_name]))
              .map((o) => (
                <div className="studio-row" key={o.phone}>
                  <span>{o.customer_name}</span>
                  <bdi>{o.phone}</bdi>
                  <button
                    className="btn outline"
                    onClick={() => {
                      go("orders");
                      setSearch(o.phone);
                    }}
                  >
                    سفارش‌ها
                  </button>
                </div>
              ))}
            {!customers.length && <p>هنوز خریداری ثبت نشده است.</p>}
          </section>
        )}
        {tab === "products" && (
          <div className="admin-grid">
            <section className="admin-panel">
              <h2>محصولات</h2>
              <button
                className="btn dark block"
                onClick={() =>
                  setForm({
                    ...empty(),
                    category: categoriesFor(site, products)[0] || "",
                  })
                }
              >
                افزودن محصول جدید
              </button>
              <div className="admin-list">
                {products
                  .filter((p) => matches([p.name, p.slug, p.category]))
                  .map((p) => (
                    <button key={p.id} onClick={() => setForm({ ...p })}>
                      <img src={p.image} alt="" />
                      <span>
                        {p.name}
                        <small>
                          {p.active ? "فعال" : "پیش‌نویس"} · {p.variants.length}{" "}
                          تنوع
                        </small>
                      </span>
                    </button>
                  ))}
              </div>
              {!products.length && <p>هنوز محصولی ثبت نشده است.</p>}
            </section>
            <section className="admin-panel">
              <h2>{form.id ? "ویرایش محصول" : "محصول جدید"}</h2>
              <form className="form" onSubmit={save}>
                <label>
                  نام محصول
                  <input
                    required
                    value={form.name}
                    onChange={(e) => field("name", e.target.value)}
                  />
                </label>
                <label>
                  شناسه URL انگلیسی
                  <input
                    required
                    dir="ltr"
                    pattern="[a-z0-9]+(-[a-z0-9]+)*"
                    value={form.slug}
                    onChange={(e) => field("slug", e.target.value)}
                    placeholder="classic-coat"
                  />
                </label>
                <label>
                  دسته‌بندی
                  <input
                    required
                    list="category-options"
                    value={form.category}
                    onChange={(e) => field("category", e.target.value)}
                  />
                </label>
                <datalist id="category-options">
                  {categoriesFor(site, products).map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
                <label>
                  توضیحات
                  <textarea
                    value={form.description}
                    onChange={(e) => field("description", e.target.value)}
                  />
                </label>
                <label>
                  آدرس عکس واقعی (HTTPS یا مسیر assets)
                  <input
                    dir="ltr"
                    required
                    value={form.image}
                    onChange={(e) => field("image", e.target.value)}
                  />
                </label>
                <Upload change={(url) => field("image", url)} />
                <Photos key={form.id || "new"} form={form} field={field} />
                <label>
                  آدرس مدل سه‌بعدی واقعی GLB (اختیاری)
                  <input
                    dir="ltr"
                    value={form.model_url || ""}
                    onChange={(e) => field("model_url", e.target.value)}
                    placeholder="/assets/product.glb"
                  />
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(e) => field("active", e.target.checked)}
                  />{" "}
                  نمایش در فروشگاه
                </label>
                <h3>سایز، رنگ، قیمت و موجودی</h3>
                <datalist id="size-options">
                  {standardSizes.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
                {form.variants.map((v, i) => (
                  <div className="variant-editor" key={v.id || i}>
                    <label>
                      سایز
                      <input
                        required
                        list="size-options"
                        value={v.size}
                        onChange={(e) => vfield(i, "size", e.target.value)}
                      />
                    </label>
                    <label>
                      رنگ
                      <input
                        required
                        value={v.color}
                        onChange={(e) => vfield(i, "color", e.target.value)}
                      />
                    </label>
                    <label>
                      شناسه SKU
                      <input
                        required
                        value={v.sku}
                        onChange={(e) => vfield(i, "sku", e.target.value)}
                      />
                    </label>
                    <label>
                      قیمت (تومان)
                      <input
                        required
                        type="number"
                        min="1"
                        value={v.price_toman}
                        onChange={(e) =>
                          vfield(i, "price_toman", e.target.value)
                        }
                      />
                    </label>
                    <label>
                      موجودی
                      <input
                        required
                        type="number"
                        min="0"
                        max="100000"
                        value={v.stock}
                        onChange={(e) => vfield(i, "stock", e.target.value)}
                      />
                    </label>
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={v.active}
                        onChange={(e) => vfield(i, "active", e.target.checked)}
                      />{" "}
                      فعال
                    </label>
                    <button
                      type="button"
                      className="btn outline"
                      onClick={() =>
                        field(
                          "variants",
                          form.variants.filter((_, j) => j !== i),
                        )
                      }
                    >
                      حذف تنوع از فهرست
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="btn outline"
                  onClick={() =>
                    field("variants", [...form.variants, newVariant()])
                  }
                >
                  افزودن تنوع
                </button>
                <SizeChartEditor
                  rows={form.size_chart || []}
                  variants={form.variants}
                  onChange={(v) => field("size_chart", v)}
                />
                <button className="btn dark" disabled={busy}>
                  {busy ? "در حال ذخیره…" : "ذخیره محصول"}
                </button>
              </form>
            </section>
          </div>
        )}
        {tab === "orders" && (
          <section className="admin-panel">
            <h2>سفارش‌ها</h2>
            {orders.length ? (
              orders
                .filter((o) =>
                  matches([o.phone, o.id, o.customer_name, o.shipment?.code]),
                )
                .map((o) => (
                  <article className="order-card" key={o.id}>
                    <p dir="ltr">{o.id}</p>
                    <h3>
                      {o.customer_name} · {money(o.total_toman)}
                    </h3>
                    <p>
                      تلفن: {o.phone} | کد پستی: {o.postal_code}
                    </p>
                    <p>{o.address}</p>
                    <p>
                      وضعیت:{" "}
                      {
                        {
                          pending: "در انتظار",
                          confirmed: "تأیید شده",
                          cancelled: "لغو شده",
                          shipped: "ارسال شده",
                        }[o.status]
                      }{" "}
                      · پرداخت:{" "}
                      {o.payment_status === "paid"
                        ? "تأیید شده"
                        : "پرداخت نشده"}
                    </p>
                    {o.payment_method === "bluepal" && (
                      <p>
                        بلوپال · {o.attempt_status || "بدون تراکنش"}{" "}
                        {o.bluepal_track_id && (
                          <code dir="ltr">{o.bluepal_track_id}</code>
                        )}
                      </p>
                    )}
                    {o.items?.map((i) => (
                      <p key={i.variant_id}>
                        {i.product_name} · {i.size} · {i.color} · {i.quantity}
                      </p>
                    ))}
                    {o.status === "pending" && (
                      <button
                        className="btn dark"
                        onClick={() => transition(o.id, "confirmed")}
                      >
                        تأیید سفارش
                      </button>
                    )}
                    {["pending", "confirmed"].includes(o.status) &&
                      o.payment_status === "unpaid" &&
                      !o.attempt_status && (
                        <button
                          className="btn outline"
                          onClick={() => transition(o.id, "cancelled")}
                        >
                          لغو و بازگشت موجودی
                        </button>
                      )}
                    {o.payment_method === "offline" &&
                      o.status === "confirmed" &&
                      o.payment_status === "unpaid" && (
                        <button
                          className="btn dark"
                          onClick={() => transition(o.id, "paid")}
                        >
                          ثبت دریافت وجه آفلاین
                        </button>
                      )}
                    {["confirmed", "shipped"].includes(o.status) &&
                      o.payment_status === "paid" && (
                        <Dispatch order={o} transition={transition} />
                      )}
                  </article>
                ))
            ) : (
              <p>هنوز سفارشی ثبت نشده است.</p>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
