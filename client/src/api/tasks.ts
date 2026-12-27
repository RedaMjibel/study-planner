import type { Task, TaskInput } from "../types/task";
import { http } from "./client";

/** Finishing a repeating task adds the next one; reopening it removes that one. */
type TaskChange = { task: Task; added?: Task; removed?: string };

export const getTasks = async () => (await http.get<Task[]>("/tasks")).data;
export const createTask = async (task: TaskInput) => (await http.post<Task>("/tasks", task)).data;
export const updateTask = async (id: string, data: TaskInput & { today: string }) =>
  (await http.put<TaskChange>(`/tasks/${id}`, data)).data;
export const deleteTask = async (id: string) => {
  await http.delete(`/tasks/${id}`);
};
