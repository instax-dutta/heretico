import { ArrowLeft, ArrowRight } from "@phosphor-icons/react/ssr";

export function Pagination({
  page,
  pageCount,
  onPageChange,
}: {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
}) {
  return (
    <nav className="pagination" aria-label="Pagination">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        aria-label="Previous page"
      >
        <ArrowLeft size={15} weight="bold" aria-hidden="true" />
        Previous
      </button>
      <span className="pagination__status" aria-live="polite">
        Page <strong>{page}</strong> of {pageCount}
      </span>
      <button
        type="button"
        disabled={page >= pageCount}
        onClick={() => onPageChange(page + 1)}
        aria-label="Next page"
      >
        Next
        <ArrowRight size={15} weight="bold" aria-hidden="true" />
      </button>
    </nav>
  );
}
