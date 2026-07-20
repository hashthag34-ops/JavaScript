import { connectDB } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const db = await connectDB();

    // 1. Récupérer le nombre total d'étudiants
    const totalEtudiantsRes = await db.query(
      "SELECT COUNT(*) FROM utilisateur WHERE role = 'Etudiant'"
    );
    const totalEtudiants = parseInt(totalEtudiantsRes.rows[0].count, 10);

    // 2. Récupérer le nombre total d'enseignants
    const totalProfsRes = await db.query(
      "SELECT COUNT(*) FROM utilisateur WHERE role = 'Prof'"
    );
    const totalProfs = parseInt(totalProfsRes.rows[0].count, 10);

    // 3. Récupérer le nombre total de matières
    const totalMatieresRes = await db.query(
      "SELECT COUNT(*) FROM matiere"
    );
    const totalMatieres = parseInt(totalMatieresRes.rows[0].count, 10);

    // 4. Répartition des étudiants par niveau (pour le graphique)
    const repartitionRes = await db.query(`
      SELECT n.nom_niveau AS nom, COUNT(u.matricule) AS nombre 
      FROM niveau n
      LEFT JOIN utilisateur u ON u.id_niveau = n.id_niveau AND u.role = 'Etudiant'
      GROUP BY n.id_niveau, n.nom_niveau
      ORDER BY n.nom_niveau ASC
    `);

    // Structuration propre des données retournées
    return NextResponse.json({
      summary: [
        { id: "students", nom: "Étudiants inscrits", nombre: totalEtudiants, color: "blue" },
        { id: "teachers", nom: "Enseignants actifs", nombre: totalProfs, color: "purple" },
        { id: "courses", nom: "Matières dispensées", nombre: totalMatieres, color: "emerald" },
      ],
      repartitionEtudiants: repartitionRes.rows.map(row => ({
        nom: row.nom,
        nombre: parseInt(row.nombre, 10) || 0
      }))
    });

  } catch (err) {
    console.error("Erreur API Statistique:", err);
    return NextResponse.json(
      { error: "Erreur lors de la récupération des données de statistiques" },
      { status: 500 }
    );
  }
}