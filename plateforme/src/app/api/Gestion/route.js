import { connectDB } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET(request) {
  const { searchParams } = new URL(request.url);

  const page = parseInt(searchParams.get("_page")) || 1;
  const limit = parseInt(searchParams.get("_limit")) || 5;
  const offset = (page - 1) * limit;

  const sortField = searchParams.get("_sort") || "nom";
  const sortOrder = searchParams.get("_order") === "desc" ? "DESC" : "ASC";
  const searchTerm = searchParams.get("q") || "";
  const role = searchParams.get("b") || "";

  if (role == "") {
    try {
      const db = await connectDB();

      const [rows] = await db.query(
        `SELECT u.nom, u.prenom, u.username, u.mdp, u.matricule, u.telephone, u.sexe, u.role, u.status, n.nom_niveau FROM utilisateur u LEFT JOIN niveau n ON u.id_niveau = n.id_niveau 
         WHERE u.nom LIKE ? OR u.prenom LIKE ? OR u.matricule LIKE ? OR u.username LIKE ? 
         ORDER BY \`${sortField}\` ${sortOrder}
         LIMIT ? OFFSET ?`,
        [
          `%${searchTerm}%`,
          `%${searchTerm}%`,
          `%${searchTerm}%`,
          `%${searchTerm}%`,
          limit,
          offset,
        ]
      );

      return NextResponse.json(rows);
    } catch (err) {
      console.error("Erreur API Gestion GET:", err);
      return NextResponse.json(
        { error: "Erreur lors de la récupération" },
        { status: 500 }
      );
    }
  } else {
    try {
      const db = await connectDB();

      const [rows] = await db.query(
        `SELECT u.nom, u.prenom, u.username, u.mdp, u.matricule, u.telephone, u.sexe, u.role, u.status, n.nom_niveau FROM utilisateur u LEFT JOIN niveau n ON u.id_niveau = n.id_niveau  
         WHERE u.role LIKE ? AND (u.nom LIKE ? OR u.prenom LIKE ? OR u.matricule LIKE ? OR u.username LIKE ?) 
         ORDER BY \`${sortField}\` ${sortOrder}
         LIMIT ? OFFSET ?`,
        [
          `%${role}%`,
          `%${searchTerm}%`,
          `%${searchTerm}%`,
          `%${searchTerm}%`,
          `%${searchTerm}%`,
          limit,
          offset,
        ]
      );

      return NextResponse.json(rows);
    } catch (err) {
      console.error("Erreur API Gestion GET:", err);
      return NextResponse.json(
        { error: "Erreur lors de la récupération" },
        { status: 500 }
      );
    }
  }
}

export async function POST(request) {
  const {
    nom,
    prenom,
    username,
    sexe,
    matricule,
    mdp,
    email,
    tel,
    niveau,
    role,
  } = await request.json();

  try {
    const db = await connectDB();
    let query1 = `INSERT INTO utilisateur (nom, prenom, username, sexe, matricule, mdp, email, telephone, id_niveau, role, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active') `;
    let params1 = [
      nom,
      prenom,
      username,
      sexe,
      matricule,
      mdp,
      email,
      tel,
      niveau,
      role,
    ];
    let query2 = `INSERT INTO utilisateur (nom, prenom, username, sexe, matricule, mdp, email, telephone, role, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active') `;
    let params2 = [
      nom,
      prenom,
      username,
      sexe,
      matricule,
      mdp,
      email,
      tel,
      role,
    ];
    if (niveau == "" || niveau == null) {
      await db.execute(query2, params2);
      return NextResponse.json({ success: true });
    } else {
      await db.execute(query1, params1);
      return NextResponse.json({ success: true });
    }
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function DELETE(request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  try {
    const db = await connectDB();
    await db.execute("DELETE FROM utilisateurs WHERE matricule = ?", [id]);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function PUT(request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const action = searchParams.get("action");
  
  // Gestion de l'activation/désactivation
  if (action === "ACTIVATION" || action === "DESACTIVATION") {
    try {
      const db = await connectDB();
      const newStatus = action === "ACTIVATION" ? "Active" : "Desactive";
      
      await db.execute(
        "UPDATE utilisateur SET status = ? WHERE matricule = ?",
        [newStatus, id]
      );
      
      return NextResponse.json({ success: true });
    } catch (error) {
      console.error(error);
      return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
    }
  }
  
  // Gestion de la modification normale
  const { nom, prenom, username, sexe, mdp, email, tel, niveau, role } =
    await request.json();

  try {
    const db = await connectDB();
    
    // Commencez par construire les parties de la requête
    let query = "UPDATE utilisateur SET nom = ?, prenom = ?, username = ?, sexe = ?, email = ?, telephone = ?";
    let params = [nom, prenom, username, sexe, email, tel];
    
    // Ajoutez le mot de passe seulement s'il est fourni
    if (mdp) {
      query += ", mdp = ?";
      params.push(mdp);
    }
    
    // Ajoutez le niveau seulement s'il est fourni
    if (niveau) {
      query += ", id_niveau = ?";
      params.push(niveau);
    }
    
    // Ajoutez toujours le rôle et l'ID à la fin
    query += ", role = ? WHERE matricule = ?";
    params.push(role, id);
    
    await db.execute(query, params);
    return NextResponse.json({ success: true });
    
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}