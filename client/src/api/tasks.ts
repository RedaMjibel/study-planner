import axios from "axios";
import type { Task } from "../types/task";

const API = "http://localhost:5000/api/tasks";

export const getTasks = async (): Promise<Task[]> => {
  const res = await axios.get(API);
  return res.data;
};

export const createTask = async (task: Partial<Task>) => {
  const res = await axios.post(API, task);
  return res.data;
};

export const updateTask = async (id: string, data: Partial<Task>) => {
  const res = await axios.put(`${API}/${id}`, data);
  return res.data;
};

export const deleteTask = async (id: string) => {
  const res = await axios.delete(`${API}/${id}`);
  return res.data;
};