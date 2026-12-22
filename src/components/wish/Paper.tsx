import { forwardRef } from "react";

/** Longer wishes are written a little smaller, the way people do near the end of a page. */
export const handSize = (text: string) =>
  text.length > 320 ? "text-[1.12rem] sm:text-[1.2rem]" : text.length > 140 ? "text-[1.25rem] sm:text-[1.4rem]" : "text-[1.5rem] sm:text-[1.75rem]";

/** The words alone, used both on the real note and on the folding copy. */
export function PaperText({ body, id }: { body: string; id?: string }) {
  return (
    <div className="grid min-h-[inherit] place-items-center px-7 py-12 sm:px-12">
      <p id={id} className={`hand w-full ${handSize(body)}`}>{body}</p>
    </div>
  );
}

export const Paper = forwardRef<HTMLElement, { body: string; className?: string; hidden?: boolean; label?: string }>(
  function Paper({ body, className = "", hidden, label = "A wish" }, ref) {
    return (
      <article ref={ref} tabIndex={-1} aria-label={label} className={`paper min-h-72 outline-none ${className}`} style={hidden ? { visibility: "hidden" } : undefined}>
        <PaperText body={body} />
      </article>
    );
  },
);
