
import { getServerSession } from "next-auth";
import { authOptions } from "@/server/auth/options";
import { getSpotifyProfile } from "@/server/spotify/client";
import {
  ApiError,
  handleApiError,
} from "@/server/http/errors";

export async function POST() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.accessToken) {
      throw new ApiError(401, "Unauthorized");
    }

    const profile = await getSpotifyProfile(
      session.accessToken,
    );

    return Response.json(profile);
  } catch (error: unknown) {
    return handleApiError(error, "Spotify Profile");
  }
}
