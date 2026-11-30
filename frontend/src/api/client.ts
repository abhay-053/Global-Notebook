import axios from "axios";

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 100_000,
});

export function getErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<{ message?: string; validationErrors?: Record<string, string> }>(error)) {
    const validationMessage = error.response?.data.validationErrors
      ? Object.values(error.response.data.validationErrors).join(" ")
      : undefined;
    return validationMessage || error.response?.data.message || error.message || fallback;
  }
  return error instanceof Error ? error.message : fallback;
}

export default apiClient;
