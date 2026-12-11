import "server-only";

const SPOTIFY_API_URL = "https://api.spotify.com/v1";

export class SpotifyApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly details: unknown,
    public readonly retryAfter: number | null = null,
  ) {
    super(`Spotify API request failed (${status})`);
    this.name = "SpotifyApiError";
  }
}

export async function spotifyRequest<T = unknown>(
  accessToken: string,
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  if (!accessToken) {
    throw new SpotifyApiError(401, "Missing access token");
  }

  const url = new URL(
    endpoint.startsWith("https://")
      ? endpoint
      : `${SPOTIFY_API_URL}/${endpoint.replace(/^\/+/, "")}`,
  );

  // Prevent access tokens from being sent to other domains.
  if (
    url.origin !== "https://api.spotify.com" ||
    !url.pathname.startsWith("/v1/")
  ) {
    throw new Error("Invalid Spotify API endpoint");
  }

  const headers = new Headers(options.headers);

  headers.set("Authorization", `Bearer ${accessToken}`);

  if (typeof options.body === "string" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, {
    ...options,
    headers,
    cache: "no-store",
    redirect: "error",
  });

  const text = await response.text();

  let data: unknown = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const retryHeader = response.headers.get("Retry-After");
    const retryAfter = retryHeader === null ? null : Number(retryHeader);

    throw new SpotifyApiError(
      response.status,
      data,
      retryAfter !== null && Number.isFinite(retryAfter) ? retryAfter : null,
    );
  }

  return data as T;
}
