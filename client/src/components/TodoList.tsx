import type { Todo, TodoPriority } from "../api/todos";
import { TodoItem } from "./TodoItem";

type TodoListProps = {
  todos: Todo[];
  busyTodoId: number | null;
  onToggleTodo: (todo: Todo) => void;
  onUpdateTodoDetails: (todo: Todo, nextTitle: string, nextPriority: TodoPriority) => Promise<boolean>;
  onDeleteTodo: (todoId: number) => void;
};

export function TodoList({
  todos,
  busyTodoId,
  onToggleTodo,
  onUpdateTodoDetails,
  onDeleteTodo,
}: TodoListProps) {
  if (todos.length === 0) {
    return <div className="empty-state"><span aria-hidden="true">✓</span><h3>留一点空间，专注当下</h3><p>暂无任务。添加一项新任务，或试试其他筛选条件。</p></div>;
  }

  return (
    <ul className="todo-list">
      {todos.map((todo) => (
        <TodoItem
          key={todo.id}
          todo={todo}
          isBusy={busyTodoId !== null}
          onToggle={onToggleTodo}
          onUpdateDetails={onUpdateTodoDetails}
          onDelete={onDeleteTodo}
        />
      ))}
    </ul>
  );
}
