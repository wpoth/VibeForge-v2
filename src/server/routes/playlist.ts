
import { getServerSession } from "next-auth";
import { authOptions } from "@/server/auth/options";
import { spotifyRequest } from "@/server/spotify/request";

import {
  ApiError,
  handleApiError,
} from "@/server/http/errors";

type SpotifyArtist = {
  name: string;
};

type SpotifyTrack = {
  id?: string;
  uri?: string;
  name?: string;
  artists?: SpotifyArtist[];
  album?: unknown;
};

type SpotifyPlaylistItem = {
  added_at?: string | null;
  added_by?: {
    id?: string;
  } | null;
  track?: SpotifyTrack | null;
  item?: SpotifyTrack | null;
};

type SpotifyPlaylistResponse = {
  id: string;
  name: string;
  snapshot_id: string;
  tracks?: {
    items?: SpotifyPlaylistItem[];
  };
  items?: {
    items?: SpotifyPlaylistItem[];
  };
};

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.accessToken) {
      throw new ApiError(401, "Unauthorized");
    }

    const body = await req.json().catch(() => null);
    const playlistId = body?.playlistId;

    if (
      typeof playlistId !== "string" ||
      !playlistId.trim()
    ) {
      throw new ApiError(
        400,
        "Invalid or missing playlistId",
      );
    }

    const data =
      await spotifyRequest<SpotifyPlaylistResponse>(
        session.accessToken,
        `/playlists/${encodeURIComponent(playlistId)}`,
      );

    const items =
      data.items?.items ??
      data.tracks?.items ??
      [];

    return Response.json({
      id: data.id,
      name: data.name,
      snapshot_id: data.snapshot_id,

      items: items.map((item, index) => {
        const track = item.track ?? item.item;

        return {
          position: index,
          added_at: item.added_at,
          added_by: item.added_by,

          track: {
            id: track?.id,
            uri: track?.uri,
            name: track?.name,
            artists:
              track?.artists?.map((artist) => ({
                name: artist.name,
              })) ?? [],
            album: track?.album,
          },
        };
      }),
    });
  } catch (error: unknown) {
    return handleApiError(error, "Spotify Playlist");
  }
}
