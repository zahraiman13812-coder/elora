"use client";
import { useState, useEffect, useMemo, useRef } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import EmailLogin, { api } from "./EmailLogin.jsx";
import Atelier from "./Atelier.jsx";
import { samples } from "../lib/samples.js";
import Account from "./Account.jsx";
import SizeGuide from "./SizeGuide.jsx";
import { useSite } from "./Theme.jsx";
import {
  categoriesFor,
  featuredItems,
  lines,
  links,
} from "../lib/appearance.js";
import { useRouter } from "next/navigation";
import {
  Search,
  ShoppingBag,
  Heart,
  Menu,
  X,
  Plus,
  Minus,
  ArrowLeft,
  ChevronLeft,
  Box,
  Mail,
  ArrowDown,
  Check,
  Rotate3D,
  UserRound,
  House,
  Store as StoreIcon,
  SlidersHorizontal,
} from "lucide-react";
const ModelViewer = dynamic(() => import("./ModelViewer.jsx"), {
  ssr: false,
  loading: () => <p className="empty">در حال بارگذاری مدل سه‌بعدی…</p>,
});
const Scene = dynamic(() => import("./Scene.jsx"), {
  ssr: false,
  loading: () => (
    <div className="scene-loading">در حال بارگذاری ویترین سه‌بعدی…</div>
  ),
});
const money = (n) => Number(n).toLocaleString("fa-IR") + " تومان";
const normalize = (s) => s.replace(/ي/g, "ی").replace(/ك/g, "ک").toLowerCase();
const mobileLinks = [
  { label: "خانه", href: "/", icon: House, views: ["home"] },
  {
    label: "فروشگاه",
    href: "/shop",
    icon: StoreIcon,
    views: ["shop", "product", "showroom", "cart", "checkout"],
  },
  {
    label: "علاقه‌مندی‌ها",
    href: "/favorites",
    icon: Heart,
    views: ["favorites"],
  },
  {
    label: "حساب کاربری",
    href: "/account",
    icon: UserRound,
    views: ["account", "login", "payment-result"],
  },
];
const productHref = (p) => "/product/" + encodeURIComponent(p.slug);
function tilt(e) {
  if (
    !matchMedia("(hover:hover) and (prefers-reduced-motion:no-preference)")
      .matches
  )
    return;
  const r = e.currentTarget.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - 0.5,
    y = (e.clientY - r.top) / r.height - 0.5;
  e.currentTarget.style.setProperty("--tilt-x", -y * 10 + "deg");
  e.currentTarget.style.setProperty("--tilt-y", x * 10 + "deg");
  e.currentTarget.style.setProperty("--mx", x * 12 + "px");
  e.currentTarget.style.setProperty("--my", y * 12 + "px");
}
function resetTilt(e) {
  for (const [k, v] of [
    ["--tilt-x", "0deg"],
    ["--tilt-y", "0deg"],
    ["--mx", "0px"],
    ["--my", "0px"],
  ])
    e.currentTarget.style.setProperty(k, v);
}
function PageTitle({ title, english, children }) {
  return (
    <div className="page-title">
      <div className="breadcrumbs">
        <Link href="/">خانه</Link>
        <ChevronLeft size={14} />
        <span>{title}</span>
      </div>
      <div className="heading">
        <h1>{title}</h1>
        {english && <span className="editorial">{english}</span>}
      </div>
      {children}
    </div>
  );
}
export default function Store({
  page,
  view = "home",
  slug,
  initialCategory = "همه",
  initialQuery = "",
  loginNext = "/account",
}) {
  const site = useSite(),
    navs = links(site.menu);
  const brand = (
    <>
      {site.logo ? (
        <img className="store-logo" src={site.logo} alt={site.name} />
      ) : (
        <span className="mark">{site.mark}</span>
      )}
      <span className="wordmark">
        {site.name}
        <small>{site.caption}</small>
      </span>
    </>
  );
  const router = useRouter();
  const [products, setProducts] = useState([]),
    [demo, setDemo] = useState(false),
    [cfg, setCfg] = useState({ enabled: false, shipping: null }),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [category, setCategory] = useState(initialCategory),
    [query, setQuery] = useState(initialQuery),
    [sort, setSort] = useState("new"),
    [variant, setVariant] = useState(""),
    [menu, setMenu] = useState(false),
    [cart, setCart] = useState([]),
    [saved, setSaved] = useState([]),
    [ready, setReady] = useState(false),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [receipt, setReceipt] = useState(null);
  const [customer, setCustomer] = useState(undefined);
  const [sizeFilter, setSizeFilter] = useState(""),
    [colorFilter, setColorFilter] = useState(""),
    [stockOnly, setStockOnly] = useState(false);
  useEffect(() => {
    if (view === "checkout")
      api("/api/auth/session")
        .then((d) => setCustomer(d.customer))
        .catch(() => setCustomer(null));
  }, [view]);
  const checkoutKey = useRef(null);
  const dialog = useRef(null);
  async function load() {
    setLoading(true);
    setError("");
    try {
      let r = await fetch("/api/catalog", { cache: "no-store" });
      let d = await r.json();
      if (!r.ok) throw Error(d.error);
      setProducts(d.products);
      setDemo(d.demo);
      setCfg(d.config);
    } catch (e) {
      setError(e.message || "خطا در دریافت محصولات");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
    try {
      const c = JSON.parse(localStorage.getItem("elora-cart-v2") || "[]");
      if (Array.isArray(c))
        setCart(
          c.filter(
            (x) =>
              typeof x.id === "string" &&
              Number.isInteger(x.quantity) &&
              x.quantity > 0 &&
              x.quantity <= 20,
          ),
        );
      const s = JSON.parse(localStorage.getItem("elora-favs-v2") || "[]");
      if (Array.isArray(s)) setSaved(s.filter((x) => typeof x === "string"));
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    setCategory(initialCategory);
    setQuery(initialQuery);
  }, [initialCategory, initialQuery]);
  useEffect(() => {
    if (menu) {
      if (!dialog.current?.open) dialog.current?.showModal();
    } else dialog.current?.close();
  }, [menu]);
  const allVariants = useMemo(
    () =>
      new Map(
        products.flatMap((p) =>
          p.variants.map((v) => [v.id, { ...v, product: p }]),
        ),
      ),
    [products],
  );
  const items = cart.map((c) => ({ ...c, v: allVariants.get(c.id) }));
  const subtotal = items.reduce(
    (s, x) => s + (x.v?.price_toman || 0) * x.quantity,
    0,
  );
  const unavailable = items.some((x) => !x.v || x.v.stock < x.quantity);
  const filtered = useMemo(() => {
    let a = products.filter(
      (p) =>
        (category === "همه" || p.category === category) &&
        normalize(p.name + " " + p.category + " " + p.description).includes(
          normalize(query),
        ) &&
        (!(sizeFilter || colorFilter || stockOnly) ||
          p.variants.some(
            (v) =>
              (!sizeFilter || v.size === sizeFilter) &&
              (!colorFilter || v.color === colorFilter) &&
              (!stockOnly || v.stock > 0),
          )),
    );
    if (sort === "cheap")
      a.sort(
        (x, y) =>
          (x.variants.length
            ? Math.min(...x.variants.map((v) => v.price_toman))
            : Infinity) -
          (y.variants.length
            ? Math.min(...y.variants.map((v) => v.price_toman))
            : Infinity),
      );
    if (sort === "expensive")
      a.sort(
        (x, y) =>
          (y.variants.length
            ? Math.min(...y.variants.map((v) => v.price_toman))
            : 0) -
          (x.variants.length
            ? Math.min(...x.variants.map((v) => v.price_toman))
            : 0),
      );
    return a;
  }, [products, category, query, sort, sizeFilter, colorFilter, stockOnly]);
  const categories = ["همه", ...categoriesFor(site, products)];
  const filterVariants = products
    .filter((p) => category === "همه" || p.category === category)
    .flatMap((p) => p.variants);
  const sizes = [...new Set(filterVariants.map((v) => v.size))],
    colors = [...new Set(filterVariants.map((v) => v.color))];
  function chooseCategory(c) {
    setCategory(c);
    setSizeFilter("");
    setColorFilter("");
  }
  function clearFilters() {
    chooseCategory("همه");
    setQuery("");
    setStockOnly(false);
    setSort("new");
  }
  const selected = products.find((p) => p.slug === slug);
  useEffect(() => {
    setVariant(selected?.variants.find((v) => v.stock > 0)?.id || "");
    setMessage("");
  }, [selected?.id]);
  const selectedVariant = selected?.variants.find((v) => v.id === variant);
  function persistCart(next) {
    setCart(next);
    try {
      localStorage.setItem("elora-cart-v2", JSON.stringify(next));
    } catch {}
    checkoutKey.current = null;
  }
  function favorite(id) {
    const next = saved.includes(id)
      ? saved.filter((x) => x !== id)
      : [...saved, id];
    setSaved(next);
    try {
      localStorage.setItem("elora-favs-v2", JSON.stringify(next));
    } catch {}
  }
  function add() {
    const v = selectedVariant;
    if (!v || v.stock <= 0) return;
    const q = cart.find((x) => x.id === v.id)?.quantity || 0;
    if (q >= Math.min(v.stock, 20)) {
      setMessage("حداکثر موجودی قابل خرید انتخاب شده است.");
      return;
    }
    persistCart(
      q
        ? cart.map((x) =>
            x.id === v.id ? { ...x, quantity: x.quantity + 1 } : x,
          )
        : [...cart, { id: v.id, quantity: 1 }],
    );
    router.push("/cart");
  }
  function change(id, delta) {
    persistCart(
      cart
        .map((x) =>
          x.id === id
            ? {
                ...x,
                quantity: Math.min(
                  Math.max(0, x.quantity + delta),
                  allVariants.get(id)?.stock || 20,
                  20,
                ),
              }
            : x,
        )
        .filter((x) => x.quantity > 0),
    );
  }
  async function checkout(e) {
    e.preventDefault();
    if (busy || unavailable || !cfg.enabled || !items.length) return;
    setBusy(true);
    setMessage("");
    const f = new FormData(e.currentTarget);
    checkoutKey.current ??= crypto.randomUUID();
    try {
      const r = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: checkoutKey.current,
          name: f.get("name"),
          phone: f.get("phone"),
          postal: f.get("postal"),
          address: f.get("address"),
          items: items.map((x) => ({
            id: x.id,
            quantity: x.quantity,
            expectedPrice: x.v.price_toman,
          })),
        }),
      });
      const d = await r.json();
      if (!r.ok) {
        if (r.status === 409) {
          await load();
          checkoutKey.current = null;
        }
        throw Error(d.error);
      }
      setReceipt(d);
      persistCart([]);
      if (d.paymentMethod === "bluepal") {
        const p = await api("/api/payments/start", { id: d.id });
        window.location.assign(p.url);
      }
    } catch (e) {
      setMessage(e.message || "خطا در ثبت سفارش");
    } finally {
      setBusy(false);
    }
  }
  function card(p) {
    const price = p.variants.length
      ? Math.min(...p.variants.map((v) => v.price_toman))
      : null;
    return (
      <article
        className="product-card tilt-card"
        key={p.id}
        onPointerMove={tilt}
        onPointerLeave={resetTilt}
      >
        <div className="product-photo">
          <Link
            className="photo-open"
            href={productHref(p)}
            aria-label={"مشاهده " + p.name}
          >
            <img src={p.image} alt={p.name} loading="lazy" />
          </Link>
          <button
            className={"favorite " + (saved.includes(p.id) ? "on" : "")}
            aria-label={"علاقه‌مندی " + p.name}
            aria-pressed={saved.includes(p.id)}
            onClick={() => favorite(p.id)}
          >
            <Heart size={20} />
          </button>
          {p.sample && <span className="sample-label">نمونه تصویری</span>}
        </div>
        <div className="product-line">
          <Link href={productHref(p)}>{p.name}</Link>
          <Link
            className="add-small"
            href={productHref(p)}
            aria-label={"جزئیات " + p.name}
          >
            <Plus size={19} />
          </Link>
        </div>
        <div className="product-price">
          {price ? money(price) : "هنوز برای فروش عرضه نشده"}
          {price && p.variants.length > 1 && <small> قیمت پایه</small>}
        </div>
      </article>
    );
  }
  const notice = demo && (
    <p className="notice">
      نسخه نمایشی · تصاویر نمونه هستند؛ قیمت و موجودی واقعی هنوز وارد نشده است.
    </p>
  );
  const failed = error && (
    <div className="notice" role="alert">
      {error}
      <button onClick={load}>تلاش مجدد</button>
    </div>
  );
  function totals(showShipping = false) {
    return (
      <>
        <div className="total">
          <span>جمع محصولات</span>
          <strong>{money(subtotal)}</strong>
        </div>
        {showShipping && cfg.shipping !== null && (
          <>
            <div className="total">
              <span>ارسال</span>
              <strong>{money(cfg.shipping)}</strong>
            </div>
            <div className="total">
              <span>مبلغ کل</span>
              <strong>{money(subtotal + cfg.shipping)}</strong>
            </div>
          </>
        )}
      </>
    );
  }
  return (
    <div className="store-shell">
      <header className="header">
        {site.banner && (
          <div className="topline">
            <span>{site.banner}</span>
            <a href={site.bale} target="_blank" rel="noreferrer">
              {site.channel}
            </a>
          </div>
        )}
        <div className="nav">
          <Link href="/" className="brand" aria-label="الورا">
            {brand}
          </Link>
          <nav aria-label="ناوبری اصلی">
            {navs.map(([n, h]) => (
              <Link
                className={
                  (view === "home" && h === "/") || h === "/" + view
                    ? "current"
                    : ""
                }
                aria-current={
                  (view === "home" && h === "/") || h === "/" + view
                    ? "page"
                    : undefined
                }
                href={h}
                key={h}
              >
                {n}
              </Link>
            ))}
          </nav>
          <div className="nav-icons">
            <Link href="/shop#search" aria-label="جستجو">
              <Search />
            </Link>
            <Link
              className="desktop-quick-link"
              href="/account"
              aria-label="حساب کاربری"
            >
              <UserRound />
            </Link>
            <Link
              className="desktop-quick-link"
              href="/favorites"
              aria-label="علاقه‌مندی"
            >
              <Heart />
              {saved.length > 0 && <i>{saved.length}</i>}
            </Link>
            <Link href="/cart" aria-label="سبد خرید">
              <ShoppingBag />
              {cart.length > 0 && <i>{cart.length}</i>}
            </Link>
            <button
              className="mobile-menu"
              onClick={() => setMenu(true)}
              aria-label="منو"
            >
              <Menu />
            </button>
          </div>
        </div>
      </header>
      <main className={view === "home" ? "home-main" : "inner-main"}>
        {view === "home" && (
          <Atelier
            items={featuredItems(
              site,
              loading && site.sampleMode !== "off" ? samples : products,
            )}
          />
        )}
        {view === "shop" && (
          <section className="section shop" id="collection">
            <PageTitle title={site.shopTitle} english="The Collection">
              <p>{site.shopIntro}</p>
            </PageTitle>
            {notice}
            {failed}
            <div className="shop-tools">
              <div className="tabs">
                {categories.map((c) => (
                  <button
                    key={c}
                    className={category === c ? "active" : ""}
                    aria-pressed={category === c}
                    onClick={() => chooseCategory(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <div className="search">
                <Search size={18} />
                <input
                  id="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="جستجوی محصولات"
                  aria-label="جستجوی محصولات"
                />
              </div>
              <select
                aria-label="مرتب‌سازی"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="new">جدیدترین</option>
                <option value="cheap">کمترین قیمت</option>
                <option value="expensive">بیشترین قیمت</option>
              </select>
            </div>
            <div className="shop-filter-row">
              <span className="filter-caption">
                <SlidersHorizontal size={17} /> فیلتر محصولات
              </span>
              <label>
                سایز
                <select
                  value={sizeFilter}
                  onChange={(e) => setSizeFilter(e.target.value)}
                >
                  <option value="">همه سایزها</option>
                  {sizes.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                رنگ
                <select
                  value={colorFilter}
                  onChange={(e) => setColorFilter(e.target.value)}
                >
                  <option value="">همه رنگ‌ها</option>
                  {colors.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label className="stock-filter">
                <input
                  type="checkbox"
                  checked={stockOnly}
                  onChange={(e) => setStockOnly(e.target.checked)}
                />{" "}
                فقط موجود
              </label>
              {(sizeFilter ||
                colorFilter ||
                stockOnly ||
                query ||
                category !== "همه") && (
                <button
                  type="button"
                  className="reset-filters"
                  onClick={clearFilters}
                >
                  پاک کردن فیلترها
                </button>
              )}
            </div>
            {!loading && !error && (
              <p className="filter-count" role="status">
                {filtered.length.toLocaleString("fa-IR")} محصول
              </p>
            )}
            {loading ? (
              <p className="empty">در حال دریافت محصولات…</p>
            ) : filtered.length ? (
              <div className="product-grid">{filtered.map(card)}</div>
            ) : (
              <div className="empty">
                <p>محصولی مطابق انتخاب شما پیدا نشد.</p>
                <button className="btn outline" onClick={clearFilters}>
                  نمایش همه
                </button>
              </div>
            )}
          </section>
        )}
        {view === "product" && (
          <section className="section product-page">
            {failed}
            {loading ? (
              <p className="empty">در حال دریافت محصول…</p>
            ) : !selected ? (
              <div className="empty">
                <h2>محصول پیدا نشد</h2>
                <Link className="btn dark" href="/shop">
                  بازگشت به فروشگاه
                </Link>
              </div>
            ) : (
              <>
                <div className="breadcrumbs">
                  <Link href="/">خانه</Link>
                  <ChevronLeft size={14} />
                  <Link href="/shop">فروشگاه</Link>
                  <ChevronLeft size={14} />
                  {selected.name}
                </div>
                <div className="detail-page-grid">
                  <div className="detail-media">
                    <div
                      className="detail-photo tilt-card"
                      onPointerMove={tilt}
                      onPointerLeave={resetTilt}
                    >
                      <img src={selected.image} alt={selected.name} />
                      {selected.sample && (
                        <span className="sample-label">تصویر نمونه</span>
                      )}
                    </div>
                    {selected.model_url && (
                      <ModelViewer
                        url={selected.model_url}
                        name={selected.name}
                      />
                    )}
                  </div>
                  <div className="detail-info">
                    <Link
                      href={
                        "/shop?category=" +
                        encodeURIComponent(selected.category)
                      }
                    >
                      {selected.category}
                    </Link>
                    <h1>{selected.name}</h1>
                    <p>{selected.description}</p>
                    <p className="copy-lines">{site.productNote}</p>
                    <p className="copy-lines">{site.sizeNote}</p>
                    <SizeGuide
                      product={selected}
                      onChoose={(id) => {
                        setVariant(id);
                        setMessage("سایز و رنگ انتخاب شد.");
                      }}
                    />
                    {selected.sample ? (
                      <p className="notice">
                        مدل نمایشی؛ برای فروش عرضه نشده است.
                      </p>
                    ) : (
                      <>
                        <h3>
                          {selectedVariant
                            ? money(selectedVariant.price_toman)
                            : "انتخاب سایز و رنگ"}
                        </h3>
                        <div className="variant-list">
                          {selected.variants.map((v) => (
                            <button
                              key={v.id}
                              disabled={!v.stock}
                              className={variant === v.id ? "chosen" : ""}
                              aria-pressed={variant === v.id}
                              onClick={() => setVariant(v.id)}
                            >
                              {v.size} · {v.color}
                              {!v.stock ? " · ناموجود" : ""}
                            </button>
                          ))}
                        </div>
                        <button
                          className="btn dark block"
                          disabled={!selectedVariant?.stock || !ready}
                          onClick={add}
                        >
                          <ShoppingBag size={18} /> افزودن به سبد خرید
                        </button>
                      </>
                    )}
                    <button
                      className="btn outline block"
                      onClick={() => favorite(selected.id)}
                    >
                      <Heart size={18} />
                      {saved.includes(selected.id)
                        ? "حذف از علاقه‌مندی"
                        : "ذخیره در علاقه‌مندی"}
                    </button>
                    {message && <p role="status">{message}</p>}
                    <Link className="btn outline block" href="/showroom">
                      دیدن ویترین سه‌بعدی <Box size={18} />
                    </Link>
                  </div>
                </div>
                <div className="related">
                  <h2>مدل‌های دیگر</h2>
                  <div className="product-grid">
                    {products
                      .filter((p) => p.id !== selected.id)
                      .slice(0, 4)
                      .map(card)}
                  </div>
                </div>
              </>
            )}
          </section>
        )}
        {view === "showroom" && (
          <>
            <section className="showroom-full">
              <div className="showroom-bg">
                <img src={site.roomImage} alt="فضای مفهومی بوتیک الورا" />
              </div>
              <div className="showroom-title">
                <Link href="/shop" className="btn light">
                  بازگشت به فروشگاه
                </Link>
                <div>
                  <span className="editorial">ELORA Atelier</span>
                  <h1>{site.showroom}</h1>
                </div>
              </div>
              {loading ? (
                <p className="empty">در حال بارگذاری کالکشن…</p>
              ) : products.length ? (
                <Scene
                  images={featuredItems(site, products)}
                  immersive
                  onProduct={(p) => router.push(productHref(p))}
                />
              ) : (
                <p className="empty">
                  ویترین پس از افزودن محصولات فعال می‌شود.
                </p>
              )}
            </section>
            <section className="section">
              <div className="heading">
                <h2>کالکشن ویترین</h2>
                <Link href="/shop" className="btn outline">
                  نمایش همه
                </Link>
              </div>
              {notice}
              {failed}
              <div className="product-grid">
                {products.slice(0, 8).map(card)}
              </div>
            </section>
          </>
        )}
        {view === "favorites" && (
          <section className="section">
            <PageTitle title={site.favoriteTitle} english="Your wishlist" />
            {loading || !ready ? (
              <p className="empty">در حال دریافت…</p>
            ) : products.some((p) => saved.includes(p.id)) ? (
              <div className="product-grid">
                {products.filter((p) => saved.includes(p.id)).map(card)}
              </div>
            ) : (
              <div className="empty">
                <Heart size={42} />
                <h2>هنوز محصولی ذخیره نشده است.</h2>
                <Link href="/shop" className="btn dark">
                  مشاهده فروشگاه
                </Link>
              </div>
            )}
          </section>
        )}
        {view === "cart" && (
          <section className="section">
            <PageTitle title={site.cartTitle} english="Shopping Bag" />
            {loading || !ready ? (
              <p className="empty">در حال دریافت سبد خرید…</p>
            ) : (
              <div className="commerce-grid">
                <div>
                  {items.length ? (
                    items.map((x) => (
                      <div className="cart-row" key={x.id}>
                        {x.v && (
                          <Link href={productHref(x.v.product)}>
                            <img
                              src={x.v.product.image}
                              alt={x.v.product.name}
                            />
                          </Link>
                        )}
                        <div>
                          <strong>
                            {x.v?.product.name || "محصول ناموجود"}
                          </strong>
                          <p>
                            {x.v
                              ? x.v.size +
                                " · " +
                                x.v.color +
                                " · " +
                                money(x.v.price_toman)
                              : "حذف و دوباره اضافه کنید."}
                          </p>
                          <div className="quantity">
                            <button
                              aria-label="کاهش تعداد"
                              onClick={() => change(x.id, -1)}
                            >
                              <Minus size={16} />
                            </button>
                            <span>{x.quantity}</span>
                            <button
                              aria-label="افزایش تعداد"
                              disabled={
                                !x.v || x.quantity >= Math.min(20, x.v.stock)
                              }
                              onClick={() => change(x.id, 1)}
                            >
                              <Plus size={16} />
                            </button>
                            <button
                              onClick={() =>
                                persistCart(cart.filter((y) => y.id !== x.id))
                              }
                            >
                              حذف
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="empty">
                      <ShoppingBag size={42} />
                      <p>سبد خرید شما خالی است.</p>
                      <Link className="btn outline" href="/shop">
                        ادامه خرید
                      </Link>
                    </div>
                  )}
                </div>
                <aside className="order-summary">
                  <h2>خلاصه سفارش</h2>
                  {totals()}
                  {unavailable && (
                    <p className="notice">
                      برخی اقلام موجود نیستند؛ سبد را اصلاح کنید.
                    </p>
                  )}
                  {!cfg.enabled && (
                    <p className="notice">
                      ثبت سفارش پس از تنظیم هزینه ارسال و فعال‌سازی فروش ممکن
                      می‌شود.
                    </p>
                  )}
                  <button
                    className="btn dark block"
                    disabled={!items.length || unavailable || !cfg.enabled}
                    onClick={() => router.push("/checkout")}
                  >
                    تکمیل سفارش
                  </button>
                  <Link className="btn outline block" href="/shop">
                    ادامه خرید
                  </Link>
                </aside>
              </div>
            )}
          </section>
        )}
        {view === "checkout" && (
          <section className="section">
            <PageTitle title={site.checkoutTitle} english="Checkout" />
            {receipt ? (
              <div className="receipt">
                <Check size={44} />
                <h2>سفارش ثبت شد</h2>
                <p>وضعیت: در انتظار تأیید و پرداخت</p>
                <p>شناسه پیگیری</p>
                <code className="receipt-id" dir="ltr">
                  {receipt.id}
                </code>
                <p>{money(receipt.total)}</p>
                {message && <p role="alert">{message}</p>}
                {receipt.paymentMethod === "bluepal" && (
                  <Link href="/account" className="btn outline">
                    پیگیری و پرداخت سفارش
                  </Link>
                )}
                <Link className="btn dark" href="/shop">
                  بازگشت به فروشگاه
                </Link>
              </div>
            ) : loading || !ready ? (
              <p className="empty">در حال دریافت…</p>
            ) : !items.length || unavailable || !cfg.enabled ? (
              <div className="empty">
                <p>سبد خرید یا تنظیمات پرداخت و ارسال آماده نیست.</p>
                <Link className="btn dark" href="/cart">
                  بازگشت به سبد
                </Link>
              </div>
            ) : cfg.paymentMode === "bluepal" && customer === undefined ? (
              <p>در حال بررسی حساب…</p>
            ) : cfg.paymentMode === "bluepal" && !customer ? (
              <div className="receipt">
                <p>برای ثبت سفارش، ابتدا با ایمیل وارد شوید.</p>
                <Link className="btn dark" href="/login?next=checkout">
                  ورود با ایمیل
                </Link>
              </div>
            ) : (
              <form onSubmit={checkout} className="commerce-grid">
                <div className="form">
                  <h2>اطلاعات ارسال</h2>
                  <label>
                    نام و نام خانوادگی
                    <input name="name" required maxLength={120} />
                  </label>
                  <label>
                    موبایل (۱۱ رقم)
                    <input
                      name="phone"
                      inputMode="tel"
                      required
                      maxLength={11}
                    />
                  </label>
                  <label>
                    کد پستی
                    <input
                      name="postal"
                      inputMode="numeric"
                      required
                      maxLength={10}
                    />
                  </label>
                  <label>
                    نشانی کامل
                    <textarea name="address" required maxLength={500} />
                  </label>
                </div>
                <aside className="order-summary">
                  <h2>مبلغ سفارش</h2>
                  {totals(true)}
                  <p className="notice">
                    {cfg.paymentMode === "bluepal"
                      ? "پرداخت در صفحه امن بلوپال انجام می‌شود. سفارش پس از تأیید درگاه پرداخت‌شده محسوب می‌شود."
                      : "ثبت سفارش به معنای پرداخت نیست. پرداخت آفلاین نیازمند تأیید فروشگاه است."}
                  </p>
                  {message && <p role="alert">{message}</p>}
                  <button className="btn dark block" disabled={busy}>
                    {busy
                      ? "در حال ثبت…"
                      : cfg.paymentMode === "bluepal"
                        ? "ثبت سفارش و پرداخت بلوپال"
                        : "ثبت سفارش (بدون پرداخت آنلاین)"}
                  </button>
                  <Link className="btn outline block" href="/cart">
                    بازگشت به سبد
                  </Link>
                </aside>
              </form>
            )}
          </section>
        )}
        {view === "login" && (
          <section className="section">
            <div className="login-card">
              <span className="mark">E</span>
              <h1>{site.loginTitle}</h1>
              <p>{site.loginText}</p>
              <EmailLogin next={loginNext} />
              <Link href="/shop">بازگشت به فروشگاه</Link>
            </div>
          </section>
        )}
        {view === "account" && (
          <section className="section">
            <Account />
          </section>
        )}
        {view === "payment-result" && (
          <section className="section">
            <div className="receipt">
              <h1>{site.paymentTitle}</h1>
              <p>
                برای مشاهده وضعیت تأییدشده پرداخت و پیگیری سفارش، به حساب کاربری
                مراجعه کنید.
              </p>
              <Link href="/account" className="btn dark">
                مشاهده سفارش‌ها
              </Link>
            </div>
          </section>
        )}
        {view === "about" && (
          <>
            <section className="story-hero">
              <img src={site.storyImage} alt="تصویر مفهومی الورا" />
              <div>
                <span className="editorial">{site.storyLabel}</span>
                <h1>{site.storyTitle}</h1>
              </div>
            </section>
            <section className="section editorial-story">
              <h2>{site.storySub}</h2>
              <p className="copy-lines">{site.story}</p>
              <Link className="btn dark" href="/shop">
                {site.storyButton}
              </Link>
            </section>
          </>
        )}
        {view === "contact" && (
          <section className="section contact-page">
            <PageTitle title={site.contactTitle} english="Get in touch" />
            <div className="contact-grid">
              <div>
                <h2>{site.contactSub}</h2>
                <p className="copy-lines">{site.contactText}</p>
                <p className="copy-lines">{site.details}</p>
                <a
                  className="btn dark"
                  href={site.bale}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Mail size={18} /> {site.channel}
                </a>
                <p dir="ltr">@{site.bale.split("/").pop()}</p>
              </div>
              <img src={site.contactImage} alt="بوتیک مفهومی الورا" />
            </div>
          </section>
        )}
        {view === "custom" && (
          <article className="section copy-lines">
            <PageTitle title={page.title} />
            <p>{page.body}</p>
          </article>
        )}
        {site.policy &&
          ["product", "cart", "checkout", "contact"].includes(view) && (
            <section className="section copy-lines">
              <h2>شرایط ارسال و مرجوعی</h2>
              <p>{site.policy}</p>
            </section>
          )}
      </main>
      <footer>
        <div className="brand">{brand}</div>
        <div>
          {links(site.footer).map(([n, h]) => (
            <Link href={h} key={h}>
              {n}
            </Link>
          ))}
        </div>
        <span>{site.footnote}</span>
      </footer>
      <nav className="mobile-bottom-nav" aria-label="ناوبری اصلی موبایل">
        {mobileLinks.map(({ href, icon: Icon, views }, i) => (
          <Link
            key={href}
            href={href}
            aria-current={views.includes(view) ? "page" : undefined}
            className={
              views.includes(view)
                ? "mobile-tab mobile-tab-active"
                : "mobile-tab"
            }
          >
            <span className="mobile-tab-icon">
              <Icon size={23} />
              {href === "/favorites" && saved.length > 0 && (
                <b
                  className="mobile-tab-count"
                  aria-label={saved.length + " علاقه‌مندی"}
                >
                  {saved.length.toLocaleString("fa-IR")}
                </b>
              )}
            </span>
            <span>{lines(site.bottom)[i]}</span>
          </Link>
        ))}
      </nav>
      <dialog
        ref={dialog}
        onCancel={() => setMenu(false)}
        className="drawer mobile-nav"
      >
        <button
          className="close"
          onClick={() => setMenu(false)}
          aria-label="بستن"
        >
          <X />
        </button>
        <h2>{site.name}</h2>
        {navs.map(([n, h]) => (
          <Link
            className="menu-link"
            href={h}
            key={h}
            onClick={() => setMenu(false)}
          >
            {n}
          </Link>
        ))}
        <Link
          className="menu-link"
          href="/account"
          onClick={() => setMenu(false)}
        >
          حساب کاربری
        </Link>
        <Link className="menu-link" href="/cart" onClick={() => setMenu(false)}>
          سبد خرید
        </Link>
        <Link
          className="menu-link"
          href="/favorites"
          onClick={() => setMenu(false)}
        >
          علاقه‌مندی‌ها
        </Link>
      </dialog>
    </div>
  );
}
