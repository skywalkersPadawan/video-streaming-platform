const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

export const addToMyList = async (movieId: number) => {
  const userId = localStorage.getItem("session");
  if (!userId) {
    throw new Error("Please sign in to save to My List");
  }

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}/my-list/add`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        userId,
        movieId,
      }),
    });
  } catch {
    throw new Error("Unable to reach server. Make sure the backend is running.");
  }

  if (!res.ok) {
    throw new Error("Failed to add to My List");
  }

  return res.json();
};

export const removeFromMyList = async (movieId: number) => {
  const userId = localStorage.getItem("session");
  if (!userId) {
    throw new Error("Please sign in to update My List");
  }

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}/my-list/remove`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        userId,
        movieId,
      }),
    });
  } catch {
    throw new Error("Unable to reach server. Make sure the backend is running.");
  }

  if (!res.ok) {
    throw new Error("Failed to remove from My List");
  }

  return res.json();
};

export const getMyList = async () => {
  const userId = localStorage.getItem("session");

  if (!userId) {
    throw new Error("User not logged in");
  }

  const res = await fetch(`${BASE_URL}/my-list/${userId}`);

  if (!res.ok) {
    throw new Error("Failed to fetch list");
  }

  return res.json();
};

export const saveProgress = async (movieId: number, progress: number) => {
  const userId = localStorage.getItem("session");
  if (!userId) return;

  await fetch(`${BASE_URL}/watch-history/save`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ userId, movieId, progress }),
  });
};

export const getProgress = async (movieId: number) => {
  const userId = localStorage.getItem("session");
  if (!userId) return null;

  try {
    const res = await fetch(`${BASE_URL}/watch-history/${userId}/${movieId}`);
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
  const userId = localStorage.getItem("session");

  if (!userId) return [];

  try {
    const res = await fetch(`${BASE_URL}/watch-history/list/${userId}`);
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
};
