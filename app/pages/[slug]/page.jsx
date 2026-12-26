import { notFound } from "next/navigation";
import Store from "../../../components/Store.jsx";
import { getPool } from "../../../lib/db.js";
export default async function Page({ params }) {
  const { slug } = await params;
  if (!process.env.DATABASE_URL) notFound();
  const {
    rows: [page],
  } = await getPool().query(
    "SELECT title,body FROM shop_pages WHERE active AND slug=$1",
    [slug],
  );
  if (!page) notFound();
  return <Store view="custom" page={page} />;
}
