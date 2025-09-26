import { QueryClient, QueryFunction } from "@tanstack/react-query";

// Enhanced error parsing for better user messages
async function parseErrorMessage(res: Response): Promise<string> {
  try {
    const text = await res.text();
    if (!text) return res.statusText;
    
    // Try to parse as JSON first
    try {
      const parsed = JSON.parse(text);
      return parsed.message || parsed.error || text;
    } catch {
      return text;
    }
  } catch {
    return res.statusText;
  }
}

// Enhanced error class with more context
class APIError extends Error {
  constructor(
    public status: number,
    public statusText: string,
    message: string,
    public isNetworkError: boolean = false
  ) {
    super(message);
    this.name = 'APIError';
  }
  
  // User-friendly error messages
  getUserMessage(): string {
    switch (this.status) {
      case 400:
        return this.message || 'Некорректные данные. Проверьте введённую информацию.';
      case 401:
        return 'Требуется авторизация. Пожалуйста, войдите в систему.';
      case 403:
        return 'Доступ запрещён. У вас нет прав для выполнения этого действия.';
      case 404:
        return 'Запрашиваемый ресурс не найден.';
      case 409:
        return this.message || 'Конфликт данных. Возможно, голос уже был подан.';
      case 422:
        return this.message || 'Ошибка валидации данных.';
      case 500:
        return 'Внутренняя ошибка сервера. Попробуйте позже.';
      case 503:
        return 'Сервис временно недоступен. Попробуйте позже.';
      default:
        if (this.isNetworkError) {
          return 'Проблемы с подключением к сети. Проверьте интернет-соединение.';
        }
        return this.message || 'Произошла неожиданная ошибка.';
    }
  }
}

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const message = await parseErrorMessage(res);
    throw new APIError(res.status, res.statusText, message);
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  try {
    const res = await fetch(url, {
      method,
      headers: data ? { "Content-Type": "application/json" } : {},
      body: data ? JSON.stringify(data) : undefined,
      credentials: "include",
    });

    await throwIfResNotOk(res);
    return res;
  } catch (error) {
    // Handle network errors (connection issues, timeouts, etc.)
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new APIError(0, 'Network Error', 'Проблемы с подключением к серверу', true);
    }
    // Re-throw API errors as-is
    throw error;
  }
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    try {
      const res = await fetch(queryKey.join("/") as string, {
        credentials: "include",
      });

      if (unauthorizedBehavior === "returnNull" && res.status === 401) {
        return null;
      }

      await throwIfResNotOk(res);
      return await res.json();
    } catch (error) {
      // Handle network errors for queries
      if (error instanceof TypeError && error.message.includes('fetch')) {
        throw new APIError(0, 'Network Error', 'Проблемы с подключением к серверу', true);
      }
      throw error;
    }
  };

// Enhanced retry logic
function shouldRetry(failureCount: number, error: unknown): boolean {
  // Don't retry client errors (4xx) except for 408 (timeout) and 429 (rate limit)
  if (error instanceof APIError) {
    if (error.status >= 400 && error.status < 500) {
      return error.status === 408 || error.status === 429;
    }
    // Retry server errors (5xx) and network errors
    return error.status >= 500 || error.isNetworkError;
  }
  // Retry network errors up to 3 times
  return failureCount < 3;
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000, // 5 minutes
      retry: shouldRetry,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000), // Exponential backoff
    },
    mutations: {
      retry: (failureCount, error) => {
        // Only retry mutations for network errors and server errors
        if (error instanceof APIError) {
          return (error.status >= 500 || error.isNetworkError) && failureCount < 2;
        }
        return false;
      },
      retryDelay: 1000,
    },
  },
});

// Export APIError for use in components
export { APIError };
