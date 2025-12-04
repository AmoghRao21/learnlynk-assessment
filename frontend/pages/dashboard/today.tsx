import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../lib/supabaseClient";
import { motion } from "framer-motion";
import { CheckCircle, Mail, Phone, ClipboardList } from "lucide-react";

type Task = {
  id: string;
  title: string;
  application_id: string;
  due_at: string;
  status: string;
  type: string;
};

const iconForType = (type: string) => {
  switch (type) {
    case "call":
      return <Phone size={20} color="#1e88e5" />;
    case "email":
      return <Mail size={20} color="#fb8c00" />;
    case "review":
      return <ClipboardList size={20} color="#43a047" />;
    default:
      return <ClipboardList size={20} color="#888" />;
  }
};

async function fetchTasksToday() {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));

  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .gte("due_at", start.toISOString())
    .lt("due_at", end.toISOString())
    .neq("status", "completed")
    .order("due_at");

  if (error) throw error;
  return data;
}

export default function TodayDashboard() {
  const queryClient = useQueryClient();

  const { data: tasks, isLoading } = useQuery({
    queryKey: ["tasks-today"],
    queryFn: fetchTasksToday,
  });

  const mutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("tasks")
        .update({ status: "completed" })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["tasks-today"] }),
  });

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <h1 style={styles.heading}>✨ Today’s Tasks</h1>

        {/* Loading */}
        {isLoading && <p style={styles.text}>Loading tasks...</p>}

        {/* Empty */}
        {!isLoading && tasks?.length === 0 && (
          <div style={styles.emptyCard}>
            <p style={styles.emptyText}>🎉 No tasks due today</p>
          </div>
        )}

        {/* Grid */}
        <div style={styles.grid}>
            {tasks?.map((task: Task, i: number): JSX.Element => (
            <motion.div
              key={task.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
            >
              <div style={styles.card}>
              {/* Header */}
              <div style={styles.cardHeader}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                {iconForType(task.type)}
                <h2 style={styles.cardTitle}>{task.title || "Untitled Task"}</h2>
                </div>

                <span style={styles.badge}>{task.type}</span>
              </div>

              {/* Details */}
              <div style={styles.cardContent}>
                <p style={styles.label}>Application ID</p>
                <p style={styles.value}>{task.application_id}</p>

                <p style={styles.label}>Due At</p>
                <p style={styles.value}>{new Date(task.due_at).toLocaleString()}</p>

                <p style={styles.label}>Status</p>
                <p style={styles.value}>{task.status}</p>

                <button
                onClick={() => mutation.mutate(task.id)}
                style={styles.button}
                >
                <CheckCircle size={18} />
                {mutation.isPending ? "Updating..." : "Mark Complete"}
                </button>
              </div>
              </div>
            </motion.div>
            ))}
        </div>
      </div>
    </div>
  );
}

const styles: any = {
  page: {
    minHeight: "100vh",
    background: "linear-gradient(135deg, #eef2f3, #d3dce6)",
    padding: "40px 20px",
    fontFamily: "Inter, sans-serif",
  },
  container: {
    maxWidth: 900,
    margin: "0 auto",
  },
  heading: {
    fontSize: "2.4rem",
    fontWeight: 700,
    marginBottom: "20px",
    color: "#2c3e50",
  },
  text: {
    color: "#555",
    fontSize: "1rem",
  },
  emptyCard: {
    background: "rgba(255,255,255,0.7)",
    padding: "30px",
    borderRadius: 12,
    textAlign: "center",
    boxShadow: "0 8px 20px rgba(0,0,0,0.1)",
  },
  emptyText: {
    fontSize: "1.2rem",
    color: "#333",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
    gap: "20px",
    marginTop: "20px",
  },
  card: {
    background: "rgba(255, 255, 255, 0.8)",
    borderRadius: 16,
    padding: 20,
    boxShadow: "0 10px 25px rgba(0,0,0,0.1)",
    backdropFilter: "blur(12px)",
    border: "1px solid rgba(255,255,255,0.5)",
  },
  cardHeader: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  cardTitle: {
    fontSize: "1.1rem",
    fontWeight: 600,
    margin: 0,
  },
  badge: {
    padding: "6px 12px",
    background: "#e3f2fd",
    color: "#1565c0",
    borderRadius: 8,
    fontSize: "0.8rem",
    textTransform: "capitalize",
    fontWeight: 600,
  },
  cardContent: {
    marginTop: 10,
  },
  label: {
    fontSize: "0.85rem",
    color: "#555",
    marginTop: 8,
    fontWeight: 600,
  },
  value: {
    fontSize: "0.95rem",
    marginBottom: 4,
  },
  button: {
    marginTop: 12,
    padding: "10px 14px",
    background: "#1976d2",
    color: "white",
    border: "none",
    borderRadius: 10,
    width: "100%",
    fontWeight: 600,
    cursor: "pointer",
    display: "flex",
    justifyContent: "center",
    gap: 8,
    alignItems: "center",
    boxShadow: "0 4px 12px rgba(25,118,210,0.3)",
    transition: "0.2s",
  },
};
