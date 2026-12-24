export const Article = ({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) => (
  <div className="wrap max-w-4xl pt-8 lg:pt-16"><h1 className="text-3xl lg:text-4xl">{title}</h1>{intro && <p className="mt-3 max-w-[60ch] text-lg leading-7 text-soft">{intro}</p>}<div className="prose-shop mt-6">{children}</div></div>
);
