"use client";
import { createContext, useContext } from "react";
import { defaults } from "../lib/appearance.js";
const Theme = createContext(defaults);
export const useSite = () => useContext(Theme);
export function ThemeProvider({ site, children }) {
  return <Theme.Provider value={site}>{children}</Theme.Provider>;
}
