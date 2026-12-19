"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import { useEffect, useState } from "react";

// next-themes' inline script only matters for the server-rendered first paint (no flash of the wrong theme).
// A language switch remounts the layout in the browser, where React warns about rendering a <script>;
// marking later copies as a data block (text/plain) keeps them inert and quiet.
let hydrated = false;

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [scriptProps] = useState(() => (hydrated ? { type: "text/plain" } : undefined));

  useEffect(() => {
    hydrated = true;
  }, []);

  return (
    <NextThemesProvider
      attribute="data-theme"
      defaultTheme="dark"
      enableSystem={false}
      disableTransitionOnChange={false}
      scriptProps={scriptProps}
    >
      {children}
    </NextThemesProvider>
  );
}
