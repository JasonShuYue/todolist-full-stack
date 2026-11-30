export class ApiError extends Error {
  code: string;
  requestId?: string;

  constructor(code: string, message: string, requestId?: string) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.requestId = requestId;
  }
}

type ApiErrorBody = {
  code?: unknown;
  message?: unknown;
};

// Keep the API contract unchanged; translate known failures at the UI boundary.
const errorMessages: Record<string, string> = {
  "Email already exists": "该邮箱已注册，请直接登录",
  "Invalid email or password": "邮箱或密码不正确",
  "Invalid register body": "请填写有效邮箱，密码至少需要 6 位",
  "Invalid login body": "请填写有效邮箱，密码至少需要 6 位",
  "Title is required": "请填写任务标题，并选择有效的优先级",
  "Invalid todo update": "请检查任务标题和优先级后重试",
};

const errorCodeMessages: Record<string, string> = {
  UNAUTHORIZED: "登录已过期，请重新登录",
  TODO_NOT_FOUND: "任务不存在或已被删除，请刷新列表",
  INVALID_QUERY: "筛选条件有误，请重新选择",
  INVALID_PARAMS: "任务信息有误，请刷新后重试",
  INTERNAL_SERVER_ERROR: "服务暂时不可用，请稍后重试",
};

export async function assertOk(response: Response, fallbackMessage: string) {
  if (response.ok) {
    return;
  }

  const requestId = response.headers.get("X-Request-Id") ?? undefined;

  try {
    const errorBody = (await response.json()) as ApiErrorBody;
    const code =
      typeof errorBody.code === "string" ? errorBody.code : "UNKNOWN_ERROR";
    const serverMessage = typeof errorBody.message === "string" ? errorBody.message : "";
    const message = errorMessages[serverMessage] ?? errorCodeMessages[code] ?? fallbackMessage;

    throw new ApiError(code, message, requestId);
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    throw new ApiError("UNKNOWN_ERROR", fallbackMessage, requestId);
  }
}
