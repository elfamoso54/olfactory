export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="mb-8 flex items-end justify-between gap-4">
      <div>
        {eyebrow ? (
          <p className="section-title mb-3">{eyebrow}</p>
        ) : null}
        <h1 className="font-serif text-[2rem] leading-[1.1] tracking-[-0.01em] md:text-4xl">{title}</h1>
        {description ? <p className="mt-2 text-sm text-muted">{description}</p> : null}
      </div>
      {action}
    </header>
  );
}
