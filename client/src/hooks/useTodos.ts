import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { ApiError } from "../api/errors";
import {
  createTodo,
  deleteTodo,
  fetchTodos,
  updateTodo,
  type Todo,
  type TodoFilter,
  type TodoPriority,
} from "../api/todos";

export function getInitialFilter(): TodoFilter {
  const status = new URLSearchParams(window.location.search).get("status");

  if (status === "active" || status === "completed") {
    return status;
  }

  return "all";
}

export function getInitialSearch() {
  return new URLSearchParams(window.location.search).get("search") ?? "";
}

export function getInitialPage() {
  const page = Number(new URLSearchParams(window.location.search).get("page"));

  if (Number.isInteger(page) && page > 0) {
    return page;
  }

  return 1;
}

function getErrorMessage(error: unknown, fallbackMessage: string) {
  if (error instanceof ApiError) {
    if (error.requestId !== undefined) {
      console.error("API error", {
        code: error.code,
        message: error.message,
        requestId: error.requestId,
      });
    }

    return error.message;
  }

  return fallbackMessage;
}

function isUnauthorizedError(error: unknown) {
  return error instanceof ApiError && error.code === "UNAUTHORIZED";
}

export function useTodos({
  enabled = true,
  onUnauthorized,
}: {
  enabled?: boolean;
  onUnauthorized?: () => void;
} = {}) {
  const hasCompletedInitialSearchSync = useRef(false);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<TodoPriority>("normal");
  const [filter, setFilterState] = useState<TodoFilter>(() =>
    getInitialFilter(),
  );
  const [search, setSearch] = useState(() => getInitialSearch());
  const [debouncedSearch, setDebouncedSearch] = useState(() =>
    getInitialSearch(),
  );
  const [page, setPage] = useState(() => getInitialPage());
  const [pageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [busyTodoId, setBusyTodoId] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  const handleApiError = useCallback((error: unknown, fallbackMessage: string) => {
    if (isUnauthorizedError(error)) {
      onUnauthorized?.();
      return;
    }

    setErrorMessage(getErrorMessage(error, fallbackMessage));
  }, [onUnauthorized]);

  const requestVersion = useRef(0);
  const viewVersion = useRef(0);
  const mutationPending = useRef(false);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [hasLoaded, setHasLoaded] = useState(false);

  function setFilter(nextFilter: TodoFilter) {
    setPage(1);
    setFilterState(nextFilter);
  }

  async function handleCreateTodo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() || mutationPending.current) return;
    mutationPending.current = true;
    setIsCreating(true);
    setErrorMessage("");
    // A read started before a write must not overwrite its result.
    requestVersion.current += 1;
    try {
      await createTodo(title.trim(), priority);
      setTitle("");
      setPriority("normal");
      setPage(1);
      setRefreshVersion((version) => version + 1);
    } catch (error) {
      handleApiError(error, "Failed to create todo");
      setRefreshVersion((version) => version + 1);
    } finally {
      mutationPending.current = false;
      setIsCreating(false);
    }
  }

  async function mutateTodo(todo: Todo, operation: () => Promise<unknown>, optimistic?: Todo) {
    if (mutationPending.current) return false;
    mutationPending.current = true;
    const view = viewVersion.current;
    requestVersion.current += 1;
    setBusyTodoId(todo.id);
    setErrorMessage("");
    if (optimistic) {
      setTodos((items) => items.map((item) => item.id === todo.id ? optimistic : item));
    }
    try {
      await operation();
      setRefreshVersion((version) => version + 1);
      return true;
    } catch (error) {
      if (view === viewVersion.current && optimistic) {
        setTodos((items) => items.map((item) => item.id === todo.id ? todo : item));
      }
      handleApiError(error, "Could not save the change. Please try again.");
      setRefreshVersion((version) => version + 1);
      return false;
    } finally {
      mutationPending.current = false;
      setBusyTodoId(null);
    }
  }

  async function handleToggleTodo(todo: Todo) {
    const nextTodo = { ...todo, completed: !todo.completed };
    await mutateTodo(todo, () => updateTodo(todo.id, { completed: nextTodo.completed }), nextTodo);
  }

  async function handleUpdateTodoDetails(todo: Todo, nextTitle: string, nextPriority: TodoPriority) {
    const trimmedTitle = nextTitle.trim();
    if (!trimmedTitle) return false;
    if (trimmedTitle === todo.title && nextPriority === todo.priority) return true;
    const nextTodo = { ...todo, title: trimmedTitle, priority: nextPriority };
    return mutateTodo(todo, () => updateTodo(todo.id, {
      title: trimmedTitle,
      priority: nextPriority,
    }), nextTodo);
  }

  async function handleDeleteTodo(todoId: number) {
    const todo = todos.find((item) => item.id === todoId);
    if (todo) await mutateTodo(todo, () => deleteTodo(todoId));
  }

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      if (hasCompletedInitialSearchSync.current) {
        setPage(1);
      } else {
        hasCompletedInitialSearchSync.current = true;
      }

      setDebouncedSearch(search);
    }, 300);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [search]);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const version = ++requestVersion.current;
    viewVersion.current += 1;
    async function load() {
      setIsLoading(true);
      try {
        const data = await fetchTodos(filter, debouncedSearch, page, pageSize, controller.signal);
        if (version !== requestVersion.current) return;
        setTodos(data.items);
        setTotal(data.total);
        setTotalPages(data.totalPages);
        setPage(data.page);
      } catch (error) {
        if (!controller.signal.aborted && version === requestVersion.current) {
          handleApiError(error, "Failed to load todos");
        }
      } finally {
        if (version === requestVersion.current && !controller.signal.aborted) {
          setIsLoading(false);
          setHasLoaded(true);
        }
      }
    }
    void load();
    return () => {
      controller.abort();
      requestVersion.current += 1;
    };
  }, [enabled, filter, debouncedSearch, page, pageSize, refreshVersion, handleApiError]);

  useEffect(() => {
    const searchParams = new URLSearchParams();
    const trimmedSearch = debouncedSearch.trim();

    if (filter !== "all") {
      searchParams.set("status", filter);
    }

    if (trimmedSearch.length > 0) {
      searchParams.set("search", trimmedSearch);
    }

    if (page > 1) {
      searchParams.set("page", String(page));
    }

    const queryString = searchParams.toString();
    const nextUrl = queryString
      ? `${window.location.pathname}?${queryString}`
      : window.location.pathname;

    window.history.replaceState(null, "", nextUrl);
  }, [filter, debouncedSearch, page]);

  return {
    todos,
    title,
    priority,
    filter,
    search,
    page,
    total,
    totalPages,
    isLoading: enabled && isLoading,
    hasLoaded,
    isCreating,
    busyTodoId,
    errorMessage,
    setTitle,
    setPriority,
    setFilter,
    setSearch,
    setPage,
    handleCreateTodo,
    handleToggleTodo,
    handleUpdateTodoDetails,
    handleDeleteTodo,
  };
}
