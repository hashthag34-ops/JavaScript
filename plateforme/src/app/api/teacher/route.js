
import { connectDB } from '@/lib/db';
// GET — Récupérer tous les enseignants
export async function GET() {
  try {
    const db = await connectDB();
    const result = await db.query("SELECT * FROM utilisateur WHERE role = 'Prof' ORDER BY nom ASC");
    return Response.json(result.rows);
  } catch (err) {
    console.error("Erreur GET enseignants:", err);
    return Response.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// POST — Ajouter un nouveau proffesseur
export async function POST(req) {
  const body = await req.json();
  const { nom } = body;

  if (!nom) {
    return Response.json({ error: "Nom du niveau requis" }, { status: 400 });
  }

  try {
    const db = await connectDB();
    const result = await db.query("INSERT INTO niveaux (nom) VALUES ($1) RETURNING *", [nom]);
    return Response.json({ id: result.rows[0].id, nom });
  } catch (err) {
    console.error("Erreur POST niveau:", err);
    return Response.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// PUT — Modifier un niveau
export async function PUT(req) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  const body = await req.json();
  const { nom } = body;

  if (!id || !nom) {
    return Response.json({ error: "ID et nom requis" }, { status: 400 });
  }

  try {
    const db = await connectDB();
    await db.query("UPDATE niveaux SET nom = $1 WHERE id = $2", [nom, id]);
    return Response.json({ message: "Niveau mis à jour" });
  } catch (err) {
    console.error("Erreur PUT niveau:", err);
    return Response.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// DELETE — Supprimer un niveau
export async function DELETE(req) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) {
    return Response.json({ error: "ID requis" }, { status: 400 });
  }

  try {
    const db = await connectDB();
    await db.query("DELETE FROM niveaux WHERE id = $1", [id]);
    return Response.json({ message: "Niveau supprimé" });
  } catch (err) {
    console.error("Erreur DELETE niveau:", err);
    return Response.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
