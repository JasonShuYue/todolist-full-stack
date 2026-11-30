import type { FormEvent } from "react";

type AuthMode = "login" | "register";

type AuthFormProps = {
  authError: string;
  authMode: AuthMode;
  email: string;
  isSubmitting: boolean;
  password: string;
  onEmailChange: (email: string) => void;
  onPasswordChange: (password: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onToggleMode: () => void;
};

export function AuthForm({
  authError,
  authMode,
  email,
  isSubmitting,
  password,
  onEmailChange,
  onPasswordChange,
  onSubmit,
  onToggleMode,
}: AuthFormProps) {
  return (
    <>
      <form className="auth-form" onSubmit={onSubmit}>
        <label htmlFor="email">邮箱地址</label>
        <input
          id="email"
          autoComplete="email"
          required
          type="email"
          value={email}
          onChange={(event) => onEmailChange(event.target.value)}
          placeholder="you@example.com"
          disabled={isSubmitting}
        />
        <label htmlFor="password">密码</label>
        <input
          id="password"
          autoComplete={authMode === "login" ? "current-password" : "new-password"}
          required
          type="password"
          value={password}
          onChange={(event) => onPasswordChange(event.target.value)}
          placeholder="请输入密码"
          disabled={isSubmitting}
        />
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting
            ? authMode === "login"
              ? "正在登录…"
              : "正在创建…"
            : authMode === "login"
              ? "登录"
              : "创建账号"}
        </button>
      </form>

      <button type="button" className="auth-mode-button" disabled={isSubmitting} onClick={onToggleMode}>
        {authMode === "login"
          ? "还没有账号？立即注册"
          : "已有账号？返回登录"}
      </button>

      <p className="auth-feedback error-message" role="alert">{authError}</p>
    </>
  );
}
