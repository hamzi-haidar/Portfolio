"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { links } from "@/lib/content";
import InlineField from "./InlineField";
import SendButton from "./SendButton";

type Values = { name: string; company: string; topic: string; email: string };
type Errors = Partial<Record<"name" | "email", string>>;

const EMPTY: Values = { name: "", company: "", topic: "", email: "" };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ContactForm() {
  const t = useTranslations("contact.form");
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [sent, setSent] = useState(false);

  const update = (key: keyof Values) => (value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
    setSent(false);
    if (key === "name" || key === "email") setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const validate = (): Errors => ({
    name: values.name.trim() ? undefined : t("errors.name"),
    email: EMAIL_PATTERN.test(values.email.trim()) ? undefined : t("errors.email"),
  });

  const openMailClient = () => {
    const name = values.name.trim();
    const company = values.company.trim();
    const params = {
      name,
      company,
      topic: values.topic.trim() || t("defaultTopic"),
      email: values.email.trim(),
    };
    const subject = t("mail.subject", { name });
    const body = company ? t("mail.bodyWork", params) : t("mail.body", params);
    window.location.href = `mailto:${links.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (found.name || found.email) {
      setSent(false);
      return;
    }
    openMailClient();
    setSent(true);
  };

  const messages = [errors.name && { id: "error-name", text: errors.name }, errors.email && { id: "error-email", text: errors.email }].filter(
    (m): m is { id: string; text: string } => Boolean(m),
  );

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="max-w-5xl text-center font-display text-[clamp(1.5rem,2.8vw,2.4rem)] font-semibold leading-[1.9]"
    >
      {t("intro")}{" "}
      <InlineField id="name" label={t("labels.name")} placeholder={t("placeholders.name")} value={values.name} onChange={update("name")} error={errors.name} errorId="error-name" />{" "}
      {t("company")}{" "}
      <InlineField id="company" label={t("labels.company")} placeholder={t("placeholders.company")} value={values.company} onChange={update("company")} />
      . {t("topic")}{" "}
      <InlineField id="topic" label={t("labels.topic")} placeholder={t("placeholders.topic")} value={values.topic} onChange={update("topic")} />
      . {t("email")}{" "}
      <InlineField id="email" type="email" label={t("labels.email")} placeholder={t("placeholders.email")} value={values.email} onChange={update("email")} error={errors.email} errorId="error-email" />
      {t("end")}
      <div className="mt-8 flex flex-col items-center gap-4">
        <SendButton sent={sent} />
        <div aria-live="polite" className="min-h-6 font-sans text-base font-medium">
          {messages.map((m) => (
            <p key={m.id} id={m.id}>
              {m.text}
            </p>
          ))}
          {sent && messages.length === 0 && <p>{t("sent")}</p>}
        </div>
      </div>
    </form>
  );
}
