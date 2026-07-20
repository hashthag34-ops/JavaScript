import formidable from "formidable";
import fs from "fs";
import path from "path";
import { connectDB } from "@/lib/db";

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req, res) {
  const { method, query } = req;
  const { courseId } = query;

  // Méthode DELETE pour supprimer un cours
  if (method === "DELETE") {
    return handleDeleteRequest(req, res, courseId);
  }

  // Méthode PUT pour modifier un cours
  if (method === "PUT") {
    return handlePutRequest(req, res, courseId);
  }

  // Méthode POST pour créer un nouveau cours
  if (method === "POST") {
    return handlePostRequest(req, res);
  }

  return res
    .status(405)
    .json({ success: false, message: "Méthode non autorisée" });
}

// 🌐 Fonction utilitaire pour émettre l'événement Socket.io à tout le monde
function emitCoursUpdate(res) {
  const io = res.socket?.server?.io;
  if (io) {
    console.log("📢 Diffusion de l'événement 'cours-mis-a-jour' via Socket.io");
    io.emit("cours-mis-a-jour"); // Envoie à tous les clients connectés
  } else {
    console.log("⚠️ Instance Socket.io non trouvée sur le serveur");
  }
}

// Gestion de la requête DELETE (suppression)
async function handleDeleteRequest(req, res, courseId) {
  if (!courseId) {
    return res.status(400).json({
      success: false,
      message: "ID du cours manquant",
    });
  }

  try {
    const db = await connectDB();

    const result = await db.query(
      "SELECT * FROM cours WHERE id_cours = $1",
      [courseId]
    );

    if (result.rows.length === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Cours non trouvé" });
    }

    const course = result.rows[0];

    if (course.fichier) {
      const filePath = path.join(
        process.cwd(),
        "public/uploads",
        course.fichier
      );
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await db.query("DELETE FROM cours WHERE id_cours = $1", [courseId]);

    // 🟢 Diffusion de la mise à jour en temps réel
    emitCoursUpdate(res);

    return res.status(200).json({
      success: true,
      message: "Cours supprimé avec succès",
    });
  } catch (dbErr) {
    console.error("Erreur BDD lors de la suppression :", dbErr);
    return res.status(500).json({
      success: false,
      message: "Erreur lors de la suppression du cours",
    });
  }
}

// Gestion de la requête PUT (modification)
async function handlePutRequest(req, res, courseId) {
  if (!courseId) {
    return res.status(400).json({
      success: false,
      message: "ID du cours manquant",
    });
  }

  const form = formidable({ multiples: false });
  form.uploadDir = path.join(process.cwd(), "public/uploads");
  form.keepExtensions = true;

  if (!fs.existsSync(form.uploadDir)) {
    fs.mkdirSync(form.uploadDir, { recursive: true });
  }

  form.parse(req, async (err, fields, files) => {
    if (err) {
      console.error("Erreur formidable :", err);
      return res.status(500).json({ success: false, message: "Erreur upload" });
    }

    try {
      const db = await connectDB();

      const result = await db.query(
        "SELECT * FROM cours WHERE id_cours = $1",
        [courseId]
      );

      if (result.rows.length === 0) {
        return res
          .status(404)
          .json({ success: false, message: "Cours non trouvé" });
      }

      const currentCourse = result.rows[0]; // Correction ici (existingCourse -> result.rows[0])
      
      const userMatricule = fields.uploadeur ? (Array.isArray(fields.uploadeur) ? fields.uploadeur[0] : fields.uploadeur) : null;
      if (currentCourse.matricule !== userMatricule) {
        return res.status(403).json({
          success: false,
          message: "Vous n'avez pas le droit de modifier ce cours",
        });
      }

      const getField = (f) => (Array.isArray(f) ? f[0] : f);
      const titre = getField(fields.titre) || currentCourse.titre;
      const matiere_id = getField(fields.matiere_id) || currentCourse.id_matiere;
      const annee = getField(fields.annee) || currentCourse.annee_scolaire;
      const uploadeur = getField(fields.uploadeur) || currentCourse.matricule;

      let nomFichier = currentCourse.fichier;
      let fileChanged = false;

      const file = files.fichier?.[0] || files.fichier;
      if (file && file.filepath) {
        if (currentCourse.fichier) {
          const oldFilePath = path.join(form.uploadDir, currentCourse.fichier);
          if (fs.existsSync(oldFilePath)) {
            fs.unlinkSync(oldFilePath);
          }
        }

        const extension = path.extname(file.originalFilename || file.originalname || "");
        const titreSlug = titre
          .toLowerCase()
          .replace(/\s+/g, "_")
          .replace(/[^a-z0-9_]/g, "");
        const anneeSlug = annee.replace(/[^0-9\-]/g, "");
        nomFichier = `${titreSlug}_${anneeSlug}${extension}`;
        const newFilePath = path.join(form.uploadDir, nomFichier);

        fs.renameSync(file.filepath, newFilePath);
        fileChanged = true;
      }

      await db.query(
        `UPDATE cours 
         SET titre = $1, fichier = $2, id_matiere = $3, annee_scolaire = $4, matricule = $5, date_upload = NOW()
         WHERE id_cours = $6`,
        [titre, nomFichier, matiere_id, annee, uploadeur, courseId]
      );

      // 🟢 Diffusion de la mise à jour en temps réel
      emitCoursUpdate(res);

      return res.status(200).json({
        success: true,
        message: "Cours modifié avec succès",
        filename: nomFichier,
        fileChanged: fileChanged,
      });
    } catch (dbErr) {
      console.error("Erreur BDD lors de la modification :", dbErr);
      return res
        .status(500)
        .json({
          success: false,
          message: "Erreur lors de la modification du cours",
        });
    }
  });
}

// Gestion de la requête POST (création)
async function handlePostRequest(req, res) {
  const form = formidable({ multiples: false });
  form.uploadDir = path.join(process.cwd(), "public/uploads");
  form.keepExtensions = true;

  if (!fs.existsSync(form.uploadDir)) {
    fs.mkdirSync(form.uploadDir, { recursive: true });
  }

  form.parse(req, async (err, fields, files) => {
    if (err) {
      console.error("Erreur formidable :", err);
      return res.status(500).json({ success: false, message: "Erreur upload" });
    }

    const getField = (f) => (Array.isArray(f) ? f[0] : f);
    const titre = getField(fields.titre);
    const matiere_id = getField(fields.matiere_id);
    const annee = getField(fields.annee);
    const uploadeur = getField(fields.uploadeur);

    const file = files.fichier?.[0] || files.fichier;
    if (!file || !file.filepath) {
      return res
        .status(400)
        .json({ success: false, message: "Fichier manquant ou incorrect" });
    }

    const extension = path.extname(file.originalFilename || file.originalname || "");
    const titreSlug = titre
      .toLowerCase()
      .replace(/\s+/g, "_")
      .replace(/[^a-z0-9_]/g, "");
    const anneeSlug = annee.replace(/[^0-9\-]/g, "");
    const nomFichier = `${titreSlug}_${anneeSlug}${extension}`;
    const newFilePath = path.join(form.uploadDir, nomFichier);

    try {
      fs.renameSync(file.filepath, newFilePath);

      const db = await connectDB();
      await db.query(
        "INSERT INTO cours (titre, fichier, id_matiere, annee_scolaire, matricule) VALUES ($1, $2, $3, $4, $5)",
        [titre, nomFichier, matiere_id, annee, uploadeur]
      );

      // 🟢 Diffusion de la mise à jour en temps réel
      emitCoursUpdate(res);

      return res.status(200).json({ success: true, filename: nomFichier });
    } catch (dbErr) {
      console.error("Erreur BDD :", dbErr);
      return res.status(500).json({ success: false, message: "Erreur BDD" });
    }
  });
}