import type { Theme, User } from "../types/user";
import { http } from "./client";

export type Credentials = { email: string; password: string };

export const getMe = async () => (await http.get<User>("/auth/me")).data;
export const login = async (data: Credentials) => (await http.post<User>("/auth/login", data)).data;
export const register = async (data: Credentials & { name: string }) => (await http.post<User>("/auth/register", data)).data;
export const logout = async () => {
  await http.post("/auth/logout");
};
export const updateProfile = async (data: { name?: string; theme?: Theme }) => (await http.patch<User>("/users/me", data)).data;
export const changePassword = async (data: { currentPassword: string; newPassword: string }) => {
  await http.put("/users/me/password", data);
};
