export function POST() {
  return Response.json(
    { error: "ورود فقط با کد ایمیل امکان‌پذیر است." },
    { status: 410 },
  );
}
