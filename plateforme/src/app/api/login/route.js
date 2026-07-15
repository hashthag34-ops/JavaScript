import { connectDB } from "@/lib/db";

export async function POST(req) {
  try {
    console.log("Requête POST /api/login reçue");
    // Vérification du contenu de la requête
    const { matricule, password } = await req.json();

    if (!matricule || !password) {
      return new Response(JSON.stringify({ message: "Champs manquants" }), {
        status: 400,
      });
    }

    const db = await connectDB();
    const [user] = await db.query(
        `SELECT u.matricule, u.username, u.mdp, u.id_niveau, u.role, u.status, n.nom_niveau 
         FROM utilisateur u 
         LEFT JOIN niveau n ON u.id_niveau = n.id_niveau
         WHERE u.matricule = ?`,
        [matricule]
      );
    if (user.length === 0) {
      return new Response(
        JSON.stringify({ message: "Utilisateur non trouvé" }),
        { status: 401 }
      );
    }
    const us = user[0];
    if (password !== us.mdp) {
      return new Response(
        JSON.stringify({ message: "Mot de passe incorrect" }),
        { status: 401 }
      );
    }
    if (us.status !== "Active") {
      return new Response(
        JSON.stringify({ message: "Ce compte est bloqué" }),
        { status: 401 }
      );
    }
    //sinon
    return new Response(
      JSON.stringify({
        message: "Connexion réussie",
        matricule: us.matricule,
        username: us.username,
        role: us.role,
        niveau: us.nom_niveau,
        id_niveau: us.id_niveau,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    );
  } catch (err) {
    console.error("Erreur POST /api/login:", err);
    return new Response(JSON.stringify({ message: "Erreur serveur" }), {
      status: 500,
    });
  }
}
