"use client";
import { useEffect, useState } from "react";
import { useSite } from "./Theme.jsx";
import Shipment from "./Shipment.jsx";
import Link from "next/link";
import { api } from "./EmailLogin.jsx";
const money = (n) => Number(n).toLocaleString("fa-IR") + " تومان";
export default function Account() {
  const site = useSite();
  const [data, setData] = useState(null),
    [orders, setOrders] = useState([]),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState("");
  async function load() {
    try {
      const s = await api("/api/auth/session");
      setData(s);
      if (s.customer) setOrders((await api("/api/account/orders")).orders);
      else setOrders([]);
    } catch (e) {
      setMessage(e.message);
    }
  }
  useEffect(() => {
    load();
  }, []);
  async function act(id, check) {
    setBusy(id);
    setMessage("");
    try {
      const d = await api(
        check ? "/api/account/orders" : "/api/payments/start",
        { id },
      );
      if (check) {
        setMessage(d.paid ? "پرداخت تأیید شد." : "پرداخت هنوز تأیید نشده است.");
        await load();
      } else window.location.assign(d.url);
    } catch (e) {
      setMessage(e.message);
    } finally {
      setBusy("");
    }
  }
  return (
    <div className="account-shell">
      <div className="heading">
        <h1>{site.accountTitle}</h1>
        <span className="editorial">My ELORA</span>
      </div>
      {message && (
        <p role="status" className="notice">
          {message}
        </p>
      )}
      {!data ? (
        <p>در حال دریافت حساب…</p>
      ) : !data.customer ? (
        <div className="receipt">
          <p>برای مشاهده سفارش‌های خود وارد شوید.</p>
          <Link className="btn dark" href="/login">
            ورود با ایمیل
          </Link>
        </div>
      ) : (
        <>
          <div className="account-top">
            <span dir="ltr">{data.customer.email}</span>
            <button
              className="btn outline"
              onClick={async () => {
                try {
                  await api("/api/auth/logout", {});
                  await load();
                } catch (e) {
                  setMessage(e.message);
                }
              }}
            >
              خروج
            </button>
          </div>
          <h2>سفارش‌های من</h2>
          {!orders.length ? (
            <p>هنوز سفارشی ندارید.</p>
          ) : (
            orders.map((o) => (
              <article key={o.id} className="order-card">
                <h3>{money(o.total_toman)}</h3>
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
                  ·{" "}
                  {o.payment_status === "paid"
                    ? "پرداخت تأیید شده"
                    : "پرداخت نشده"}
                </p>
                <code dir="ltr">{o.id}</code>
                <Shipment order={o} />
                {o.items?.map((i, n) => (
                  <p key={n}>
                    {i.name} · {i.size} · {i.color} · {i.quantity}
                  </p>
                ))}
                {o.payment_method === "bluepal" &&
                  o.payment_status === "unpaid" &&
                  o.status !== "cancelled" && (
                    <div className="account-top">
                      {(!o.attempt_status ||
                        o.attempt_status === "pending") && (
                        <button
                          className="btn dark"
                          disabled={!!busy}
                          onClick={() => act(o.id, false)}
                        >
                          پرداخت بلوپال
                        </button>
                      )}
                      {o.attempt_status && (
                        <button
                          className="btn outline"
                          disabled={!!busy}
                          onClick={() => act(o.id, true)}
                        >
                          بررسی وضعیت پرداخت
                        </button>
                      )}
                      {["unknown", "creating"].includes(o.attempt_status) && (
                        <p>
                          با پشتیبانی تماس بگیرید؛ پرداخت جدید ایجاد نشده است.
                        </p>
                      )}
                    </div>
                  )}
              </article>
            ))
          )}
        </>
      )}
    </div>
  );
}
