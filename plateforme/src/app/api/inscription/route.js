import { connectDB } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET(request) {
  const { searchParams } = new URL(request.url);

  const page = parseInt(searchParams.get("_page")) || 1;
  const limit = parseInt(searchParams.get("_limit")) || 5;
  const offset = (page - 1) * limit;

  // Sécuriser les champs de tri pour éviter les injections SQL
  const sortField = searchParams.get("_sort") || "id_attente";
  const sortOrder = searchParams.get("_order") === "desc" ? "DESC" : "ASC";
  const searchTerm = searchParams.get("q") || "";
  const role = searchParams.get("b") || "";

  try {
    const db = await connectDB();
    
    let query = `SELECT a.*, n.nom_niveau FROM attentes a LEFT JOIN niveau n ON a.niveau_attente = n.id_niveau WHERE (a.nom_attente LIKE $1 OR a.prenom_attente LIKE $2 OR a.matricule_attente LIKE $3 OR a.username_attente LIKE $4)`;
    
    let params = [
      `%${searchTerm}%`,
      `%${searchTerm}%`,
      `%${searchTerm}%`,
      `%${searchTerm}%`
    ];
    
    // Si role est renseigné, on prend la longueur actuelle du tableau + 1 pour avoir le bon paramètre ($5)
    if (role) {
      params.push(`%${role}%`);
      query += ` AND a.role_attente LIKE $${params.length}`;
    }
    
    // On ajoute dynamiquement le LIMIT et OFFSET selon la taille actuelle de params
    params.push(limit);
    const limitIndex = params.length;

    params.push(offset);
    const offsetIndex = params.length;
    
    query += ` ORDER BY a."${sortField}" ${sortOrder} LIMIT $${limitIndex} OFFSET $${offsetIndex}`;
    
    const result = await db.query(query, params);

    return NextResponse.json(result.rows);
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

    const result = await db.query(
      "INSERT INTO attentes (matricule_attente, nom_attente, prenom_attente, username_attente, role_attente, mdp_attente, email_attente, telephone_attente, sexe_attente, status_attente, niveau_attente) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, '', $10)",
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
    await db.query("DELETE FROM attentes WHERE id_attente = $1", [id]);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
