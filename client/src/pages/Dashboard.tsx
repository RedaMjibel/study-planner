import { useEffect, useMemo } from "react";
import { useTaskStore } from "../store/taskStore";
import TaskCard from "../components/TaskCard";
import TaskForm from "../components/TaskForm";

export default function Dashboard() {
  const tasks = useTaskStore((state) => state.tasks);
  const filters = useTaskStore((state) => state.filters);
  const fetchTasks = useTaskStore((state) => state.fetchTasks);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const statusMatch =
        filters.status === "all" ||
        task.status === filters.status;

      const priorityMatch =
        filters.priority === "all" ||
        task.priority === filters.priority;

      return statusMatch && priorityMatch;
    });
  }, [tasks, filters]);

  return (
    <div className="min-h-screen bg-gray-50 p-6">
    <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-6">

      <div className="space-y-4">
        <TaskForm />
      </div>

      <div className="md:col-span-3 space-y-4">
        {filteredTasks.map((task) => (
          <TaskCard key={task._id} task={task} />
        ))}
      </div>

    </div>
  </div>
  
  );
}