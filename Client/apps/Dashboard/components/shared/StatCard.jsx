export default function StatCard({ label, value, icon, tone }) {
  return (
    <article
      style={{
        display: "grid",
        gap: 12,
        padding: 20,
        border: "1px solid var(--line)",
        borderRadius: 16,
        background: "var(--dash-card)",
      }}
    >
      <span
        style={{
          color:
            tone === "blue"
              ? "#6ba7e8"
              : tone === "amber"
                ? "#d9a84e"
                : "var(--neon)",
        }}
      >
        {icon}
      </span>
      <span style={{ color: "var(--neon-soft)", fontSize: 13 }}>{label}</span>
      <strong style={{ color: "var(--neon-soft)", fontSize: 26 }}>{value}</strong>
    </article>
  );
}
