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
        {eyebrow ? <p className="eyebrow mb-2 text-muted">{eyebrow}</p> : null}
        <h1 className="font-serif text-[2.25rem] leading-[1.05] md:text-[3.5rem]">{title}</h1>
        {description ? <p className="mt-3 max-w-xl text-[17px] leading-snug text-muted">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </header>
  );
}
