import React, { useState, useEffect, useCallback } from "react";

const API = "http://localhost:3001/api";

const PRIORITIES = ["low", "medium", "high"];
const STATUSES = ["pending", "in-progress", "done"];

const priorityColors = { low: "#22c55e", medium: "#f59e0b", high: "#ef4444" };
const statusColors = { pending: "#94a3b8", "in-progress": "#3b82f6", done: "#22c55e" };

function TaskForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState(
    initial || { title: "", description: "", status: "pending", priority: "medium" }
  );

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return alert("Title is required");
    onSave(form);
  };

  return (
    <form onSubmit={handleSubmit} style={styles.form}>
      <h3 style={styles.formTitle}>{initial ? "Edit Task" : "New Task"}</h3>

      <label style={styles.label}>Title *</label>
      <input
        style={styles.input}
        value={form.title}
        onChange={(e) => set("title", e.target.value)}
        placeholder="What needs to be done?"
        required
      />

      <label style={styles.label}>Description</label>
      <textarea
        style={{ ...styles.input, height: 80, resize: "vertical" }}
        value={form.description}
        onChange={(e) => set("description", e.target.value)}
        placeholder="Optional details..."
      />

      <div style={styles.row}>
        <div style={{ flex: 1 }}>
          <label style={styles.label}>Priority</label>
          <select style={styles.select} value={form.priority} onChange={(e) => set("priority", e.target.value)}>
            {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div style={{ flex: 1 }}>
          <label style={styles.label}>Status</label>
          <select style={styles.select} value={form.status} onChange={(e) => set("status", e.target.value)}>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      <div style={styles.row}>
        <button type="submit" style={styles.btnPrimary}>{initial ? "Update" : "Create"}</button>
        <button type="button" style={styles.btnSecondary} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

function TaskCard({ task, onEdit, onDelete, onStatusChange }) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!window.confirm("Delete this task?")) return;
    setDeleting(true);
    await onDelete(task.id);
  };

  return (
    <div style={{ ...styles.card, opacity: deleting ? 0.5 : 1 }}>
      <div style={styles.cardHeader}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1 }}>
          <span style={{ ...styles.badge, background: priorityColors[task.priority] + "22", color: priorityColors[task.priority], border: `1px solid ${priorityColors[task.priority]}44` }}>
            {task.priority}
          </span>
          <h4 style={styles.cardTitle}>{task.title}</h4>
        </div>
        <div style={styles.cardActions}>
          <button style={styles.iconBtn} onClick={() => onEdit(task)} title="Edit">✏️</button>
          <button style={styles.iconBtn} onClick={handleDelete} title="Delete">🗑️</button>
        </div>
      </div>

      {task.description && <p style={styles.cardDesc}>{task.description}</p>}

      <div style={styles.cardFooter}>
        <select
          style={{ ...styles.statusSelect, color: statusColors[task.status], borderColor: statusColors[task.status] + "66" }}
          value={task.status}
          onChange={(e) => onStatusChange(task.id, e.target.value)}
        >
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <span style={styles.cardDate}>{task.createdFormatted}</span>
      </div>
    </div>
  );
}

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [filterPriority, setFilterPriority] = useState("");
  const [search, setSearch] = useState("");

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (filterStatus) params.set("status", filterStatus);
      if (filterPriority) params.set("priority", filterPriority);
      const res = await fetch(`${API}/tasks?${params}`);
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      setTasks(json.data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [filterStatus, filterPriority]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  const handleCreate = async (form) => {
    const res = await fetch(`${API}/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const json = await res.json();
    if (!json.success) return alert(json.error);
    setShowForm(false);
    fetchTasks();
  };

  const handleUpdate = async (form) => {
    const res = await fetch(`${API}/tasks/${editTask.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const json = await res.json();
    if (!json.success) return alert(json.error);
    setEditTask(null);
    fetchTasks();
  };

  const handleDelete = async (id) => {
    const res = await fetch(`${API}/tasks/${id}`, { method: "DELETE" });
    const json = await res.json();
    if (!json.success) return alert(json.error);
    fetchTasks();
  };

  const handleStatusChange = async (id, status) => {
    await fetch(`${API}/tasks/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    fetchTasks();
  };

  const displayed = tasks.filter((t) =>
    !search || t.title.toLowerCase().includes(search.toLowerCase()) || t.description?.toLowerCase().includes(search.toLowerCase())
  );

  const stats = {
    total: tasks.length,
    done: tasks.filter((t) => t.status === "done").length,
    inProgress: tasks.filter((t) => t.status === "in-progress").length,
    pending: tasks.filter((t) => t.status === "pending").length,
  };

  return (
    <div style={styles.app}>
      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerContent}>
          <div>
            <h1 style={styles.appTitle}>⚡ TaskFlow</h1>
            <p style={styles.appSubtitle}>React · Node.js · Python · SQLite</p>
          </div>
          <button style={styles.btnPrimary} onClick={() => { setShowForm(true); setEditTask(null); }}>
            + New Task
          </button>
        </div>

        {/* Stats */}
        <div style={styles.statsRow}>
          {[
            { label: "Total", value: stats.total, color: "#6366f1" },
            { label: "Pending", value: stats.pending, color: "#94a3b8" },
            { label: "In Progress", value: stats.inProgress, color: "#3b82f6" },
            { label: "Done", value: stats.done, color: "#22c55e" },
          ].map((s) => (
            <div key={s.label} style={{ ...styles.statCard, borderColor: s.color + "44" }}>
              <span style={{ ...styles.statValue, color: s.color }}>{s.value}</span>
              <span style={styles.statLabel}>{s.label}</span>
            </div>
          ))}
        </div>
      </header>

      {/* Filters */}
      <div style={styles.filters}>
        <input
          style={styles.searchInput}
          placeholder="🔍  Search tasks..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select style={styles.select} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="">All Statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select style={styles.select} value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)}>
          <option value="">All Priorities</option>
          {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <button style={styles.btnSecondary} onClick={fetchTasks}>↻ Refresh</button>
      </div>

      {/* Form Modal */}
      {(showForm || editTask) && (
        <div style={styles.overlay}>
          <div style={styles.modal}>
            <TaskForm
              initial={editTask}
              onSave={editTask ? handleUpdate : handleCreate}
              onCancel={() => { setShowForm(false); setEditTask(null); }}
            />
          </div>
        </div>
      )}

      {/* Content */}
      <main style={styles.main}>
        {loading && <div style={styles.center}>⏳ Loading tasks...</div>}
        {error && <div style={styles.errorBox}>⚠️ {error} — Make sure all servers are running.</div>}
        {!loading && !error && displayed.length === 0 && (
          <div style={styles.empty}>
            <p>📋 No tasks yet.</p>
            <button style={styles.btnPrimary} onClick={() => setShowForm(true)}>Create your first task</button>
          </div>
        )}
        <div style={styles.grid}>
          {displayed.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onEdit={setEditTask}
              onDelete={handleDelete}
              onStatusChange={handleStatusChange}
            />
          ))}
        </div>
      </main>
    </div>
  );
}

// ─── Styles ──────────────────────────────────────────────────────
const styles = {
  app: { minHeight: "100vh", background: "#0a0e1a", color: "#e2e8f0", fontFamily: "'IBM Plex Mono', 'Courier New', monospace" },
  header: { background: "linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)", borderBottom: "1px solid #1e293b", padding: "24px 32px 0" },
  headerContent: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 },
  appTitle: { margin: 0, fontSize: 28, fontWeight: 700, background: "linear-gradient(90deg, #818cf8, #c084fc)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" },
  appSubtitle: { margin: "4px 0 0", fontSize: 12, color: "#64748b", letterSpacing: 2 },
  statsRow: { display: "flex", gap: 12, paddingBottom: 20 },
  statCard: { flex: 1, background: "#0f172a", border: "1px solid", borderRadius: 8, padding: "12px 16px", display: "flex", flexDirection: "column", gap: 2 },
  statValue: { fontSize: 24, fontWeight: 700 },
  statLabel: { fontSize: 11, color: "#64748b", letterSpacing: 1, textTransform: "uppercase" },
  filters: { display: "flex", gap: 10, padding: "16px 32px", background: "#0d1117", borderBottom: "1px solid #1e293b", flexWrap: "wrap" },
  searchInput: { flex: 2, minWidth: 200, background: "#1e293b", border: "1px solid #334155", borderRadius: 6, padding: "8px 12px", color: "#e2e8f0", fontFamily: "inherit", fontSize: 14 },
  main: { padding: 32 },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 },
  card: { background: "#111827", border: "1px solid #1e293b", borderRadius: 12, padding: 20, transition: "border-color 0.2s, transform 0.15s", cursor: "default" },
  cardHeader: { display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 10 },
  cardTitle: { margin: 0, fontSize: 15, fontWeight: 600, color: "#f1f5f9" },
  cardDesc: { margin: "0 0 14px", fontSize: 13, color: "#94a3b8", lineHeight: 1.6 },
  cardFooter: { display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #1e293b", paddingTop: 12, marginTop: 8 },
  cardDate: { fontSize: 11, color: "#475569" },
  cardActions: { display: "flex", gap: 4 },
  badge: { fontSize: 11, padding: "2px 8px", borderRadius: 20, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5, whiteSpace: "nowrap" },
  iconBtn: { background: "none", border: "none", cursor: "pointer", fontSize: 16, padding: "2px 6px", borderRadius: 4, opacity: 0.7, transition: "opacity 0.2s" },
  statusSelect: { background: "#0a0e1a", border: "1px solid", borderRadius: 6, padding: "4px 8px", fontSize: 12, fontFamily: "inherit", cursor: "pointer" },
  overlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, backdropFilter: "blur(4px)" },
  modal: { background: "#111827", border: "1px solid #334155", borderRadius: 16, padding: 32, width: "100%", maxWidth: 480, boxShadow: "0 25px 50px rgba(0,0,0,0.5)" },
  form: { display: "flex", flexDirection: "column", gap: 12 },
  formTitle: { margin: "0 0 8px", fontSize: 18, color: "#f1f5f9", fontWeight: 700 },
  label: { fontSize: 12, color: "#94a3b8", letterSpacing: 1, textTransform: "uppercase", marginBottom: -6 },
  input: { background: "#1e293b", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#f1f5f9", fontFamily: "inherit", fontSize: 14, width: "100%", boxSizing: "border-box" },
  select: { background: "#1e293b", border: "1px solid #334155", borderRadius: 8, padding: "8px 12px", color: "#f1f5f9", fontFamily: "inherit", fontSize: 14, cursor: "pointer" },
  row: { display: "flex", gap: 12 },
  btnPrimary: { background: "linear-gradient(135deg, #6366f1, #8b5cf6)", border: "none", borderRadius: 8, padding: "10px 20px", color: "#fff", fontFamily: "inherit", fontSize: 14, fontWeight: 600, cursor: "pointer", letterSpacing: 0.5 },
  btnSecondary: { background: "#1e293b", border: "1px solid #334155", borderRadius: 8, padding: "10px 20px", color: "#94a3b8", fontFamily: "inherit", fontSize: 14, cursor: "pointer" },
  center: { textAlign: "center", padding: 48, color: "#64748b" },
  errorBox: { background: "#1a0a0a", border: "1px solid #ef4444", borderRadius: 8, padding: 16, color: "#ef4444", marginBottom: 20 },
  empty: { textAlign: "center", padding: 64, color: "#64748b", display: "flex", flexDirection: "column", alignItems: "center", gap: 16 },
};
