import { connectDB } from "@/lib/db";
import { NextResponse } from "next/server";

// GET — Récupérer la liste des utilisateurs paginée et filtrée
export async function GET(request) {
  const { searchParams } = new URL(request.url);

  const page = parseInt(searchParams.get("page")) || 1;
  const limit = parseInt(searchParams.get("limit")) || 10;
  const offset = (page - 1) * limit;

  const sortField = searchParams.get("sort") || "nom";
  const sortOrder = searchParams.get("order") === "desc" ? "DESC" : "ASC";
  const searchTerm = searchParams.get("search") || "";
  const role = searchParams.get("role") || "";

  // Validation simple des colonnes pour éviter les injections SQL sur le ORDER BY
  const allowedSortFields = ["nom", "prenom", "username", "matricule", "role", "status"];
  const safeSortField = allowedSortFields.includes(sortField) ? sortField : "nom";

  try {
    const db = await connectDB();

    // Construction dynamique de la clause WHERE
    let whereClauses = [];
    let params = [];

    if (searchTerm) {
      params.push(`%${searchTerm}%`);
      whereClauses.push(`(u.nom ILIKE $${params.length} OR u.prenom ILIKE $${params.length} OR u.matricule ILIKE $${params.length} OR u.username ILIKE $${params.length})`);
    }

    if (role) {
      params.push(role);
      whereClauses.push(`u.role = $${params.length}`);
    }

    const whereSQL = whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";

    // Requête pour compter le nombre total d'éléments (essentiel pour la pagination frontend !)
    const countResult = await db.query(
      `SELECT COUNT(*) FROM utilisateur u ${whereSQL}`,
      params
    );
    const totalItems = parseInt(countResult.rows[0].count, 10);
    const totalPages = Math.ceil(totalItems / limit);

    // Requête principale
    params.push(limit, offset);
    const mainQuery = `
      SELECT u.nom, u.prenom, u.username, u.matricule, u.telephone, u.sexe, u.role, u.status, u.email, n.nom_niveau, u.id_niveau 
      FROM utilisateur u 
      LEFT JOIN niveau n ON u.id_niveau = n.id_niveau 
      ${whereSQL}
      ORDER BY u.${safeSortField} ${sortOrder}
      LIMIT $${params.length - 1} OFFSET $${params.length}
    `;

    const result = await db.query(mainQuery, params);

    return NextResponse.json({
      utilisateurs: result.rows,
      totalPages,
    });
  } catch (err) {
    console.error("Erreur API Gestion GET:", err);
    return NextResponse.json({ error: "Erreur lors de la récupération" }, { status: 500 });
  }
}

// POST — Ajouter un utilisateur
export async function POST(request) {
  try {
    const { nom, prenom, username, sexe, matricule, mdp, email, tel, niveau, role } = await request.json();
    const db = await connectDB();

    const query = `
      INSERT INTO utilisateur (nom, prenom, username, sexe, matricule, mdp, email, telephone, id_niveau, role, status) 
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'Active')
    `;
    const params = [nom, prenom, username, sexe, matricule, mdp, email, tel, niveau || null, role];

    await db.query(query, params);
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error("Erreur POST:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// DELETE — Supprimer un utilisateur
export async function DELETE(request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "ID requis" }, { status: 400 });
  }

  try {
    const db = await connectDB();
    await db.query("DELETE FROM utilisateur WHERE matricule = $1", [id]);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erreur DELETE:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// PUT — Modifier un utilisateur ou modifier son statut d'activation
export async function PUT(request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const action = searchParams.get("action");

  if (!id) {
    return NextResponse.json({ error: "ID requis" }, { status: 400 });
  }

  try {
    const db = await connectDB();

    // 1. Activation / Désactivation
    if (action === "ACTIVATION" || action === "DESACTIVATION") {
      const newStatus = action === "ACTIVATION" ? "Active" : "Desactive";
      await db.query("UPDATE utilisateur SET status = $1 WHERE matricule = $2", [newStatus, id]);
      return NextResponse.json({ success: true });
    }

    // 2. Modification classique
    const { nom, prenom, username, sexe, mdp, email, tel, niveau, role } = await request.json();

    let query = `
      UPDATE utilisateur 
      SET nom = $1, prenom = $2, username = $3, sexe = $4, email = $5, telephone = $6, role = $7, id_niveau = $8
    `;
    let params = [nom, prenom, username, sexe, email, tel, role, niveau || null];

    if (mdp) {
      query += `, mdp = $9 WHERE matricule = $10`;
      params.push(mdp, id);
    } else {
      query += ` WHERE matricule = $9`;
      params.push(id);
    }

    await db.query(query, params);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erreur PUT:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}