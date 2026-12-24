import Image from "next/image";

/** The form, with the hero art beside it from lg up and fading in above it on phones. */
export const AuthCard = ({ title, intro, children }: { title: string; intro?: React.ReactNode; children: React.ReactNode }) => (
  <div className="hero lg:pt-24">
    <div className="wrap grid gap-16 lg:grid-cols-2 lg:items-stretch">
      <div className="auth-art lg:min-h-[640px]"><Image src={`${process.env.BASE ?? ""}/art/hero-tall.webp`} alt="" fill sizes="(min-width:1024px) 640px, 100vw" priority className="object-cover object-[50%_12%] lg:object-top" /></div>
      <div className="w-full max-w-md self-center justify-self-center max-lg:-mt-24">
        <h1 className="display text-4xl lg:text-5xl">{title}</h1>
        {intro && <div className="mt-3 text-soft">{intro}</div>}
        <div className="mt-7">{children}</div>
      </div>
    </div>
  </div>
);
