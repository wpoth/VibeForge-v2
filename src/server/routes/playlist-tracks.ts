
import { getServerSession } from "next-auth";
import { authOptions } from "@/server/auth/options";

import {
  getPlaylistItems,
  getSavedTracksPage,
} from "@/server/spotify/client";

import {
  ApiError,
  handleApiError,
} from "@/server/http/errors";

import { LIKED_SONGS_PLAYLIST_ID } from "@/shared/types/spotify";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.accessToken) {
      throw new ApiError(401, "Unauthorized");
    }

    const accessToken = session.accessToken;
    const body = await req.json().catch(() => null);

    if (!body || typeof body !== "object") {
      throw new ApiError(400, "Invalid request body");
    }

    const {
      playlistId,
      limit = 50,
      offset = 0,
    } = body;

    if (
      typeof playlistId !== "string" ||
      !playlistId.trim()
    ) {
      throw new ApiError(
        400,
        "Invalid or missing playlistId",
      );
    }

    if (
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 50 ||
      !Number.isSafeInteger(offset) ||
      offset < 0
    ) {
      throw new ApiError(
        400,
        "Invalid pagination parameters",
      );
    }

    if (playlistId === LIKED_SONGS_PLAYLIST_ID) {
      const page = await getSavedTracksPage({
        accessToken,
        limit,
        offset,
      });

      return Response.json({
        success: true,
        isPaged: true,
        count: page.items.length,
        total: page.total,
        limit: page.limit,
        offset: page.offset,
        nextOffset: page.nextOffset,
        hasMore: page.hasMore,
        items: page.items,
      });
    }

    const items = await getPlaylistItems(
      accessToken,
      playlistId,
    );

    return Response.json({
      success: true,
      isPaged: false,
      count: items.length,
      total: items.length,
      nextOffset: null,
      hasMore: false,
      items,
    });
  } catch (error: unknown) {
    return handleApiError(error, "Spotify Playlist Tracks");
  }
}
