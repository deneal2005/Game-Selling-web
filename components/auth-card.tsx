export const AuthCard = ({ title, intro, children }: { title: string; intro?: React.ReactNode; children: React.ReactNode }) => (
  <div className="wrap max-w-md pt-8 lg:pt-16"><h1 className="text-3xl">{title}</h1>{intro && <div className="mt-2 text-soft">{intro}</div>}<div className="mt-6">{children}</div></div>
);
