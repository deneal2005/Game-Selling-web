import { SITE } from "@/lib/site";

export function Wordmark({ text = SITE.name }: { text?: string }) {
  return (
    <span className="flex items-center gap-2.5 text-[17px] leading-none font-extrabold tracking-[-0.03em]" style={{ fontStretch: "125%" }}>
      <svg viewBox="0 0 24 24" className="size-6 text-gold" aria-hidden="true"><path fill="currentColor" d="M12 0 24 12 12 24 0 12Zm0 5.2L9.4 15.4 12 18.8l2.6-3.4Z" fillRule="evenodd" /></svg>
      {text}
    </span>
  );
}
