import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import DraggableDigits from "@/components/sections/contact-footer/DraggableDigits";

export default function NotFound() {
  const t = useTranslations("footer.notFound");

  return (
    <main id="main" className="flex min-h-dvh flex-col items-center justify-center gap-8 px-5 text-center">
      <DraggableDigits digits={["4", "0", "4"]} />
      <h1 className="font-display text-3xl font-bold sm:text-4xl">{t("title")}</h1>
      <p className="max-w-md text-muted">{t("message")}</p>
      <Link
        href="/"
        className="inline-flex min-h-12 items-center rounded-full bg-accent px-8 font-semibold text-accent-fg transition-transform hover:scale-105"
      >
        {t("home")}
      </Link>
    </main>
  );
}
