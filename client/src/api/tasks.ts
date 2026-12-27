import type { Task, TaskInput } from "../types/task";
import { http } from "./client";

export const getTasks = async () => (await http.get<Task[]>("/tasks")).data;
export const createTask = async (task: TaskInput) => (await http.post<Task>("/tasks", task)).data;
export const updateTask = async (id: string, data: TaskInput) => (await http.put<Task>(`/tasks/${id}`, data)).data;
export const deleteTask = async (id: string) => {
  await http.delete(`/tasks/${id}`);
};
