import { countChars } from "@/lib/text";

/** Invisible to people and to screen readers; irresistible to scripts. */
export function Honeypot() {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
      <label>Fax number<input type="text" name="fax" tabIndex={-1} autoComplete="off" /></label>
    </div>
  );
}

export const honeypotValue = (form: HTMLFormElement) => String(new FormData(form).get("fax") ?? "");

export function Counter({ id, text, max }: { id: string; text: string; max: number }) {
  const left = max - countChars(text);
  const near = left <= 50;
  return (
    <p id={id} className={`text-[.95rem] tabular-nums ${left < 0 ? "font-semibold text-berry" : "text-ink/75"}`}>
      {left < 0 ? `${-left} too many` : `${left} characters left`}
      {near && <span className="sr-only" aria-live="polite">{left < 0 ? `${-left} characters over the limit` : left % 10 === 0 ? `${left} characters left` : ""}</span>}
    </p>
  );
}

export function FormError({ id, children }: { id?: string; children: React.ReactNode }) {
  return <p id={id} role="alert" className="font-medium text-berry empty:hidden">{children}</p>;
}
