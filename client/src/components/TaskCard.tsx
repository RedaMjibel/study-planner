import type { Task, Priority } from "../types/task";
import { useState } from "react";
import { useTaskStore } from "../store/taskStore";

type TaskCardProps = {
  task: Task;
};

export default function TaskCard({ task }: TaskCardProps) {
  const [isEditing, setIsEditing] = useState(false);

  const [editedTask, setEditedTask] = useState({
    title: task.title,
    description: task.description,
    priority: task.priority,
    status: task.status,
  });

  const updateTask = useTaskStore((s) => s.updateTask);
  const deleteTask = useTaskStore((s) => s.deleteTask);

  const handleSave = async () => {
    await updateTask(task._id, editedTask);
    setIsEditing(false);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border p-4 hover:shadow-md transition">

      {isEditing ? (
        <>
          {/* TITLE */}
          <input
            className="w-full p-2 border rounded-lg mb-2"
            value={editedTask.title}
            onChange={(e) =>
              setEditedTask({ ...editedTask, title: e.target.value })
            }
          />

          {/* DESCRIPTION */}
          <textarea
            className="w-full p-2 border rounded-lg mb-2"
            value={editedTask.description}
            onChange={(e) =>
              setEditedTask({
                ...editedTask,
                description: e.target.value,
              })
            }
          />

          <select
            className="w-full p-2 border rounded-lg mb-2"
            value={editedTask.priority}
            onChange={(e) =>
              setEditedTask({
                ...editedTask,
                priority: e.target.value as Priority,
              })
            }
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>

          <select
            className="w-full p-2 border rounded-lg mb-2"
            value={editedTask.status}
            onChange={(e) =>
              setEditedTask({
                ...editedTask,
                status: e.target.value as Task["status"],
              })
            }
          >
            <option value="todo">Todo</option>
            <option value="in-progress">In Progress</option>
            <option value="done">Done</option>
          </select>

          <div className="flex gap-2">
            <button
              onClick={handleSave}
              className="bg-blue-500 text-white px-3 py-1 rounded-lg"
            >
              Save
            </button>

            <button
              onClick={() => setIsEditing(false)}
              className="bg-gray-300 px-3 py-1 rounded-lg"
            >
              Cancel
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="flex justify-between items-start">
            <h3 className="font-semibold text-lg">{task.title}</h3>

            <span
              className={`text-xs px-2 py-1 rounded-full ${
                task.priority === "high"
                  ? "bg-red-100 text-red-600"
                  : task.priority === "medium"
                  ? "bg-yellow-100 text-yellow-600"
                  : "bg-green-100 text-green-600"
              }`}
            >
              {task.priority}
            </span>
          </div>

          {task.description && (
            <p className="text-gray-500 text-sm mt-2">
              {task.description}
            </p>
          )}

          <div className="mt-3 flex justify-between items-center text-xs text-gray-400">
            <span>Status: {task.status}</span>
          </div>

          <div className="flex gap-3 mt-3">
            <button
              onClick={() => setIsEditing(true)}
              className="text-blue-500 text-sm hover:underline"
            >
              Edit
            </button>

            <button
              onClick={() => deleteTask(task._id)}
              className="text-red-500 text-sm hover:underline"
            >
              Delete
            </button>

            <button
              onClick={() =>
                updateTask(task._id, {
                  status:
                    task.status === "done" ? "todo" : "done",
                })
              }
              className="text-green-500 text-sm hover:underline"
            >
              Toggle Done
            </button>
          </div>
        </>
      )}
    </div>
  );
}