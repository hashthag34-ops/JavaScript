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
  const { courseId } = query; // Correction ici: 'id' -> 'courseId'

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

    // Vérifier d'abord si le cours existe
    const [existingCourse] = await db.query(
      "SELECT * FROM cours WHERE id_cours = ?",
      [courseId]
    );

    if (existingCourse.length === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Cours non trouvé" });
    }

    const course = existingCourse[0];

    // Supprimer le fichier associé s'il existe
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

    // Supprimer le cours de la base de données
    await db.query("DELETE FROM cours WHERE id_cours = ?", [courseId]);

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

// Le reste du code API reste inchangé...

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

      // Vérifier d'abord si le cours existe
      const [existingCourse] = await db.query(
        "SELECT * FROM cours WHERE id_cours = ?",
        [courseId]
      );

      if (existingCourse.length === 0) {
        return res
          .status(404)
          .json({ success: false, message: "Cours non trouvé" });
      }

      const currentCourse = existingCourse[0];
      // Vérifier que l'utilisateur a le droit de modifier ce cours
      const userMatricule = fields.uploadeur ? (Array.isArray(fields.uploadeur) ? fields.uploadeur[0] : fields.uploadeur) : null;
      if (currentCourse.uploadeur !== userMatricule) {
        return res.status(403).json({
          success: false,
          message: "Vous n'avez pas le droit de modifier ce cours",
        });
      }

      // ⚠️ Extraire les champs
      const getField = (f) => (Array.isArray(f) ? f[0] : f);
      const titre = getField(fields.titre) || currentCourse.titre;
      const matiere_id =
        getField(fields.matiere_id) || currentCourse.matiere_id;
      const annee = getField(fields.annee) || currentCourse.annee;
      const uploadeur = getField(fields.uploadeur) || currentCourse.uploadeur;

      let nomFichier = currentCourse.fichier;
      let fileChanged = false;

      // Gestion du fichier s'il est fourni
      const file = files.fichier?.[0] || files.fichier;
      if (file && file.filepath) {
        // Supprimer l'ancien fichier s'il existe
        if (currentCourse.fichier) {
          const oldFilePath = path.join(form.uploadDir, currentCourse.fichier);
          if (fs.existsSync(oldFilePath)) {
            fs.unlinkSync(oldFilePath);
          }
        }

        // ✅ Créer un nouveau nom propre pour le fichier
        const extension = path.extname(
          file.originalFilename || file.originalname || ""
        );
        const titreSlug = titre
          .toLowerCase()
          .replace(/\s+/g, "_")
          .replace(/[^a-z0-9_]/g, "");
        const anneeSlug = annee.replace(/[^0-9\-]/g, "");
        nomFichier = `${titreSlug}_${anneeSlug}${extension}`;
        const newFilePath = path.join(form.uploadDir, nomFichier);

        // Déplacer le nouveau fichier
        fs.renameSync(file.filepath, newFilePath);
        fileChanged = true;
      }

      // Mettre à jour le cours dans la base de données
      await db.query(
        `UPDATE cours 
         SET titre = ?, fichier = ?, id_matiere = ?, annee_scolaire = ?, matricule = ?, date_upload = NOW()
         WHERE id_cours = ?`,
        [titre, nomFichier, matiere_id, annee, uploadeur, courseId]
      );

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

    // ⚠️ Extraire les champs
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

    // ✅ Créer un nom propre pour le fichier
    const extension = path.extname(
      file.originalFilename || file.originalname || ""
    );
    const titreSlug = titre
      .toLowerCase()
      .replace(/\s+/g, "_")
      .replace(/[^a-z0-9_]/g, "");
    const anneeSlug = annee.replace(/[^0-9\-]/g, "");
    const nomFichier = `${titreSlug}_${anneeSlug}${extension}`;
    const newFilePath = path.join(form.uploadDir, nomFichier);

    try {
      // Renommer le fichier
      fs.renameSync(file.filepath, newFilePath);

      const db = await connectDB();
      await db.query(
        "INSERT INTO cours (titre, fichier, id_matiere, annee_scolaire, matricule) VALUES ( ?, ?, ?, ?, ?)",
        [titre, nomFichier, matiere_id, annee, uploadeur]
      );

      return res.status(200).json({ success: true, filename: nomFichier });
    } catch (dbErr) {
      console.error("Erreur BDD :", dbErr);
      return res.status(500).json({ success: false, message: "Erreur BDD" });
    }
  });
}
