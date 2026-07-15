import { connectDB } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET(request) {
  const { searchParams } = new URL(request.url);

  const page = parseInt(searchParams.get("_page")) || 1;
  const limit = parseInt(searchParams.get("_limit")) || 5;
  const offset = (page - 1) * limit;

  const sortField = searchParams.get("_sort") || "id_attente";
  const sortOrder = searchParams.get("_order") === "desc" ? "DESC" : "ASC";
  const searchTerm = searchParams.get("q") || "";
  const role = searchParams.get("b") || "";

  try {
    const db = await connectDB();
    
    // Requête unique avec jointure LEFT JOIN
    let query = `SELECT a.*, n.nom_niveau FROM attentes a LEFT JOIN niveau n ON a.niveau_attente = n.id_niveau WHERE (a.nom_attente LIKE ? OR a.prenom_attente LIKE ? OR a.matricule_attente LIKE ? OR a.username_attente LIKE ?) `;
    
    let params = [
      `%${searchTerm}%`,
      `%${searchTerm}%`,
      `%${searchTerm}%`,
      `%${searchTerm}%`
    ];
    
    // Ajouter le filtre de rôle si spécifié
    if (role) {
      query += ` AND a.role_attente LIKE ? `;
      params.push(`%${role}%`);
    }
    
    // Ajouter le tri et la pagination
    query += ` ORDER BY a.\`${sortField}\` ${sortOrder} LIMIT ? OFFSET ?`;
    params.push(limit, offset);
    
    const [rows] = await db.query(query, params);
    console.log(rows[0]);

    return NextResponse.json(rows);
  } catch (err) {
    console.error("Erreur API Inscription GET:", err);
    return NextResponse.json(
      { error: "Erreur lors de la récupération" },
      { status: 500 }
    );
  }
}

// POST : enregistrement d’un nouveau utilisateur
export async function POST(request) {
  try {
    const db = await connectDB();
    const body = await request.json();
    console.log(body);

    const {nom,prenom,username,matricule,mdp,email,tel,sexe,niveau,role} = body;

    if (!nom || !username || !matricule || !mdp || !email || !tel || !sexe || !role) {
      return NextResponse.json({ error: "Champs manquants" }, { status: 400 });
    }

    const [] = await db.query(
      "INSERT INTO attentes (matricule_attente, nom_attente, prenom_attente, username_attente, role_attente, mdp_attente, email_attente, telephone_attente, sexe_attente, status_attente, niveau_attente) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?,'',?)",
      [matricule, nom, prenom, username, role, mdp, email, tel, sexe, niveau]
    );

    return NextResponse.json(
      {
        nom,prenom,username,matricule,mdp,email,tel,sexe,niveau,role
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Erreur POST /api/inscription :", err);
    return NextResponse.json(
      { error: "Erreur insertion", details: err.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  try {
    const db = await connectDB();
    await db.execute("DELETE FROM attentes WHERE id_attente = ?", [id]);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
