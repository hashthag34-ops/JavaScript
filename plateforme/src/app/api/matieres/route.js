import { connectDB } from '@/lib/db';

// GET — récupérer la liste des matières avec le nom du niveau joint
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const niveauParam = searchParams.get("niveau");
  const niveau = niveauParam ? parseInt(niveauParam, 10) : null;

  try {
    const db = await connectDB();

    if (!niveau) {
      const result = await db.query(`
        SELECT m.id_matiere, m.nom_matiere, e.matricule, m.id_niveau, e.username, n.nom_niveau 
        FROM utilisateur e 
        JOIN matiere m ON e.matricule = m.matricule 
        JOIN niveau n ON m.id_niveau = n.id_niveau   
        ORDER BY n.nom_niveau, m.nom_matiere ASC
      `);
      return Response.json(result.rows);
    } else {
      const result = await db.query(`
        SELECT m.id_matiere, m.nom_matiere, e.matricule, m.id_niveau, e.username, n.nom_niveau
        FROM utilisateur e 
        JOIN matiere m ON e.matricule = m.matricule
        JOIN niveau n ON m.id_niveau = n.id_niveau 
        WHERE n.id_niveau = $1 
        ORDER BY n.nom_niveau, m.nom_matiere ASC
      `, [niveau]);
      return Response.json(result.rows);
    }
  } catch (err) {
    console.error("Erreur GET matieres:", err);
    return Response.json({ error: "Erreur serveur", details: err.message }, { status: 500 });
  }
}

// POST — ajouter une matière
export async function POST(req) {
  try {
    const body = await req.json();
    const { nom, id_niveau, matricule_prof } = body;

    if (!nom || !id_niveau) {
      return Response.json({ error: "Champs requis manquants" }, { status: 400 });
    }

    const db = await connectDB();
    const result = await db.query(
      "INSERT INTO matiere (nom_matiere, id_niveau, matricule) VALUES ($1, $2, $3) RETURNING *",
      [nom, parseInt(id_niveau, 10), matricule_prof]
    );
    
    return Response.json({ 
      id_matiere: result.rows[0].id_matiere, 
      nom, 
      id_niveau, 
      matricule_prof 
    }, { status: 201 });
  } catch (err) {
    console.error("Erreur POST matiere:", err);
    return Response.json({ error: "Erreur serveur", details: err.message }, { status: 500 });
  }
}

// PUT — modifier une matière
export async function PUT(req) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    
    if (!id) {
      return Response.json({ error: "ID requis" }, { status: 400 });
    }

    const body = await req.json();
    const { nom, id_niveau, matricule_prof } = body;

    if (!nom || !id_niveau) {
      return Response.json({ error: "Champs requis manquants" }, { status: 400 });
    }

    const db = await connectDB();
    await db.query(
      "UPDATE matiere SET nom_matiere = $1, matricule = $2, id_niveau = $3 WHERE id_matiere = $4",
      [nom, matricule_prof, parseInt(id_niveau, 10), parseInt(id, 10)]
    );
    
    return Response.json({ message: "Matière mise à jour" });
  } catch (err) {
    console.error("Erreur PUT matiere:", err);
    return Response.json({ error: "Erreur serveur", details: err.message }, { status: 500 });
  }
}

// DELETE — supprimer une matière
export async function DELETE(req) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return Response.json({ error: "ID requis" }, { status: 400 });
    }

    const db = await connectDB();
    await db.query("DELETE FROM matiere WHERE id_matiere = $1", [parseInt(id, 10)]);
    return Response.json({ message: "Matière supprimée" });
  } catch (err) {
    console.error("Erreur DELETE matiere:", err);
    return Response.json({ error: "Erreur serveur", details: err.message }, { status: 500 });
  }
}