import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";

// Each section keeps its own message file (messages/<locale>/<section>.json),
// so parallel branches never edit the same translation file.
const namespaces = [
  "common",
  "nav",
  "hero",
  "journey",
  "projects",
  "skills",
  "experience",
  "contact",
  "footer",
] as const;

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;

  const entries = await Promise.all(
    namespaces.map(async (ns) => {
      const file = await import(`../messages/${locale}/${ns}.json`);
      return [ns, file.default] as const;
    }),
  );

  return { locale, messages: Object.fromEntries(entries) };
});
