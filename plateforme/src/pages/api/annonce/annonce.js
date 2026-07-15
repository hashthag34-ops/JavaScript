import formidable from "formidable";
import path from "path";
import fs from "fs";
import { connectDB } from "@/lib/db";

export const config = {
  api: { bodyParser: false }, // Désactive le body parser par défaut
};

export default async function handler(req, res) {
  const { method, query } = req;
  const messageId = query.id;

  // GET - Récupérer les annonce
  if (method === "GET") {
    const groupe = query.destinataire || "";
    try {
      const db = await connectDB();
      let rows = [];
      [rows] = await db.query(
        "SELECT a.*, u.username FROM annonce a JOIN utilisateur u ON u.matricule = a.matricule WHERE a.destinataire LIKE ? ORDER BY date_envoye ASC LIMIT 50",
        [`%${groupe}%`]
      );
      return res.status(200).json(rows);
    } catch (err) {
      console.error("Erreur GET/api/annonce :", err);
      return res
        .status(500)
        .json({ error: "Erreur serveur", details: err.message });
    }
  }

  // POST - Créer un nouveau message
  if (method === "POST") {
    const uploadDir = path.join(process.cwd(), "public/uploads");
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

    const form = formidable({
      uploadDir,
      keepExtensions: true,
      maxFileSize: 20 * 1024 * 1024,
    });

    form.parse(req, async (err, fields, files) => {
      if (err) {
        console.error("Erreur formidable:", err);
        return res.status(500).json({ error: "Erreur upload" });
      }

      const username = fields.matricule?.[0] || "Anonyme";
      const annonce = fields.annonce?.[0] || "";
      const section = fields.section?.[0] || "";
      const fileName = files.file?.[0]
        ? path.basename(files.file[0].filepath)
        : null;

      if (!username || !section) {
        return res.status(400).json({ error: "Champs manquants" });
      }

      try {
        const db = await connectDB();
        const date_envoye = new Date();
        let result;
        [result] = await db.query(
          "INSERT INTO annonce (matricule, contenu_annonce, file, date_envoye, destinataire) VALUES (?, ?, ?, NOW(), ?)",
          [username, annonce, fileName, section]
        );

        return res.status(201).json({
          id: result.insertId,
          envoyeur: username,
          annonce,
          file: fileName,
          date_envoye,
        });
      } catch (err) {
        console.error("Erreur POST /api/annonce :", err);
        return res
          .status(500)
          .json({ error: "Erreur insertion", details: err.message });
      }
    });
  }

  // PUT - Modifier un message existant
  // PUT - Modifier un message existant
  if (method === "PUT") {
    if (!messageId) {
      return res.status(400).json({ error: "ID de message manquant" });
    }

    try {
      // Lire les données JSON du corps de la requête
      let body = "";
      req.on("data", (chunk) => {
        body += chunk.toString();
      });

      req.on("end", async () => {
        try {
          const { message } = JSON.parse(body);
          const db = await connectDB();

          await db.query("UPDATE annonce SET message = ? WHERE id_mess = ?", [
            message,
            messageId,
          ]);

          return res.status(200).json({ success: true });
        } catch (parseError) {
          console.error("Erreur parsing JSON:", parseError);
          return res.status(400).json({ error: "Données JSON invalides" });
        }
      });
    } catch (err) {
      console.error("Erreur PUT /api/annonce :", err);
      return res
        .status(500)
        .json({ error: "Erreur modification", details: err.message });
    }
  }

}
