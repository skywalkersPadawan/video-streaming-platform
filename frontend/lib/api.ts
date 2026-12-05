import { getActiveProfile, type AvatarColor, type MaturityRating } from "./profile";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

function getActiveProfileId(): string | undefined {
  return getActiveProfile()?.id;
}

function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("access_token");
}

function getAuthHeaders(token: string, includeJson = false): HeadersInit {
  return includeJson
    ? {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      }
    : {
        Authorization: `Bearer ${token}`,
      };
}

export const addToMyList = async (movieId: number) => {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Please sign in to save to My List");
  }

  const profileId = getActiveProfileId();

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}/my-list/add`, {
      method: "POST",
      headers: getAuthHeaders(token, true),
      body: JSON.stringify(profileId ? { movieId, profileId } : { movieId }),
    });
  } catch {
    throw new Error("Unable to reach server. Make sure the backend is running.");
  }

  if (res.status === 401) {
    throw new Error("Session expired. Please sign in again.");
  }

  if (!res.ok) {
    throw new Error("Failed to add to My List");
  }

  return res.json();
};

export const removeFromMyList = async (movieId: number) => {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Please sign in to update My List");
  }

  const profileId = getActiveProfileId();

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}/my-list/remove`, {
      method: "DELETE",
      headers: getAuthHeaders(token, true),
      body: JSON.stringify(profileId ? { movieId, profileId } : { movieId }),
    });
  } catch {
    throw new Error("Unable to reach server. Make sure the backend is running.");
  }

  if (res.status === 401) {
    throw new Error("Session expired. Please sign in again.");
  }

  if (!res.ok) {
    throw new Error("Failed to remove from My List");
  }

  return res.json();
};

export const getMyList = async () => {
  const token = getAuthToken();
  if (!token) {
    throw new Error("User not logged in");
  }

  const profileId = getActiveProfileId();
  const query = profileId ? `?profileId=${encodeURIComponent(profileId)}` : "";

  const res = await fetch(`${BASE_URL}/my-list${query}`, {
    headers: getAuthHeaders(token),
  });

  if (!res.ok) {
    throw new Error("Failed to fetch list");
  }

  return res.json();
};

export const saveProgress = async (movieId: number, progress: number) => {
  const token = getAuthToken();
  if (!token) return;

  const profileId = getActiveProfileId();

  try {
    await fetch(`${BASE_URL}/watch-history/save`, {
      method: "POST",
      headers: getAuthHeaders(token, true),
      body: JSON.stringify(
        profileId ? { movieId, progress, profileId } : { movieId, progress },
      ),
    });
  } catch {
    // Ignore background progress save network errors
  }
};

export const getProgress = async (movieId: number) => {
  const token = getAuthToken();
  if (!token) return null;

  const profileId = getActiveProfileId();
  const query = profileId ? `?profileId=${encodeURIComponent(profileId)}` : "";

  try {
    const res = await fetch(`${BASE_URL}/watch-history/${movieId}${query}`, {
      headers: getAuthHeaders(token),
    });
    if (!res.ok) return null;

    const text = await res.text();
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
};

export type WatchHistoryItem = {
  movieId: number;
  progress: number;
  updatedAt: string;
};

export const getWatchHistory = async (): Promise<WatchHistoryItem[]> => {
  const token = getAuthToken();
  if (!token) return [];

  const profileId = getActiveProfileId();
  const query = profileId ? `?profileId=${encodeURIComponent(profileId)}` : "";

  try {
    const res = await fetch(`${BASE_URL}/watch-history/list${query}`, {
      headers: getAuthHeaders(token),
    });
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
};

export type ProfileItem = {
  id: string;
  name: string;
  userId: string;
  avatarColor: AvatarColor;
  isKids: boolean;
  maturityRating: MaturityRating;
  createdAt: string;
};

export type ProfilesResponse = {
  profiles: ProfileItem[];
  hasParentalPin: boolean;
};

async function parseErrorMessage(res: Response, fallback: string) {
  const data = (await res.json().catch(() => null)) as {
    message?: string | string[];
  } | null;
  const msg = Array.isArray(data?.message) ? data.message[0] : data?.message;
  return msg || fallback;
}

export const getProfiles = async (): Promise<ProfilesResponse> => {
  const token = getAuthToken();
  if (!token) throw new Error("User not logged in");

  const res = await fetch(`${BASE_URL}/profiles`, {
    headers: getAuthHeaders(token),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Failed to fetch profiles"));
  }
  return res.json();
};

export const createProfile = async (data: {
  name: string;
  avatarColor: AvatarColor;
  isKids: boolean;
  maturityRating: MaturityRating;
}): Promise<ProfileItem> => {
  const token = getAuthToken();
  if (!token) throw new Error("User not logged in");

  const res = await fetch(`${BASE_URL}/profiles`, {
    method: "POST",
    headers: getAuthHeaders(token, true),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Failed to create profile"));
  }
  return res.json();
};

export const updateProfile = async (
  id: string,
  data: Partial<{
    name: string;
    avatarColor: AvatarColor;
    isKids: boolean;
    maturityRating: MaturityRating;
  }>,
): Promise<ProfileItem> => {
  const token = getAuthToken();
  if (!token) throw new Error("User not logged in");

  const res = await fetch(`${BASE_URL}/profiles/${id}`, {
    method: "PATCH",
    headers: getAuthHeaders(token, true),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Failed to update profile"));
  }
  return res.json();
};

export const deleteProfile = async (id: string): Promise<void> => {
  const token = getAuthToken();
  if (!token) throw new Error("User not logged in");

  const res = await fetch(`${BASE_URL}/profiles/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(token),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Failed to delete profile"));
  }
};

export const setParentalPin = async (
  pin: string,
): Promise<{ hasParentalPin: boolean }> => {
  const token = getAuthToken();
  if (!token) throw new Error("User not logged in");

  const res = await fetch(`${BASE_URL}/profiles/pin`, {
    method: "POST",
    headers: getAuthHeaders(token, true),
    body: JSON.stringify({ pin }),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Failed to set PIN"));
  }
  return res.json();
};

export const verifyParentalPin = async (
  pin: string,
): Promise<{ valid: boolean }> => {
  const token = getAuthToken();
  if (!token) throw new Error("User not logged in");

  const res = await fetch(`${BASE_URL}/profiles/verify-pin`, {
    method: "POST",
    headers: getAuthHeaders(token, true),
    body: JSON.stringify({ pin }),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Incorrect PIN"));
  }
  return res.json();
};

export const clearParentalPin = async (
  pin: string,
): Promise<{ hasParentalPin: boolean }> => {
  const token = getAuthToken();
  if (!token) throw new Error("User not logged in");

  const res = await fetch(`${BASE_URL}/profiles/pin`, {
    method: "DELETE",
    headers: getAuthHeaders(token, true),
    body: JSON.stringify({ pin }),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Failed to remove PIN"));
  }
  return res.json();
};

export type CustomVideo = {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  streamUrl: string;
  thumbnail: string;
  createdAt: string;
};

export const uploadVideoFile = async (
  file: File,
): Promise<{ streamUrl: string }> => {
  const token = getAuthToken();
  if (!token) throw new Error("Please sign in to upload videos");

  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${BASE_URL}/videos/upload`, {
    method: "POST",
    headers: getAuthHeaders(token),
    body: formData,
  });

  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Failed to upload and transcode video"));
  }
  return res.json();
};

export const createVideo = async (data: {
  title: string;
  description: string;
  videoUrl: string;
  thumbnail: string;
}): Promise<CustomVideo> => {
  const token = getAuthToken();
  if (!token) throw new Error("Please sign in to publish a video");

  const res = await fetch(`${BASE_URL}/videos`, {
    method: "POST",
    headers: getAuthHeaders(token, true),
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Failed to save video metadata"));
  }
  return res.json();
};

export const getVideos = async (
  page = 1,
  limit = 20,
): Promise<CustomVideo[]> => {
  try {
    const res = await fetch(`${BASE_URL}/videos?page=${page}&limit=${limit}`);
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
};

export const getVideoById = async (id: string): Promise<CustomVideo | null> => {
  try {
    const res = await fetch(`${BASE_URL}/videos/${encodeURIComponent(id)}`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
};

export type AccountActivity = {
  email: string;
  createdAt: string;
  lastLoginAt: string | null;
  profileCount: number;
  myListCount: number;
  watchHistoryCount: number;
  uploadedVideosCount: number;
};

export const getAccountActivity = async (): Promise<AccountActivity | null> => {
  const token = getAuthToken();
  if (!token) return null;

  try {
    const res = await fetch(`${BASE_URL}/auth/activity`, {
      headers: getAuthHeaders(token),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
};
