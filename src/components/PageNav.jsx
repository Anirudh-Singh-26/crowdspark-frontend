import { Link, useNavigate } from "react-router-dom";
import { useNavHistory } from "../context/NavHistoryContext";

export default function PageNav({
  backTo,
  backLabel,
  showBack = Boolean(backTo),
  items = [],
  className = "mb-4 sm:mb-5",
}) {
  const navigate = useNavigate();
  const { prevEntry } = useNavHistory();
  const hasItems = Array.isArray(items) && items.length > 0;

  if (!showBack && !hasItems) return null;

  const canGoBack = (window.history.state?.idx ?? 0) > 0;
  const resolvedLabel =
    canGoBack && prevEntry?.label
      ? `Back to ${prevEntry.label}`
      : backLabel
      ? `Back to ${backLabel}`
      : "Back";

  const handleBack = () => {
    if (canGoBack) {
      navigate(-1);
    } else if (backTo) {
      navigate(backTo);
    } else {
      navigate("/");
    }
  };

  return (
    <div
      className={`flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 min-w-0 ${className}`}
    >
      {hasItems ? (
        <nav aria-label="Breadcrumb" className="min-w-0 flex-1 w-full">
          <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs sm:text-sm text-gray-500">
            {items.map((item, idx) => {
              const isLast = idx === items.length - 1;
              return (
                <li
                  key={`${item.label}-${idx}`}
                  className="inline-flex items-center gap-1.5 min-w-0"
                >
                  {idx > 0 && (
                    <svg
                      className="w-3.5 h-3.5 text-gray-400 shrink-0"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  )}
                  {isLast || !item.to ? (
                    <span
                      aria-current={isLast ? "page" : undefined}
                      className="text-gray-900 font-semibold truncate max-w-[210px] sm:max-w-[260px]"
                    >
                      {item.label}
                    </span>
                  ) : (
                    <Link
                      to={item.to}
                      state={item.state}
                      className="hover:text-green-700 transition-colors truncate max-w-[140px] sm:max-w-[200px]"
                    >
                      {item.label}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      ) : (
        <div className="hidden sm:block flex-1" />
      )}

      {showBack && (
        <button
          type="button"
          onClick={handleBack}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 hover:border-gray-300 text-xs sm:text-sm font-medium text-gray-600 hover:text-gray-950 transition-colors shadow-[0_1px_2px_rgba(0,0,0,0.03)] active:scale-[0.98] shrink-0 cursor-pointer"
        >
          <svg
            className="w-3.5 h-3.5 text-gray-500 shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M15 19l-7-7 7-7"
            />
          </svg>
          <span className="max-w-[200px] sm:max-w-none truncate">
            {resolvedLabel}
          </span>
        </button>
      )}
    </div>
  );
}
