
import { getServerSession } from "next-auth";
import { authOptions } from "@/server/auth/options";

import {
  LIKED_SONGS_PLAYLIST_ID,
  type SpotifyPlaylist,
} from "@/shared/types/spotify";

import {
  getSpotifyProfile,
  getUserPlaylists,
  getSavedTrackCount,
} from "@/server/spotify/client";

import {
  ApiError,
  handleApiError,
} from "@/server/http/errors";

type SpotifyUserResponse = {
  id: string;
};

type SpotifyImage = {
  url: string;
  height?: number | null;
  width?: number | null;
};

type SpotifyPlaylistFromApi = {
  id: string;
  name: string;
  collaborative?: boolean;
  public?: boolean | null;

  owner?: {
    id?: string;
    display_name?: string;
  };

  images?: SpotifyImage[];

  external_urls?: {
    spotify?: string;
  };

  items?: {
    total?: number;
  };

  tracks?: {
    total?: number;
  };
};

export async function POST() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.accessToken) {
      throw new ApiError(401, "Unauthorized");
    }

    const accessToken = session.accessToken;

    const [profile, playlists, likedSongsTotal] =
      await Promise.all([
        getSpotifyProfile(accessToken),
        getUserPlaylists(accessToken),

        getSavedTrackCount(accessToken).catch(() => {
          console.warn(
            "[Spotify] Could not load liked songs count",
          );

          return 0;
        }),
      ]);

    const me = profile as SpotifyUserResponse;

    const allPlaylists =
      playlists as SpotifyPlaylistFromApi[];

    if (!me?.id) {
      throw new ApiError(502, "Invalid Spotify profile");
    }

    const filtered = allPlaylists.filter((playlist) => {
      const isOwner = playlist.owner?.id === me.id;

      const isCollaborative =
        playlist.collaborative === true;

      return isOwner || isCollaborative;
    });

    const likedSongsPlaylist: SpotifyPlaylist = {
      id: LIKED_SONGS_PLAYLIST_ID,
      name: "Liked Songs",
      images: [],

      external_urls: {
        spotify:
          "https://open.spotify.com/collection/tracks",
      },

      tracks: {
        total: likedSongsTotal,
      },

      isLikedSongs: true,
    };

    return Response.json({
      items: [likedSongsPlaylist, ...filtered],
      total: filtered.length + 1,
      hidden: allPlaylists.length - filtered.length,
    });
  } catch (error: unknown) {
    return handleApiError(error, "Spotify Playlists");
  }
}
