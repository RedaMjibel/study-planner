import axios from "axios";

export const http = axios.create({ baseURL: "/api" });

/** Deletes something. Answers with the id that brings it back. */
export const remove = async (path: string) => (await http.delete<{ undo: string }>(path)).data.undo;

let onSessionEnded = () => {};
export const setSessionEndedHandler = (handler: () => void) => {
  onSessionEnded = handler;
};

// A 401 outside the sign-in calls means the session has expired.
http.interceptors.response.use(undefined, (error) => {
  if (axios.isAxiosError(error) && error.response?.status === 401 && !error.config?.url?.startsWith("/auth/")) {
    onSessionEnded();
  }
  return Promise.reject(error);
});

export type ApiError = { message: string; fields: Record<string, string>; status?: number };

export const toApiError = (error: unknown): ApiError => {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: unknown; fields?: Record<string, string> } | undefined;
    if (typeof data?.message === "string") {
      return { message: data.message, fields: data.fields ?? {}, status: error.response?.status };
    }
    // No readable answer: the server is off, or Vite couldn't reach it.
    return { message: "Can't reach the server. Check that it's running, then try again.", fields: {}, status: error.response?.status };
  }
  return { message: "Something went wrong. Please try again.", fields: {} };
};
