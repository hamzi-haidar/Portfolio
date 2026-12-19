import { useTranslations } from "next-intl";
import { links } from "@/lib/content";
import CopyEmail from "./CopyEmail";
import DisabledCvLink from "./DisabledCvLink";

const linkClass = "inline-flex min-h-11 items-center underline-offset-4 hover:underline";

export default function ContactLinks() {
  const t = useTranslations("contact.links");

  return (
    <ul className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2 font-sans text-lg font-semibold">
      <li>
        <CopyEmail />
      </li>
      <li>
        <a href={links.github} target="_blank" rel="noreferrer" className={linkClass}>
          {t("github")}
        </a>
      </li>
      <li>
        <a href={links.linkedin} target="_blank" rel="noreferrer" className={linkClass}>
          {t("linkedin")}
        </a>
      </li>
      <li>
        <DisabledCvLink />
      </li>
    </ul>
  );
}
