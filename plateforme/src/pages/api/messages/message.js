import formidable from "formidable";
import path from "path";
import fs from "fs";
import pool from "@/lib/db";

export const config = {
  api: { bodyParser: false },
};

export default async function handler(req, res) {
  // Récupération fiable de l'instance Socket.io
  const io = global.io || res.socket?.server?.io;

  const { method, query } = req;
  const messageId = query.id;
  const section = query.section;

  // GET - Récupérer les messages
  if (method === "GET") {
    const groupe = query.groupe || "";
    try {
      const result = await pool.query(
        "SELECT m.*, u.username FROM message m JOIN utilisateur u ON m.matricule = u.matricule WHERE groupe LIKE $1 ORDER BY date_envoye ASC LIMIT 50",
        [`%${groupe}%`]
      );
      return res.status(200).json(result.rows);
    } catch (err) {
      console.error("Erreur GET /api/messages :", err);
      return res.status(500).json({ error: "Erreur serveur", details: err.message });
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

    return new Promise((resolve) => {
      form.parse(req, async (err, fields, files) => {
        if (err) {
          console.error("Erreur formidable:", err);
          res.status(500).json({ error: "Erreur upload" });
          return resolve();
        }

        const matricule = fields.username?.[0] || "Anonyme";
        const message = fields.message?.[0] || "";
        const targetSection = fields.section?.[0] || "";
        const fileName = files.file?.[0]
          ? path.basename(files.file[0].filepath)
          : null;

        if (!matricule || !targetSection) {
          res.status(400).json({ error: "Champs manquants" });
          return resolve();
        }

        try {
          const result = await pool.query(
            "INSERT INTO message (matricule, contenu_mess, file, date_envoye, groupe) VALUES ($1, $2, $3, NOW(), $4) RETURNING *",
            [matricule, message, fileName, targetSection]
          );

          const savedRows = result.rows[0];
          const userQuery = await pool.query("SELECT username FROM utilisateur WHERE matricule = $1", [matricule]);
          const username = userQuery.rows[0]?.username || "Anonyme";

          const savedMessage = {
            id_mess: savedRows.id_mess,
            username: username,
            matricule: savedRows.matricule,
            contenu_mess: savedRows.contenu_mess,
            file: savedRows.file,
            date_envoye: savedRows.date_envoye,
            groupe: savedRows.groupe
          };

          // Émission du message à TOUS les membres de la room (y compris l'émetteur)
          if (io) {
            io.to(targetSection).emit("receive-message", savedMessage);
          } else {
            console.error("❌ ERREUR : Instance Socket.io introuvable lors du POST !");
          }

          res.status(201).json(savedMessage);
          return resolve();
        } catch (dbErr) {
          console.error("Erreur POST /api/messages :", dbErr);
          res.status(500).json({ error: "Erreur insertion", details: dbErr.message });
          return resolve();
        }
      });
    });
  }

  // PUT - Modifier un message
  if (method === "PUT") {
    if (!messageId) {
      return res.status(400).json({ error: "ID de message manquant" });
    }

    return new Promise((resolve) => {
      let body = "";
      req.on("data", (chunk) => { body += chunk.toString(); });

      req.on("end", async () => {
        try {
          const { message } = JSON.parse(body);

          await pool.query(
            "UPDATE message SET contenu_mess = $1 WHERE id_mess = $2",
            [message, messageId]
          );

          if (io && section) {
            io.to(section).emit("message-edited", { id_mess: Number(messageId), contenu_mess: message });
          }

          res.status(200).json({ success: true });
          return resolve();
        } catch (parseError) {
          console.error("Erreur modification:", parseError);
          res.status(500).json({ error: "Erreur modification" });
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
      await pool.query("DELETE FROM message WHERE id_mess = $1", [messageId]);

      if (io && section) {
        io.to(section).emit("message-deleted", { id_mess: Number(messageId) });
      }

      return res.status(200).json({ success: true });
    } catch (err) {
      console.error("Erreur DELETE /api/messages :", err);
      return res.status(500).json({ error: "Erreur suppression", details: err.message });
    }
  }
}