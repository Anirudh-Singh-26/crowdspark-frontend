import PageNav from "./PageNav";

export default function PageHeader({
  navProps,
  kicker,
  title,
  titleSuffix,
  description,
  actions,
  children,
}) {
  return (
    <section className="bg-gradient-to-br from-emerald-50/80 via-white to-green-50/40 border-b border-gray-200/80">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 pt-4 sm:pt-5 pb-7 sm:pb-8 animate-fade-in-up">
        {navProps && <PageNav {...navProps} className="mb-4 sm:mb-5" />}

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 sm:gap-6">
          <div className="max-w-2xl min-w-0">
            {kicker && (
              <div className="flex items-center gap-2.5 mb-2">
                <span className="h-0.5 w-6 bg-green-600 rounded-full" />
                <span className="text-xs font-bold uppercase tracking-widest text-green-700">
                  {kicker}
                </span>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 leading-tight">
                {title}
              </h1>
              {titleSuffix}
            </div>
            {description && (
              <p className="text-sm sm:text-base text-gray-600 mt-1.5 leading-relaxed">
                {description}
              </p>
            )}
          </div>

          {actions && (
            <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-start sm:self-auto">
              {actions}
            </div>
          )}
        </div>

        {children && <div className="mt-6">{children}</div>}
      </div>
    </section>
  );
}

