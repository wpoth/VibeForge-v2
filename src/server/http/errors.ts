import "server-only";

import { SpotifyApiError } from "@/server/spotify/request";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function handleApiError(error: unknown, context: string): Response {
  if (error instanceof ApiError) {
    return Response.json(
      {
        error: true,
        message: error.message,
      },
      { status: error.status },
    );
  }

  if (error instanceof SpotifyApiError) {
    const headers = new Headers();

    if (error.retryAfter !== null) {
      headers.set("Retry-After", String(error.retryAfter));
    }

    const messages: Record<number, string> = {
      400: "Invalid Spotify request",
      401: "Spotify authentication required",
      403: "Spotify access denied",
      404: "Spotify resource not found",
      429: "Spotify rate limit exceeded",
      500: "Spotify server error",
      502: "Spotify service unavailable",
      503: "Spotify service unavailable",
    };

    console.warn(`[${context}] Spotify request failed (${error.status})`);

    return Response.json(
      {
        error: true,
        message: messages[error.status] ?? "Spotify request failed",
      },
      {
        status: error.status,
        headers,
      },
    );
  }

  console.error(
    `[${context}] Unexpected error`,
    error instanceof Error ? error.name : "Unknown error",
  );

  return Response.json(
    {
      error: true,
      message: "Internal server error",
    },
    { status: 500 },
  );
}
