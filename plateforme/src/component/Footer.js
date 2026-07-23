export default function Footer() {
  return (
    <footer
      style={{
        padding: "1.25rem 1rem",
        backgroundColor: "#161b22",
        borderTop: "1px solid rgba(255, 255, 255, 0.08)",
        marginTop: "3rem",
        textAlign: "center",
        color: "#8b949e",
        fontSize: "0.85rem",
      }}
    >
      <p style={{ margin: 0 }}>
        &copy; {new Date().getFullYear()} - Ins.p.n.mad Transit et Douane. Tous droits réservés.
      </p>
    </footer>
  );
}