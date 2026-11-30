import { useState } from "react";
import type { FormEvent } from "react";
import type { Todo, TodoPriority } from "../api/todos";

type TodoItemProps = {
  todo: Todo;
  isBusy: boolean;
  onToggle: (todo: Todo) => void;
  onUpdateDetails: (todo: Todo, nextTitle: string, nextPriority: TodoPriority) => Promise<boolean>;
  onDelete: (todoId: number) => void;
};

export function TodoItem({
  todo,
  isBusy,
  onToggle,
  onUpdateDetails,
  onDelete,
}: TodoItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(todo.title);
  const [draftPriority, setDraftPriority] = useState<TodoPriority>(todo.priority);

  function handleStartEditing() {
    if (isBusy) {
      return;
    }

    setDraftTitle(todo.title);
    setDraftPriority(todo.priority);
    setIsEditing(true);
  }

  function handleCancelEditing() {
    setDraftTitle(todo.title);
    setDraftPriority(todo.priority);
    setIsEditing(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (await onUpdateDetails(todo, draftTitle, draftPriority)) setIsEditing(false);
  }

  return (
    <li className="todo-item">
      {isEditing ? (
        <form className="todo-edit-form" onSubmit={handleSubmit}>
          <input
            value={draftTitle}
            onChange={(event) => setDraftTitle(event.target.value)}
            aria-label="任务标题"
            required
            autoFocus
            disabled={isBusy}
          />
          <select
            aria-label="优先级"
            value={draftPriority}
            onChange={(event) => setDraftPriority(event.target.value as TodoPriority)}
            disabled={isBusy}
          >
            <option value="low">低优先级</option>
            <option value="normal">普通优先级</option>
            <option value="high">高优先级</option>
          </select>
          <button type="submit" disabled={isBusy}>
            {isBusy ? "正在保存…" : "保存"}
          </button>
          <button type="button" onClick={handleCancelEditing} disabled={isBusy}>
            取消
          </button>
        </form>
      ) : (
        <>
          <label className="todo-content">
            <input
              type="checkbox"
              checked={todo.completed}
              onChange={() => onToggle(todo)}
              disabled={isBusy}
            />
            <span
              className={todo.completed ? "todo-title completed" : "todo-title"}
            >
              {todo.title}
            </span>
          </label>

          <span className={`todo-priority todo-priority-${todo.priority}`}>
            {{ low: "低", normal: "普通", high: "高" }[todo.priority]}
          </span>

          <div className="todo-actions">
            <button type="button" onClick={handleStartEditing} disabled={isBusy}>
              编辑
            </button>
            <button
              className="delete-button"
              type="button"
              onClick={() => onDelete(todo.id)}
              disabled={isBusy}
            >
              删除
            </button>
          </div>
        </>
      )}
    </li>
  );
}
