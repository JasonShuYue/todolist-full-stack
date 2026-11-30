import "./App.css";
import { AuthForm } from "./components/AuthForm";
import { TodoForm } from "./components/TodoForm";
import { TodoList } from "./components/TodoList";
import { TodoPagination } from "./components/TodoPagination";
import { TodoToolbar } from "./components/TodoToolbar";
import { useAuth } from "./hooks/useAuth";
import { useTodos } from "./hooks/useTodos";

function SiteFooter() {
  return (
    <footer className="site-footer">
      <a
        href="https://beian.miit.gov.cn/"
        target="_blank"
        rel="noreferrer"
      >
        浙ICP备2026082311号
      </a>
    </footer>
  );
}

function App() {
  const {
    authError,
    authMode,
    currentUser,
    email,
    isAuthenticated,
    isLoggingIn,
    password,
    handleAuthSubmit,
    handleLogout,
    handleUnauthorized,
    setEmail,
    setPassword,
    toggleAuthMode,
  } = useAuth();

  if (!isAuthenticated) {
    return (
      <main className="app auth-app">
        <section className="auth-shell">
          <div className="auth-story">
            <div className="brand"><span className="brand-mark">✓</span> daylist<span className="brand-dot">.</span></div>
            <div><p className="eyebrow">LESS NOISE. MORE FOCUS.</p><h1>Make room for<br />what matters.</h1><p className="story-description">A clear space for your tasks, your plans,<br />and the small wins along the way.</p></div>
            <div className="story-note"><span>01 —</span> One task at a time.</div>
          </div>
          <div className="auth-card">
          <p className="eyebrow">YOUR PERSONAL WORKSPACE</p>
          <h2>{authMode === "login" ? "Welcome back." : "A fresh start."}</h2>
          <p className="auth-description">{authMode === "login" ? "Log in and pick up where you left off." : "Create an account to make space for your plans."}</p>

          <AuthForm
            authError={authError}
            authMode={authMode}
            email={email}
            isSubmitting={isLoggingIn}
            password={password}
            onEmailChange={setEmail}
            onPasswordChange={setPassword}
            onSubmit={(event) => void handleAuthSubmit(event)}
            onToggleMode={toggleAuthMode}
          />
          </div>
        </section>
        <SiteFooter />
      </main>
    );
  }

  return <Workspace key={currentUser?.id} email={currentUser?.email} handleLogout={handleLogout} handleUnauthorized={handleUnauthorized} />;
}

function Workspace({ email, handleLogout, handleUnauthorized }: {
  email?: string;
  handleLogout: () => void;
  handleUnauthorized: () => void;
}) {
  const {
    todos,
    title,
    priority,
    filter,
    search,
    page,
    total,
    totalPages,
    isLoading,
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
  } = useTodos({
    enabled: true,
    onUnauthorized: handleUnauthorized,
  });

  return (
    <main className="app">
      <section className="todo-panel">
        <div className="todo-header">
          <div className="brand"><span className="brand-mark">✓</span> daylist<span className="brand-dot">.</span></div>
          <div className="auth-summary">
            {email && <span title={email}>{email}</span>}
            <button type="button" onClick={handleLogout}>
              Log out
            </button>
          </div>
        </div>

        <div className="workspace-heading"><p className="eyebrow">A LITTLE PROGRESS, EVERY DAY</p><h1>My tasks<span>.</span></h1><p>Clear your mind. Start with one thing.</p></div>
        <div className="task-card">
        <TodoForm
          title={title}
          priority={priority}
          isSubmitting={isCreating}
          onTitleChange={setTitle}
          onPriorityChange={setPriority}
          onSubmit={handleCreateTodo}
        />

        <TodoToolbar
          filter={filter}
          search={search}
          onFilterChange={setFilter}
          onSearchChange={setSearch}
        />

        {errorMessage && <p className="error-message">{errorMessage}</p>}

        <div className="list-heading"><span>{total} {total === 1 ? "task" : "tasks"} in this view</span><span role="status">{isLoading ? "Updating…" : ""}</span></div>
        <div className="list-region" aria-busy={isLoading}>
        {!hasLoaded ? <div className="list-placeholder">Loading your tasks…</div> : (
          <TodoList
            todos={todos}
            busyTodoId={isCreating ? -1 : busyTodoId}
            onToggleTodo={(todo) => void handleToggleTodo(todo)}
            onUpdateTodoDetails={handleUpdateTodoDetails}
            onDeleteTodo={(todoId) => void handleDeleteTodo(todoId)}
          />
        )}
        </div>

        <TodoPagination
          page={page}
          total={total}
          totalPages={totalPages}
          onPageChange={setPage}
        />
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}

export default App;
