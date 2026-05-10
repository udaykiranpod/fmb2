const express = require("express");
const cors = require("cors");
const axios = require("axios");

const app = express();
const PORT = 3001;
const PYTHON_API = "http://localhost:8000";

app.use(cors());
app.use(express.json());

// ─── Logging Middleware ───────────────────────────────────────────
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.path}`);
  next();
});

// ─── Transform Helpers ───────────────────────────────────────────
function transformTask(task) {
  return {
    ...task,
    priorityLabel: { low: "🟢 Low", medium: "🟡 Medium", high: "🔴 High" }[task.priority] || task.priority,
    statusLabel: { pending: "⏳ Pending", "in-progress": "🔄 In Progress", done: "✅ Done" }[task.status] || task.status,
    createdFormatted: task.created_at ? new Date(task.created_at).toLocaleString() : null,
  };
}

// ─── Routes ──────────────────────────────────────────────────────

// GET all tasks
app.get("/api/tasks", async (req, res) => {
  try {
    const { status, priority } = req.query;
    const response = await axios.get(`${PYTHON_API}/tasks`);
    let tasks = response.data.map(transformTask);

    if (status) tasks = tasks.filter((t) => t.status === status);
    if (priority) tasks = tasks.filter((t) => t.priority === priority);

    res.json({ success: true, count: tasks.length, data: tasks });
  } catch (err) {
    res.status(500).json({ success: false, error: "Failed to fetch tasks", details: err.message });
  }
});

// GET single task
app.get("/api/tasks/:id", async (req, res) => {
  try {
    const response = await axios.get(`${PYTHON_API}/tasks/${req.params.id}`);
    res.json({ success: true, data: transformTask(response.data) });
  } catch (err) {
    const status = err.response?.status || 500;
    res.status(status).json({ success: false, error: err.response?.data?.detail || "Task not found" });
  }
});

// POST create task
app.post("/api/tasks", async (req, res) => {
  try {
    const { title, description, status, priority } = req.body;
    if (!title || title.trim() === "") {
      return res.status(400).json({ success: false, error: "Title is required" });
    }
    const response = await axios.post(`${PYTHON_API}/tasks`, { title, description, status, priority });
    res.status(201).json({ success: true, data: transformTask(response.data), message: "Task created successfully" });
  } catch (err) {
    res.status(500).json({ success: false, error: "Failed to create task", details: err.message });
  }
});

// PUT update task
app.put("/api/tasks/:id", async (req, res) => {
  try {
    const response = await axios.put(`${PYTHON_API}/tasks/${req.params.id}`, req.body);
    res.json({ success: true, data: transformTask(response.data), message: "Task updated successfully" });
  } catch (err) {
    const status = err.response?.status || 500;
    res.status(status).json({ success: false, error: err.response?.data?.detail || "Failed to update task" });
  }
});

// DELETE task
app.delete("/api/tasks/:id", async (req, res) => {
  try {
    const response = await axios.delete(`${PYTHON_API}/tasks/${req.params.id}`);
    res.json({ success: true, message: response.data.message });
  } catch (err) {
    const status = err.response?.status || 500;
    res.status(status).json({ success: false, error: err.response?.data?.detail || "Failed to delete task" });
  }
});

// Health check
app.get("/api/health", async (req, res) => {
  try {
    const pyHealth = await axios.get(`${PYTHON_API}/health`);
    res.json({ success: true, middleware: "Node.js Express", backend: pyHealth.data });
  } catch {
    res.status(503).json({ success: false, middleware: "Node.js Express", backend: "unreachable" });
  }
});

app.listen(PORT, () => {
  console.log(`\n🚀 Node.js Middleware running on http://localhost:${PORT}`);
  console.log(`📡 Proxying to Python Backend at ${PYTHON_API}\n`);
});
