import { z } from "zod";
const text = (max) => z.string().trim().min(1).max(max);
const digits = (s) =>
  s
    .replace(/[۰-۹]/g, (c) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(c)))
    .replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c)));
export const checkoutSchema = z
  .object({
    key: z.string().uuid(),
    name: text(120),
    phone: z
      .string()
      .transform(digits)
      .pipe(z.string().regex(/^09\d{9}$/)),
    postal: z
      .string()
      .transform(digits)
      .pipe(z.string().regex(/^\d{10}$/)),
    address: text(500),
    items: z
      .array(
        z.object({
          id: z.string().uuid(),
          quantity: z.number().int().min(1).max(20),
          expectedPrice: z.number().int().positive(),
        }),
      )
      .min(1)
      .max(30),
  })
  .refine((v) => new Set(v.items.map((i) => i.id)).size === v.items.length, {
    message: "Duplicate items",
  });
const range = z
  .tuple([z.number().positive().max(300), z.number().positive().max(300)])
  .refine((a) => a[0] <= a[1]);
const sizeRow = z.object({
  size: text(30),
  bust: range.optional(),
  waist: range.optional(),
  hips: range.optional(),
});
const dims = ["bust", "waist", "hips"];
const photo = z
  .string()
  .max(1000)
  .refine(
    (s) =>
      /^\/api\/media\/[0-9a-f-]{36}$/.test(s) ||
      /^\/assets\/[a-zA-Z0-9._-]+$/.test(s) ||
      /^https:\/\/[^\s]+$/.test(s),
  );
export const productSchema = z
  .object({
    id: z.string().uuid().optional(),
    slug: z
      .string()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .max(100),
    name: text(120),
    category: text(60),
    description: z.string().max(2000),
    image: photo,
    gallery: z
      .array(photo)
      .max(8)
      .refine((a) => a.length === new Set(a).size)
      .optional(),
    model_url: z
      .string()
      .trim()
      .max(1000)
      .refine(
        (s) =>
          s === "" ||
          /^\/assets\/[a-zA-Z0-9._-]+\.glb$/i.test(s) ||
          /^https:\/\/[^\s]+\.glb(\?[^\s]*)?$/i.test(s),
      )
      .default(""),
    active: z.boolean(),
    size_chart: z.array(sizeRow).max(100).default([]),
    variants: z
      .array(
        z.object({
          id: z.string().uuid().optional(),
          size: text(30),
          color: text(40),
          sku: text(80),
          price_toman: z.number().int().min(1).max(2147483647),
          stock: z.number().int().min(0).max(100000),
          active: z.boolean(),
        }),
      )
      .max(100),
  })
  .refine((p) => !p.active || p.variants.some((v) => v.active), {
    message: "At least one active variant required",
  })
  .refine(
    (p) => {
      const rows = p.size_chart;
      if (!rows.length) return true;
      const keys = dims.filter((k) => rows.some((r) => r[k]));
      return (
        keys.length > 0 &&
        new Set(rows.map((r) => r.size)).size === rows.length &&
        rows.every(
          (r) =>
            p.variants.some((v) => v.size === r.size) &&
            keys.every((k) => r[k]),
        )
      );
    },
    { message: "Invalid size chart" },
  );
