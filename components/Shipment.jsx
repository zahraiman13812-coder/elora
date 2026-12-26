"use client";
import { useState } from "react";
import { Copy, Truck } from "lucide-react";
export default function Shipment({ order }) {
  const [message, set] = useState("");
  const info = order.shipment;
  return (
    <div className="parcel">
      <p>
        تاریخ سفارش{" "}
        {new Date(order.created_at).toLocaleDateString("fa-IR", {
          timeZone: "Asia/Tehran",
        })}{" "}
        · هزینه ارسال {Number(order.shipping_toman).toLocaleString("fa-IR")}{" "}
        تومان
      </p>
      {order.status !== "cancelled" && (
        <ol className="journey" aria-label="مراحل سفارش">
          {["ثبت سفارش", "تأیید", "ارسال"].map((title, i) => {
            const at = ["pending", "confirmed", "shipped"].indexOf(
              order.status,
            );
            return (
              <li
                key={title}
                aria-current={at === i ? "step" : undefined}
                data-passed={i <= at}
              >
                {title}
              </li>
            );
          })}
        </ol>
      )}
      {info && order.status === "shipped" && (
        <div className="parcel-code">
          <Truck size={20} />
          <span>{info.carrier}</span>
          <bdi dir="ltr">{info.code}</bdi>
          <button
            className="btn outline"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(info.code);
                set("کپی شد");
              } catch {
                set("کد را انتخاب و کپی کنید");
              }
            }}
          >
            <Copy size={16} />
            کپی کد رهگیری
          </button>
          <small role="status">{message}</small>
        </div>
      )}
    </div>
  );
}
