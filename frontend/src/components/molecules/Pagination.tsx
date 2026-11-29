interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}

const Pagination = ({
  currentPage,
  totalPages,
  onPageChange,
  className = "",
}: PaginationProps) => {
  if (totalPages <= 1) {
    return null;
  }

  const handleSelect = (page: number) => {
    if (page < 1 || page > totalPages || page === currentPage) {
      return;
    }
    onPageChange(page);
  };

  return (
    <nav aria-label="Pagination" className={className}>
      <ul className="flex items-center justify-center gap-2 mt-6">
        <li>
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => handleSelect(currentPage - 1)}
            className="px-3 py-2 text-white border hover:bg-[rgba(0,0,0,0.25)] hover:border-action border-white disabled:opacity-40 disabled:cursor-not-allowed hover:cursor-pointer"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="9"
              height="15"
              viewBox="0 0 9 15"
              className=""
              style={{
                maxWidth: "10px",
                minWidth: "10px",
                height: "auto",
                transform: "scaleX(-1)",
              }}
            >
              <path
                fill="currentColor"
                fillRule="nonzero"
                d="M.65.64c-.2.2-.2.51 0 .7L7.24 7.5.65 13.66c-.2.19-.2.5 0 .7.21.19.55.19.75 0l6.95-6.5c.1-.1.15-.22.15-.35a.49.49 0 0 0-.15-.35L1.4.66A.54.54 0 0 0 .65.64z"
              ></path>
            </svg>
          </button>
        </li>

        {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
          (pageNum) => {
            const isActive = pageNum === currentPage;
            return (
              <li key={pageNum}>
                <button
                  type="button"
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => handleSelect(pageNum)}
                  className={`px-2 py-1.5 font-extrabold cursor-pointer ${
                    isActive
                      ? "text-action"
                      : "text-white hover:text-action-hover"
                  }`}
                >
                  {pageNum}
                </button>
              </li>
            );
          },
        )}

        <li>
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => handleSelect(currentPage + 1)}
            className="px-3 py-2 text-white border hover:bg-[rgba(0,0,0,0.25)] hover:border-action border-white disabled:opacity-40 disabled:cursor-not-allowed hover:cursor-pointer"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="9"
              height="15"
              viewBox="0 0 9 15"
              className=""
              style={{ maxWidth: "10px", minWidth: "10px", height: "auto" }}
            >
              <path
                fill="currentColor"
                fillRule="nonzero"
                d="M.65.64c-.2.2-.2.51 0 .7L7.24 7.5.65 13.66c-.2.19-.2.5 0 .7.21.19.55.19.75 0l6.95-6.5c.1-.1.15-.22.15-.35a.49.49 0 0 0-.15-.35L1.4.66A.54.54 0 0 0 .65.64z"
              ></path>
            </svg>
          </button>
        </li>
      </ul>
    </nav>
  );
};

export default Pagination;
