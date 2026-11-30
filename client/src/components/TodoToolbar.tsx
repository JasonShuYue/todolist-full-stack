import type { TodoFilter } from "../api/todos";

type TodoToolbarProps = {
  filter: TodoFilter;
  search: string;
  onFilterChange: (filter: TodoFilter) => void;
  onSearchChange: (search: string) => void;
};

export function TodoToolbar({
  filter,
  search,
  onFilterChange,
  onSearchChange,
}: TodoToolbarProps) {
  return (
    <>
      <div className="todo-filters">
        <button
          type="button"
          aria-pressed={filter === "all"}
          className={filter === "all" ? "active" : ""}
          onClick={() => onFilterChange("all")}
        >
          全部
        </button>
        <button
          type="button"
          aria-pressed={filter === "active"}
          className={filter === "active" ? "active" : ""}
          onClick={() => onFilterChange("active")}
        >
          待完成
        </button>
        <button
          type="button"
          aria-pressed={filter === "completed"}
          className={filter === "completed" ? "active" : ""}
          onClick={() => onFilterChange("completed")}
        >
          已完成
        </button>
      </div>

      <div className="todo-search">
        <input
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          aria-label="搜索任务"
          placeholder="搜索任务…"
        />
        <button type="button" disabled={!search} onClick={() => onSearchChange("")}>
            清空
        </button>
      </div>
    </>
  );
}
