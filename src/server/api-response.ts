import { AppError } from "@/server/domain";

export type ApiErrorDetails = unknown;

export function apiSuccess<T>(message: string, data: T, status = 200, meta?: Record<string, unknown>) {
  return Response.json({
    success: true,
    message,
    data,
    ...(meta ? { meta } : {}),
  }, { status });
}

export function apiFailure(message: string, code: string, status: number, details: ApiErrorDetails = null) {
  return Response.json({
    success: false,
    message,
    error: { code, details },
  }, { status });
}

export function apiError(error: unknown, fallbackMessage = "An unexpected error occurred.") {
  if (error instanceof AppError) {
    return apiFailure(error.message, "REQUEST_ERROR", 400);
  }
  return apiFailure(fallbackMessage, "INTERNAL_SERVER_ERROR", 500);
}
