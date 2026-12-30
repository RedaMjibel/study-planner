import type { ProfileInput, User } from "../types/user";
import { http } from "./client";

export type Credentials = { email: string; password: string };

export const getMe = async () => (await http.get<User>("/auth/me")).data;
export const login = async (data: Credentials) => (await http.post<User>("/auth/login", data)).data;
export const register = async (data: Credentials & { name: string }) => (await http.post<User>("/auth/register", data)).data;
export const logout = async () => {
  await http.post("/auth/logout");
};
export const updateProfile = async (data: ProfileInput) => (await http.patch<User>("/users/me", data)).data;
/** A file with everything in the account. */
export const getBackup = async () => (await http.get<Blob>("/users/me/export", { responseType: "blob" })).data;
export const changePassword = async (data: { currentPassword: string; newPassword: string }) => {
  await http.put("/users/me/password", data);
};
