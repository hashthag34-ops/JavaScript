
import { connectDB } from '@/lib/db'; // adapte le chemin

// GET — récupérer la liste des matières avec le nom du niveau joint
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const niveau = parseInt(searchParams.get("niveau"));
  if (!niveau){
    try {
      const db = await connectDB();
  
      const [rows] = await db.query(`
        SELECT m.id_matiere, m.nom_matiere, e.matricule, m.id_niveau, e.username, n.nom_niveau 
        FROM utilisateur e JOIN matiere m ON e.matricule = m.matricule 
        JOIN niveau n ON m.id_niveau = n.id_niveau   
        ORDER BY n.nom_niveau, m.nom_matiere ASC
      `);
  
      return Response.json(rows);
    } catch (err) {
      console.error("Erreur GET matieres:", err);
      return Response.json({ error: "Erreur serveur" }, { status: 500 });
    }
  }
  else {
    try {
      const db = await connectDB();
  
      const [rows] = await db.query(`
        SELECT m.id_matiere, m.nom_matiere, e.matricule, m.id_niveau, e.username, n.nom_niveau
        FROM utilisateur e JOIN matiere m ON e.matricule = m.matricule
        JOIN niveau n ON m.id_niveau = n.id_niveau WHERE n.id_niveau = ? 
        ORDER BY n.nom_niveau, m.nom_matiere ASC
      `, [niveau]);
  
      return Response.json(rows);
    } catch (err) {
      console.error("Erreur GET matieres:", err);
      return Response.json({ error: "Erreur serveur" }, { status: 500 });
    }
  }
  
  
}

// POST — ajouter une matière
export async function POST(req) {
  const body = await req.json();
  const { nom, id_niveau, matricule_prof } = body;

  if (!nom || !id_niveau) {
    return Response.json({ error: "Champs requis manquants" }, { status: 400 });
  }

  try {
    const db = await connectDB();
    const [result] = await db.query(
      "INSERT INTO matiere (nom_matiere, id_niveau, matricule) VALUES (?, ?, ?)",
      [nom, id_niveau, matricule_prof]
    );
    return Response.json({ id: result.insertId, nom, id_niveau, matricule_prof });
  } catch (err) {
    console.error("Erreur POST matiere:", err);
    return Response.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// PUT — modifier une matière
export async function PUT(req) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  const body = await req.json();
  const { nom, id_niveau, matricule_prof } = body;

  if (!id || !nom || !id_niveau) {
    return Response.json({ error: "Champs requis manquants" }, { status: 400 });
  }

  try {
    const db = await connectDB();
    await db.query(
      "UPDATE matiere SET nom_matiere = ?, matricule = ?, id_niveau = ? WHERE id_matiere = ?",
      [nom, matricule_prof, id_niveau, id]
    );
    return Response.json({ message: "Matière mise à jour" });
  } catch (err) {
    console.error("Erreur PUT matiere:", err);
    return Response.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// DELETE — supprimer une matière
export async function DELETE(req) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) {
    return Response.json({ error: "ID requis" }, { status: 400 });
  }

  try {
    const db = await connectDB();
    await db.query("DELETE FROM matiere WHERE id_matiere = ?", [id]);
    return Response.json({ message: "Matière supprimée" });
  } catch (err) {
    console.error("Erreur DELETE matiere:", err);
    return Response.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
