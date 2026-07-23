import pool from "@/lib/db";
import { NextResponse } from "next/server";

// Whitelist des colonnes autorisées pour le tri, pour éviter toute injection SQL via _sort
const SORTABLE_FIELDS = {
  titre: "cours.titre",
  annee_scolaire: "cours.annee_scolaire",
  date_upload: "cours.date_upload",
};

export async function GET(request) {
  const { searchParams } = new URL(request.url);

  const page = parseInt(searchParams.get("_page")) || 1;
  const limit = parseInt(searchParams.get("_limit")) || 5;
  const offset = (page - 1) * limit;

  const rawNiveau = searchParams.get("niveau") || "";
  const rawMatiere = searchParams.get("b") || "";
  const sortField = searchParams.get("_sort") || "titre";
  const sortOrder = searchParams.get("_order") === "desc" ? "DESC" : "ASC";
  const searchTerm = searchParams.get("q") || "";

  // NOUVEAU : on convertit '' en null, et on parse en entier proprement.
  // C'est ça qui évite l'erreur 22P02 (Postgres ne caste jamais '' en integer).
  const niveau = rawNiveau ? parseInt(rawNiveau, 10) : null;
  const matiere = rawMatiere ? parseInt(rawMatiere, 10) : null;

  // Sécurité + fallback si _sort ne correspond à rien de connu
  const sortColumn = SORTABLE_FIELDS[sortField] || SORTABLE_FIELDS.titre;

  console.log(niveau, matiere);

  try {
    const result = await pool.query(
      `
    SELECT cours.id_cours, cours.titre, cours.fichier, cours.annee_scolaire, cours.matricule, cours.date_upload, cours.id_matiere,
    niveau.nom_niveau , u.username, matiere.nom_matiere AS matiere 
    FROM utilisateur u JOIN cours ON cours.matricule = u.matricule 
    JOIN matiere ON cours.id_matiere = matiere.id_matiere JOIN niveau ON niveau.id_niveau = matiere.id_niveau   
    WHERE 
      ($1::int IS NULL OR matiere.id_niveau = $1) 
      AND ($2::int IS NULL OR cours.id_matiere = $2) 
      AND (
        cours.titre ILIKE $3 
        OR cours.fichier ILIKE $3 
        OR cours.matricule ILIKE $3 
        OR matiere.nom_matiere ILIKE $3
      )
     ORDER BY ${sortColumn} ${sortOrder}
       LIMIT $4 OFFSET $5`,
      [
        niveau,              // $1 : filtre niveau (null ou entier)
        matiere,             // $2 : filtre matière (null ou entier)
        `%${searchTerm}%`,   // $3 : recherche texte (réutilisé 4 fois)
        limit,               // $4
        offset,              // $5
      ]
    );
    const rows = result.rows;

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
    
    await pool.query("UPDATE cours SET nom = $1, niveau_id = $2 WHERE id = $3", [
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
    
    await pool.query("DELETE FROM cours WHERE id = $1", [id]);
    return Response.json({ message: "Cours supprimé" });
  } catch (err) {
    console.error("Erreur DELETE cours:", err);
    return Response.json({ error: "Erreur serveur" }, { status: 500 });
  }
}