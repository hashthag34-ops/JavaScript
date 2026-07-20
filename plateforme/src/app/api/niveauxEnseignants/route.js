import { connectDB } from "@/lib/db";
// GET — Récupérer tous les niveaux
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const matricule = searchParams.get("matricule") || "";
  try {
    const db = await connectDB();
    const result = await db.query(
      "SELECT p.matricule, p.username, p.mdp, n.* FROM utilisateur p JOIN matiere m ON p.matricule = m.matricule JOIN niveau n ON n.id_niveau = m.id_niveau WHERE p.matricule = $1 GROUP BY n.nom_niveau",
      [matricule]
    );
    console.log(result.rows[0]);
    return Response.json(result.rows);
  } catch (err) {
    console.error("Erreur GET niveaux:", err);
    return Response.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
