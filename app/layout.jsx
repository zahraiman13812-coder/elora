import "./globals.css";
import "./studio.css";
import { cache } from "react";
import { settings } from "../lib/control.js";
import { defaults } from "../lib/appearance.js";
import { ThemeProvider } from "../components/Theme.jsx";
export const dynamic = "force-dynamic";
const read = cache(async () => {
  try {
    return (await settings()).site;
  } catch {
    return defaults;
  }
});
export async function generateMetadata() {
  const { title, description } = await read();
  return { title, description };
}
export default async function Layout({ children }) {
  const site = await read();
  const theme = Object.fromEntries(
    ["cream", "cream2", "coffee", "ink", "muted", "line"].map((k) => [
      "--" + k,
      site[k],
    ]),
  );
  return (
    <html lang="fa" dir="rtl" style={theme}>
      <body>
        <ThemeProvider site={site}>{children}</ThemeProvider>
      </body>
    </html>
  );
}
