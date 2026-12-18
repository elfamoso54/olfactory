export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <header className="mb-8 flex items-end justify-between gap-4 md:mb-10">
      <div className="min-w-0">
        {eyebrow ? <p className="eyebrow mb-3 text-accent">{eyebrow}</p> : null}
        <h1 className="font-serif text-[2.4rem] font-normal leading-[1.02] tracking-[-0.02em] md:text-[3.25rem]">{title}</h1>
        {description ? <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </header>
  );
}
