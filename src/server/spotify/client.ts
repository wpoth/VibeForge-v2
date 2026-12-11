import "server-only";

import { spotifyRequest } from "./request";

type SpotifyPagingResponse<T> = {
  items?: T[];
  next?: string | null;
  total?: number;
  limit?: number;
  offset?: number;
};

async function getAllPages<T>(
  accessToken: string,
  endpoint: string,
): Promise<T[]> {
  const items: T[] = [];
  const visited = new Set<string>();

  let url: string | null = endpoint;

  while (url) {
    if (visited.has(url)) {
      throw new Error("Spotify pagination loop detected");
    }

    visited.add(url);

    const data: SpotifyPagingResponse<T> = await spotifyRequest<
      SpotifyPagingResponse<T>
    >(accessToken, url);

    if (!Array.isArray(data.items)) {
      throw new Error("Invalid Spotify response: missing items");
    }

    items.push(...data.items);
    url = data.next ?? null;
  }

  return items;
}

export async function getSpotifyProfile(accessToken: string) {
  return spotifyRequest(accessToken, "/me");
}

export async function getUserPlaylists(accessToken: string) {
  return getAllPages<unknown>(accessToken, "/me/playlists?limit=50");
}

export async function getPlaylistItems(
  accessToken: string,
  playlistId: string,
) {
  return getAllPages<unknown>(
    accessToken,
    `/playlists/${encodeURIComponent(playlistId)}/items?limit=100`,
  );
}

export async function getSavedTracksPage({
  accessToken,
  limit = 50,
  offset = 0,
}: {
  accessToken: string;
  limit?: number;
  offset?: number;
}) {
  const safeLimit = Math.min(Math.max(limit, 1), 50);
  const safeOffset = Math.max(offset, 0);

  const params = new URLSearchParams({
    limit: String(safeLimit),
    offset: String(safeOffset),
  });

  const data = await spotifyRequest<SpotifyPagingResponse<unknown>>(
    accessToken,
    `/me/tracks?${params.toString()}`,
  );

  if (!Array.isArray(data.items)) {
    throw new Error("Invalid Spotify response: missing saved tracks");
  }

  return {
    items: data.items,
    total: data.total ?? data.items.length,
    limit: safeLimit,
    offset: safeOffset,
    nextOffset: data.next ? safeOffset + safeLimit : null,
    hasMore: Boolean(data.next),
  };
}

export async function getSavedTrackCount(accessToken: string) {
  const data = await spotifyRequest<SpotifyPagingResponse<unknown>>(
    accessToken,
    "/me/tracks?limit=1",
  );

  return data.total ?? 0;
}
