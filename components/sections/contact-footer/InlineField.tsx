type Props = {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "email";
  error?: string;
  errorId?: string;
};

/** An underlined input that grows with its content, meant to sit inside a sentence. */
export default function InlineField({ id, label, placeholder, value, onChange, type = "text", error, errorId }: Props) {
  return (
    <span className="inline-block align-baseline">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        autoComplete={type === "email" ? "email" : id === "name" ? "name" : id === "company" ? "organization" : "off"}
        style={{ minWidth: `${placeholder.length + 1}ch` }}
        className={`field-sizing-content max-w-full border-b-2 bg-transparent px-1 text-center outline-none transition-colors placeholder:text-accent-fg/45 focus:border-accent-fg focus-visible:outline-none ${
          // Coral is too faint on the accent background, so an invalid field gets a solid dashed underline.
          error ? "border-dashed border-accent-fg" : "border-accent-fg/50"
        }`}
      />
    </span>
  );
}
