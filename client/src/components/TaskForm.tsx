import { useState } from "react";
import type { Priority } from "../types/task";
import { useTaskStore } from "../store/taskStore";

export default function TaskForm() {
  const addTask = useTaskStore((state) => state.addTask);

const [error, setError] = useState("");
const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("medium");
  const [description, setDescription] = useState("");

  const handleSubmit = async (
  e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();

  const trimmedTitle = title.trim();

  if (!trimmedTitle) {
    setError("Task title cannot be empty");
    return;
  }

  setError("");
  setLoading(true);

  try {
    await addTask({
      title: trimmedTitle,
      priority: priority as Priority,
      description,
      status: "todo",
      tags: [],
    });

    setTitle("");
    setDescription("");
    setPriority("medium");
  } catch {
    setError("Failed to create task");
  } finally {
    setLoading(false);
  }
};
return (
  <form
    onSubmit={handleSubmit}
    className="bg-white p-4 rounded-xl shadow-sm border space-y-3"
  >
    <div className="text-blue-500 text-3xl font-bold">
      Study Planner
    </div>
    <h2 className="text-xl font-bold">Create Task</h2>
    

    {/* Title */}
    <input
      className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
      placeholder="Task title..."
      value={title}
      onChange={(e) => setTitle(e.target.value)}
    />

    {error && (
    <p className="text-red-500 text-sm">
      {error}
    </p>
  )}

    {/* Description */}
    <textarea
      className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
      placeholder="Description..."
      value={description}
      onChange={(e) => setDescription(e.target.value)}
    />

    {/* Priority */}
    <select
      className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
      value={priority}
      onChange={(e) => setPriority(e.target.value)}
    >
      <option value="low">Low</option>
      <option value="medium">Medium</option>
      <option value="high">High</option>
    </select>

    <button
    type="submit"
    disabled={loading}
    className={`w-full p-2 rounded text-white transition
        ${loading ? "bg-gray-400" : "bg-blue-500 hover:bg-blue-600"}
    `}
    >
    {loading ? "Adding..." : "Add Task"}
    </button>
  </form>
  
);
}