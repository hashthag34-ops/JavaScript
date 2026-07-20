import { connectDB } from "@/lib/db";
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const matricule = searchParams.get("matricule") || "";
  const niveau = parseInt(searchParams.get("niveau"));
  if (!niveau) {
    try {
      const db = await connectDB();
        const result = await db.query(
          "SELECT m.id_matiere, n.id_niveau, m.nom_matiere, e.matricule, e.username, n.nom_niveau FROM utilisateur e JOIN matiere m ON e.matricule = m.matricule JOIN niveau n ON m.id_niveau = n.id_niveau WHERE e.matricule = $1  ORDER BY n.nom_niveau, m.nom_matiere ASC",
          [matricule]
        );
        return Response.json(result.rows);
    } catch (err) {
      console.error("Erreur GET matieres pour les enseignants:", err);
      return Response.json({ error: "Erreur serveur" }, { status: 500 });
    }
  }
  else {
    try {
      const db = await connectDB();
        const result = await db.query(
          "SELECT m.id_matiere, m.nom_matiere, n.id_niveau, e.matricule, e.username, n.nom_niveau FROM utilisateur e JOIN matiere m ON e.matricule = m.matricule JOIN niveau n ON m.id_niveau = n.id_niveau WHERE e.matricule = $1 AND n.id_niveau = $2 ORDER BY n.nom_niveau, m.nom_matiere ASC",
          [matricule,niveau]
        );
        return Response.json(result.rows);
    } catch (err) {
      console.error("Erreur GET matieres pour les enseignants:", err);
      return Response.json({ error: "Erreur serveur" }, { status: 500 });
    }
  }
}
