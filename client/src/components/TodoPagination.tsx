import type { Dispatch, SetStateAction } from "react";

type TodoPaginationProps = {
  page: number;
  total: number;
  totalPages: number;
  onPageChange: Dispatch<SetStateAction<number>>;
};

export function TodoPagination({
  page,
  total,
  totalPages,
  onPageChange,
}: TodoPaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <div className="todo-pagination">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange((currentPage) => currentPage - 1)}
      >
        上一页
      </button>

      <span>
        第 {page} / {totalPages} 页 · 共 {total} 项
      </span>

      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange((currentPage) => currentPage + 1)}
      >
        下一页
      </button>
    </div>
  );
}
