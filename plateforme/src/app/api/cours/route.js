import { connectDB } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET(request) {
  const { searchParams } = new URL(request.url);

  const page = parseInt(searchParams.get("_page")) || 1;
  const limit = parseInt(searchParams.get("_limit")) || 5;
  const offset = (page - 1) * limit;
  const niveau = searchParams.get("niveau") || "";
  const sortField = searchParams.get("_sort") || "titre";
  const sortOrder = searchParams.get("_order") === "desc" ? "DESC" : "ASC";
  const searchTerm = searchParams.get("q") || "";
  const matiere = searchParams.get("b") || "";
  console.log(niveau, matiere);
  try {
    const db = await connectDB();
    const [rows] = await db.query(
      `
    SELECT cours.id_cours, cours.titre, cours.fichier, cours.annee_scolaire, cours.matricule, cours.date_upload, cours.id_matiere,
    niveau.nom_niveau , u.username, matiere.nom_matiere AS matiere 
    FROM utilisateur u JOIN cours ON cours.matricule = u.matricule 
    JOIN matiere ON cours.id_matiere = matiere.id_matiere JOIN niveau ON niveau.id_niveau = matiere.id_niveau   
    WHERE 
  (? = '' OR matiere.id_niveau = ?) 
  AND (? = '' OR cours.id_matiere = ?) 
  AND (
    cours.titre LIKE ? 
    OR cours.fichier LIKE ? 
    OR cours.matricule LIKE ? 
    OR matiere.nom_matiere LIKE ?
  )
     ORDER BY \`${sortField}\` ${sortOrder}
       LIMIT ? OFFSET ?`,
       [
        niveau, niveau,      // pour le filtre niveau
        matiere, matiere,    // pour le filtre matière
        `%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`,
        limit,
        offset
      ]
    );
    
    console.log(rows[0]);
    return NextResponse.json(rows);
  } catch (err) {
    console.error("Erreur API cours GET:", err);
    return NextResponse.json(
      { error: "Erreur lors de la récupération" },
      { status: 500 }
    );
  }
}
export async function PUT(req) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  const body = await req.json();
  const { titre, niveau_id } = body;

  if (!id || !titre || !niveau_id) {
    return Response.json({ error: "Champs requis manquants" }, { status: 400 });
  }

  try {
    const db = await connectDB();
    await db.query("UPDATE cours SET nom = ?, niveau_id = ? WHERE id = ?", [
      titre,
      niveau_id,
      id,
    ]);
    return Response.json({ message: "Cours mis à jour" });
  } catch (err) {
    console.error("Erreur PUT cours:", err);
    return Response.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
export async function DELETE(req) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) {
    return Response.json({ error: "ID manquant" }, { status: 400 });
  }

  try {
    const db = await connectDB();
    await db.query("DELETE FROM cours WHERE id = ?", [id]);
    return Response.json({ message: "Cours supprimé" });
  } catch (err) {
    console.error("Erreur DELETE cours:", err);
    return Response.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
