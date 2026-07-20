import formidable from "formidable";
import path from "path";
import fs from "fs";
import { connectDB } from "@/lib/db";

export const config = {
  api: { bodyParser: false }, // Requis pour gérer formidable sur POST et PUT
};

export default async function handler(req, res) {
  const io = res.socket?.server?.io;
  const { method, query } = req;
  const messageId = query.id;

  const db = await connectDB();

  // GET - Récupérer les annonces
  if (method === "GET") {
    const groupe = query.destinataire || "";
    try {
      // Correction de la requête PostgreSQL (en retirant le raccourci de déstructuration de tableau [rows] si non nécessaire, ou en l'adaptant)
      const result = await db.query(
        "SELECT a.*, u.username FROM annonce a JOIN utilisateur u ON u.matricule = a.matricule WHERE a.destinataire LIKE $1 ORDER BY date_envoye ASC LIMIT 50",
        [`%${groupe}%`]
      );
      return res.status(200).json(result.rows);
    } catch (err) {
      console.error("Erreur GET/api/annonce :", err);
      return res.status(500).json({ error: "Erreur serveur", details: err.message });
    }
  }

  // Configuration formidable commune pour POST et PUT
  const uploadDir = path.join(process.cwd(), "public/uploads");
  if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

  const form = formidable({
    uploadDir,
    keepExtensions: true,
    maxFileSize: 20 * 1024 * 1024,
  });

  // POST - Créer un nouveau message
  if (method === "POST") {
    return new Promise((resolve) => {
      form.parse(req, async (err, fields, files) => {
        if (err) {
          console.error("Erreur formidable:", err);
          res.status(500).json({ error: "Erreur upload" });
          return resolve();
        }

        const matricule = fields.matricule?.[0] || "Anonyme";
        const annonce = fields.annonce?.[0] || "";
        const section = fields.section?.[0] || "";
        const fileName = files.file?.[0] ? path.basename(files.file[0].filepath) : null;

        if (!matricule || !section) {
          res.status(400).json({ error: "Champs manquants" });
          return resolve();
        }

        try {
          const result = await db.query(
            "INSERT INTO annonce (matricule, contenu_annonce, file, date_envoye, destinataire) VALUES ($1, $2, $3, NOW(), $4) RETURNING *",
            [matricule, annonce, fileName, section]
          );
          
          const savedRow = result.rows[0];

          // Récupérer le username pour l'affichage immédiat
          const userQuery = await db.query("SELECT username FROM utilisateur WHERE matricule = $1", [matricule]);
          const username = userQuery.rows[0]?.username || "Anonyme";

          const savedMessage = {
            id_annonce: savedRow.id_annonce, // Utilise la clé primaire exacte de ta base
            matricule: savedRow.matricule,
            username: username,
            contenu_annonce: savedRow.contenu_annonce,
            file: savedRow.file,
            date_envoye: savedRow.date_envoye,
            destinataire: savedRow.destinataire
          };

          if (io) {
            io.to(section).emit("receive-message", savedMessage);
          }
          res.status(201).json(savedMessage);
          return resolve();
        } catch (err) {
          console.error("Erreur POST /api/annonce :", err);
          res.status(500).json({ error: "Erreur insertion", details: err.message });
          return resolve();
        }
      });
    });
  }

  // PUT - Modifier un message existant
  if (method === "PUT") {
    if (!messageId) {
      return res.status(400).json({ error: "ID de message manquant" });
    }

    return new Promise((resolve) => {
      form.parse(req, async (err, fields) => {
        if (err) {
          res.status(500).json({ error: "Erreur traitement formulaire" });
          return resolve();
        }

        const message = fields.message?.[0] || "";

        try {
          // 1. Récupérer l'annonce existante pour obtenir son "destinataire" (room)
          const findAnnonce = await db.query("SELECT destinataire FROM annonce WHERE id_annonce = $1", [messageId]);
          if (findAnnonce.rows.length === 0) {
            res.status(404).json({ error: "Annonce introuvable" });
            return resolve();
          }
          const section = findAnnonce.rows[0].destinataire;

          // 2. Mettre à jour l'annonce
          await db.query("UPDATE annonce SET contenu_annonce = $1 WHERE id_annonce = $2", [
            message,
            messageId,
          ]);

          if (io && section) {
            io.to(section).emit("message-edited", { id_annonce: messageId, contenu_annonce: message });
          }

          res.status(200).json({ success: true });
          return resolve();
        } catch (dbErr) {
          console.error("Erreur PUT /api/annonce :", dbErr);
          res.status(500).json({ error: "Erreur modification", details: dbErr.message });
          return resolve();
        }
      });
    });
  }
  
  // DELETE - Supprimer un message
  if (method === "DELETE") {
    if (!messageId) {
      return res.status(400).json({ error: "ID de message manquant" });
    }

    try {
      // 1. Trouver le destinataire pour cibler la room socket avant suppression
      const findAnnonce = await db.query("SELECT destinataire FROM annonce WHERE id_annonce = $1", [messageId]);
      if (findAnnonce.rows.length === 0) {
        return res.status(404).json({ error: "Annonce introuvable" });
      }
      const section = findAnnonce.rows[0].destinataire;

      // 2. Supprimer l'annonce
      await db.query("DELETE FROM annonce WHERE id_annonce = $1", [messageId]);

      if (io && section) {
        io.to(section).emit("message-deleted", { id_annonce: messageId });
      }

      return res.status(200).json({ success: true });
    } catch (err) {
      console.error("Erreur DELETE /api/annonce :", err);
      return res.status(500).json({ error: "Erreur suppression", details: err.message });
    }
  }
}