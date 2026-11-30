import type { FormEvent } from "react";
import type { TodoPriority } from "../api/todos";

type TodoFormProps = {
  title: string;
  priority: TodoPriority;
  isSubmitting: boolean;
  onTitleChange: (title: string) => void;
  onPriorityChange: (priority: TodoPriority) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function TodoForm({
  title,
  priority,
  isSubmitting,
  onTitleChange,
  onPriorityChange,
  onSubmit,
}: TodoFormProps) {
  return (
    <form className="todo-form" onSubmit={onSubmit}>
      <input
        value={title}
        onChange={(event) => onTitleChange(event.target.value)}
        aria-label="新任务"
        placeholder="接下来，你想完成什么？"
        required
        disabled={isSubmitting}
      />
      <select
        aria-label="优先级"
        value={priority}
        onChange={(event) => onPriorityChange(event.target.value as TodoPriority)}
        disabled={isSubmitting}
      >
        <option value="low">低优先级</option>
        <option value="normal">普通优先级</option>
        <option value="high">高优先级</option>
      </select>
      <button type="submit" disabled={isSubmitting || !title.trim()}>
        {isSubmitting ? "正在添加…" : "添加任务"}
      </button>
    </form>
  );
}
