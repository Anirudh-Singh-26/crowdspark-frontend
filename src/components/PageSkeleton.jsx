export default function PageSkeleton({ variant = "dashboard" }) {
  const navBar = (
    <div className="flex items-center justify-between gap-4 mb-5">
      <div className="h-4 w-44 bg-gray-200/80 rounded" />
      <div className="h-8 w-28 bg-gray-200/80 rounded-lg" />
    </div>
  );

  const headerBand = (
    <section className="bg-gradient-to-br from-emerald-50/70 via-white to-green-50/30 border-b border-gray-200/80">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 pt-4 sm:pt-5 pb-7 sm:pb-8">
        {navBar}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2.5 max-w-2xl w-full">
            <div className="h-3 w-28 bg-gray-200 rounded" />
            <div className="h-8 w-64 bg-gray-200 rounded-lg" />
            <div className="h-4 w-80 max-w-full bg-gray-100 rounded" />
          </div>
          <div className="h-10 w-36 bg-gray-200 rounded-xl shrink-0" />
        </div>
      </div>
    </section>
  );

  if (variant === "directory") {
    return (
      <div className="bg-gray-50 min-h-screen animate-pulse">
        <section className="bg-gradient-to-br from-emerald-50/70 via-white to-green-50/30 border-b border-gray-200/80">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 pt-4 sm:pt-5 pb-8 sm:pb-10 space-y-6">
            {navBar}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-2.5 max-w-2xl w-full">
                <div className="h-3 w-32 bg-gray-200 rounded" />
                <div className="h-10 w-3/4 bg-gray-200 rounded-lg" />
                <div className="h-4 w-2/3 bg-gray-100 rounded" />
              </div>
              <div className="flex items-center gap-3">
                <div className="h-12 w-36 bg-gray-100 rounded-xl" />
                <div className="h-12 w-36 bg-gray-200 rounded-xl" />
              </div>
            </div>
            <div className="h-24 w-full bg-white/80 border border-gray-200 rounded-2xl" />
          </div>
        </section>

        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-8 sm:py-10">
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="bg-white border border-gray-200 rounded-2xl overflow-hidden"
              >
                <div className="aspect-[16/10] bg-gray-200" />
                <div className="p-5 sm:p-6 space-y-3">
                  <div className="h-5 w-3/4 bg-gray-200 rounded" />
                  <div className="h-4 w-full bg-gray-100 rounded" />
                  <div className="h-2.5 w-full bg-gray-200 rounded-full mt-4" />
                  <div className="flex gap-2.5 pt-3">
                    <div className="h-10 flex-1 bg-gray-200 rounded-lg" />
                    <div className="h-10 flex-1 bg-gray-200 rounded-lg" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (variant === "cards") {
    return (
      <div className="bg-gray-50 min-h-screen animate-pulse">
        {headerBand}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-7 sm:py-8">
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="bg-white border border-gray-200 rounded-2xl overflow-hidden"
              >
                <div className="aspect-[16/10] bg-gray-200" />
                <div className="p-5 sm:p-6 space-y-3">
                  <div className="h-5 w-3/4 bg-gray-200 rounded" />
                  <div className="h-4 w-full bg-gray-100 rounded" />
                  <div className="h-2.5 w-full bg-gray-200 rounded-full mt-4" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (variant === "detail") {
    return (
      <div className="bg-gray-50 min-h-screen pt-4 sm:pt-5 pb-10 sm:pb-12">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 animate-pulse">
          {navBar}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-4">
              <div className="aspect-[16/9] bg-gray-200 rounded-2xl" />
              <div className="h-8 w-2/3 bg-gray-200 rounded" />
              <div className="h-4 w-full bg-gray-100 rounded" />
              <div className="h-4 w-5/6 bg-gray-100 rounded" />
            </div>
            <div className="lg:col-span-4 h-80 bg-gray-200 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (variant === "form") {
    return (
      <div className="bg-gray-50 min-h-screen animate-pulse">
        {headerBand}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-7 sm:py-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 h-96 bg-gray-200 rounded-2xl" />
            <div className="lg:col-span-5 h-72 bg-gray-200 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (variant === "list") {
    return (
      <div className="bg-gray-50 min-h-screen animate-pulse">
        {headerBand}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-7 sm:py-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-3 space-y-4">
              <div className="h-40 bg-gray-200 rounded-2xl" />
              <div className="h-28 bg-gray-100 rounded-2xl" />
            </div>
            <div className="lg:col-span-9 space-y-3">
              {[1, 2, 3, 4, 5].map((n) => (
                <div key={n} className="h-20 bg-gray-200 rounded-2xl" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (variant === "creator") {
    return (
      <div className="bg-gray-50 min-h-screen animate-pulse">
        <section className="bg-gradient-to-br from-emerald-50/70 via-white to-green-50/30 border-b border-gray-200/80">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 pt-4 sm:pt-5 pb-8 sm:pb-10 space-y-5">
            {navBar}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="flex items-center gap-5">
                <div className="w-20 h-20 rounded-2xl bg-gray-200 shrink-0" />
                <div className="space-y-2">
                  <div className="h-7 w-48 bg-gray-200 rounded" />
                  <div className="h-4 w-72 max-w-full bg-gray-100 rounded" />
                </div>
              </div>
              <div className="h-20 w-72 max-w-full bg-gray-100 rounded-2xl" />
            </div>
          </div>
        </section>
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-10">
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-80 bg-gray-200 rounded-2xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Default: "dashboard"
  return (
    <div className="bg-gray-50 min-h-screen animate-pulse">
      {headerBand}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-7 sm:py-8 space-y-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 bg-gray-200 rounded-2xl" />
          ))}
        </div>
        <div className="h-72 bg-gray-200 rounded-2xl" />
      </div>
    </div>
  );
}
