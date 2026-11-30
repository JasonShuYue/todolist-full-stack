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
            <div><p className="eyebrow">少一点纷扰，多一点专注</p><h1>把时间留给<br />重要的事。</h1><p className="story-description">安放待办与计划，<br />也记录每一个小小的进步。</p></div>
            <div className="story-note"><span>01 —</span> 一次一件，慢慢完成。</div>
          </div>
          <div className="auth-card">
          <p className="eyebrow">你的专属任务空间</p>
          <h2>{authMode === "login" ? "欢迎回来" : "从这里开始"}</h2>
          <p className="auth-description">{authMode === "login" ? "登录账号，继续完成你的计划。" : "创建账号，让每一个计划都有着落。"}</p>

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
              退出登录
            </button>
          </div>
        </div>

        <div className="workspace-heading"><p className="eyebrow">每天，向前一点点</p><h1>我的待办<span>。</span></h1><p>理清思绪，从一件小事开始。</p></div>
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

        {errorMessage && <p className="error-message" role="alert">{errorMessage}</p>}

        <div className="list-heading"><span>当前共 {total} 项任务</span><span role="status">{isLoading ? "正在更新…" : ""}</span></div>
        <div className="list-region" aria-busy={isLoading}>
        {!hasLoaded ? <div className="list-placeholder">正在加载任务…</div> : (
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
