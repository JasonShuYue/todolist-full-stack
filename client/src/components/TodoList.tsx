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
    return <div className="empty-state"><span aria-hidden="true">✓</span><h3>A little space to focus.</h3><p>No tasks here. Add one above or try another filter.</p></div>;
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
