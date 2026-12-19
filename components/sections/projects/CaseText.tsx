import type { ReactNode } from "react";

type Props = {
  title: string;
  tag: string;
  description: string;
  children: ReactNode;
};

/** Title, tag, description and any extra content (chips, links) of a case study. */
export default function CaseText({ title, tag, description, children }: Props) {
  return (
    <div className="flex flex-col gap-5">
      <p className="w-fit rounded-full border border-accent px-3 py-1 text-xs font-semibold tracking-wide text-accent uppercase">
        {tag}
      </p>
      <h3 className="font-display text-4xl font-extrabold md:text-5xl">{title}</h3>
      <p className="max-w-prose text-lg leading-relaxed text-muted">{description}</p>
      {children}
    </div>
  );
}
