import formidable from "formidable";
import path from "path";
import fs from "fs";
import { connectDB } from "@/lib/db";
import { socketHandler } from "@/lib/socket";

export const config = {
  api: { bodyParser: false }, // Désactive le body parser par défaut
};

export default async function handler(req, res) {
  // Tout en haut de ton handler d'API de messages existant :
  const io = res.socket?.server?.io; // Récupère l'instance globale de Socket.io
  const { method, query } = req;
  const messageId = query.id;

  // GET - Récupérer les messages
  if (method === "GET") {
    const groupe = query.groupe || "";
    try {
      const db = await connectDB();
      const  result  = await db.query(
        "SELECT m.*, u.username FROM message m JOIN utilisateur u ON m.matricule = u.matricule WHERE groupe LIKE $1 ORDER BY date_envoye ASC LIMIT 50",
        [`%${groupe}%`]
      );
      return res.status(200).json(result.rows);
    } catch (err) {
      console.error("Erreur GET/api/messages :", err);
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

      const username = fields.username?.[0] || "Anonyme";
      const message = fields.message?.[0] || "";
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
        const result = await db.query(
          "INSERT INTO message (matricule, contenu_mess, file, date_envoye, groupe) VALUES ($1, $2, $3, NOW(), $4) RETURNING id_mess",
          [username, message, fileName, section]
        );
        const savedMessage = {
          id_mess: result.rows[0].id_mess,
          username: username,
          contenu_mess: message,
          file: fileName,
          date_envoye: date_envoye,
          groupe: section
        };
        if (io) {
          io.to(section).emit("receive-message", savedMessage);
        }
        return res.status(200).json(savedMessage);
      } catch (err) {
        console.error("Erreur POST /api/messages :", err);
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

          await db.query(
            "UPDATE message SET contenu_mess = $1 WHERE id_mess = $2",
            [message, messageId]
          );
          // Après ton UPDATE en BDD :
          if (io) {
            io.to(section).emit("message-edited", { id_mess: messageId, contenu_mess: message });
          }
          return res.status(200).json({ success: true });
        } catch (parseError) {
          console.error("Erreur parsing JSON:", parseError);
          return res.status(400).json({ error: "Données JSON invalides" });
        }
      });
    } catch (err) {
      console.error("Erreur PUT /api/messages :", err);
      return res
        .status(500)
        .json({ error: "Erreur modification", details: err.message });
    }
  }

  if (method === "DELETE") {
    if (!messageId) {
      return res.status(400).json({ error: "ID de message manquant" });
    }
    try {
      const db = await connectDB();

      const result = await db.query("DELETE FROM message  WHERE id_mess = $1", [
        messageId,
      ]);

      // Après ton DELETE en BDD :
      if (io) {
        io.to(section).emit("message-deleted", { id_mess: messageId });
      }

      return res.status(200).json({ success: true });
    } catch (err) {
      console.error("Erreur PUT /api/messages :", err);
      return res
        .status(500)
        .json({ error: "Erreur suppression", details: err.message });
    }
  }
}
