const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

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

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}/my-list/add`, {
      method: "POST",
      headers: getAuthHeaders(token, true),
      body: JSON.stringify({ movieId }),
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

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}/my-list/remove`, {
      method: "DELETE",
      headers: getAuthHeaders(token, true),
      body: JSON.stringify({ movieId }),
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

  const res = await fetch(`${BASE_URL}/my-list`, {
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

  try {
    await fetch(`${BASE_URL}/watch-history/save`, {
      method: "POST",
      headers: getAuthHeaders(token, true),
      body: JSON.stringify({ movieId, progress }),
    });
  } catch {
    // Ignore background progress save network errors
  }
};

export const getProgress = async (movieId: number) => {
  const token = getAuthToken();
  if (!token) return null;

  try {
    const res = await fetch(`${BASE_URL}/watch-history/${movieId}`, {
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

  try {
    const res = await fetch(`${BASE_URL}/watch-history/list`, {
      headers: getAuthHeaders(token),
    });
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
};
