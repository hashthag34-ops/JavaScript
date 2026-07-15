import { connectDB } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  const db = await connectDB();

  const [rows] = await db.query(`
    SELECT n.nom_niveau as nom, COUNT(*) as nombre FROM utilisateur u JOIN niveau n ON u.id_niveau = n.id_niveau WHERE u.role = 'Etudiant' 
    GROUP BY n.nom_niveau 
    UNION
    SELECT role as nom, COUNT(*) as nombre FROM utilisateur WHERE role = 'Prof' 
  `);

  return NextResponse.json(rows);
}
