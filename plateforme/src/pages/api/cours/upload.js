import formidable from "formidable";
import fs from "fs";
import path from "path";
import pool from "@/lib/db"; // Utilisation directe de l'instance pool importée

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req, res) {
  const io = res.socket?.server?.io;
  const { method, query } = req;
  const { courseId } = query;

  if (method === "DELETE") {
    return handleDeleteRequest(req, res, courseId, io);
  }

  if (method === "PUT") {
    return handlePutRequest(req, res, courseId, io);
  }

  if (method === "POST") {
    return handlePostRequest(req, res, io);
  }

  return res
    .status(405)
    .json({ success: false, message: "Méthode non autorisée" });
}

// DELETE - Supprimer un cours
async function handleDeleteRequest(req, res, courseId, io) {
  if (!courseId || courseId === "undefined") {
    return res.status(400).json({ success: false, message: "ID du cours manquant" });
  }

  try {
    const result = await pool.query(
      `SELECT c.*, m.id_niveau 
       FROM cours c 
       JOIN matiere m ON c.id_matiere = m.id_matiere 
       WHERE c.id_cours = $1`,
      [courseId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: "Cours non trouvé" });
    }

    const course = result.rows[0];
    const niveauId = course.id_niveau;

    if (course.fichier) {
      const filePath = path.join(process.cwd(), "public/uploads", course.fichier);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await pool.query("DELETE FROM cours WHERE id_cours = $1", [courseId]);

    if (io && niveauId) {
      io.to(niveauId.toString()).emit("course-deleted", { id_cours: Number(courseId) });
    }

    return res.status(200).json({ success: true });
  } catch (poolErr) {
    console.error("Erreur BDD lors de la suppression :", poolErr);
    return res.status(500).json({ success: false, message: "Erreur lors de la suppression" });
  }
}

// Helper utilitaire pour parser Formidable
const parseForm = (req, uploadDir) => {
  const form = formidable({ multiples: false, uploadDir, keepExtensions: true });
  return new Promise((resolve, reject) => {
    form.parse(req, (err, fields, files) => {
      if (err) reject(err);
      else resolve({ fields, files });
    });
  });
};

// PUT - Modifier un cours
async function handlePutRequest(req, res, courseId, io) {
  if (!courseId || courseId === "undefined") {
    return res.status(400).json({ success: false, message: "ID du cours manquant" });
  }

  const uploadDir = path.join(process.cwd(), "public/uploads");
  if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

  try {
    const { fields, files } = await parseForm(req, uploadDir);

    const result = await pool.query("SELECT * FROM cours WHERE id_cours = $1", [courseId]);
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: "Cours non trouvé" });
    }

    const currentCourse = result.rows[0];
    const getField = (f) => (Array.isArray(f) ? f[0] : f);

    const titre = getField(fields.titre) || currentCourse.titre;
    
    // Sécurisation du type entier pour la BDD (évite l'erreur 22P02)
    const rawMatiereId = getField(fields.matiere_id);
    const matiere_id = rawMatiereId ? parseInt(rawMatiereId, 10) : currentCourse.id_matiere;

    const annee = getField(fields.annee) || currentCourse.annee_scolaire;
    const uploadeur = getField(fields.uploadeur) || currentCourse.matricule;

    let nomFichier = currentCourse.fichier;

    const file = files.fichier?.[0] || files.fichier;
    if (file && file.filepath) {
      // Suppression de l'ancien fichier
      if (currentCourse.fichier) {
        const oldFilePath = path.join(uploadDir, currentCourse.fichier);
        if (fs.existsSync(oldFilePath)) fs.unlinkSync(oldFilePath);
      }

      const extension = path.extname(file.originalFilename || file.originalname || "");
      const titreSlug = titre.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");
      const anneeSlug = annee.replace(/[^0-9\-]/g, "");
      nomFichier = `${titreSlug}_${anneeSlug}_${Date.now()}${extension}`;
      
      fs.renameSync(file.filepath, path.join(uploadDir, nomFichier));
    }

    await pool.query(
      `UPDATE cours 
       SET titre = $1, fichier = $2, id_matiere = $3, annee_scolaire = $4, matricule = $5, date_upload = NOW()
       WHERE id_cours = $6`,
      [titre, nomFichier, matiere_id, annee, uploadeur, courseId]
    );

    const detailsQuery = await pool.query(
      `SELECT c.*, m.nom_matiere as matiere, n.nom_niveau, n.id_niveau, u.username
       FROM cours c
       JOIN matiere m ON c.id_matiere = m.id_matiere
       JOIN niveau n ON m.id_niveau = n.id_niveau
       LEFT JOIN utilisateur u ON c.matricule = u.matricule
       WHERE c.id_cours = $1`,
      [courseId]
    );

    const updatedCourse = detailsQuery.rows[0];

    if (io && updatedCourse) {
      io.to(updatedCourse.id_niveau.toString()).emit("course-updated", updatedCourse);
      if (currentCourse.id_niveau && currentCourse.id_niveau !== updatedCourse.id_niveau) {
        io.to(currentCourse.id_niveau.toString()).emit("course-deleted", { id_cours: Number(courseId) });
      }
    }

    return res.status(200).json({ success: true, course: updatedCourse });
  } catch (poolErr) {
    console.error("Erreur PUT :", poolErr);
    return res.status(500).json({ success: false, message: "Erreur serveur" });
  }
}

// POST - Créer un nouveau cours
async function handlePostRequest(req, res, io) {
  const uploadDir = path.join(process.cwd(), "public/uploads");
  if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

  try {
    const { fields, files } = await parseForm(req, uploadDir);

    const getField = (f) => (Array.isArray(f) ? f[0] : f);
    const titre = getField(fields.titre);
    
    // Sécurisation du type entier pour PostgreSQL
    const rawMatiereId = getField(fields.matiere_id);
    const matiere_id = rawMatiereId ? parseInt(rawMatiereId, 10) : null;

    const annee = getField(fields.annee);
    const uploadeur = getField(fields.uploadeur);

    if (!matiere_id) {
      return res.status(400).json({ success: false, message: "La matière sélectionnée est invalide" });
    }

    const file = files.fichier?.[0] || files.fichier;
    if (!file || !file.filepath) {
      return res.status(400).json({ success: false, message: "Fichier manquant" });
    }

    const extension = path.extname(file.originalFilename || file.originalname || "");
    const titreSlug = titre.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");
    const anneeSlug = annee ? annee.replace(/[^0-9\-]/g, "") : "sans_annee";
    const nomFichier = `${titreSlug}_${anneeSlug}_${Date.now()}${extension}`;
    const newFilePath = path.join(uploadDir, nomFichier);

    fs.renameSync(file.filepath, newFilePath);

    // Insertion direct avec pool (sans connectpool())
    const insertResult = await pool.query(
      `INSERT INTO cours (titre, fichier, id_matiere, annee_scolaire, matricule, date_upload) 
       VALUES ($1, $2, $3, $4, $5, NOW()) RETURNING id_cours`,
      [titre, nomFichier, matiere_id, annee, uploadeur]
    );

    const newCourseId = insertResult.rows[0].id_cours;

    const detailsQuery = await pool.query(
      `SELECT c.*, m.nom_matiere as matiere, n.nom_niveau, n.id_niveau, u.username
       FROM cours c
       JOIN matiere m ON c.id_matiere = m.id_matiere
       JOIN niveau n ON m.id_niveau = n.id_niveau
       LEFT JOIN utilisateur u ON c.matricule = u.matricule
       WHERE c.id_cours = $1`,
      [newCourseId]
    );

    const savedCourse = detailsQuery.rows[0];

    if (io && savedCourse) {
      io.to(savedCourse.id_niveau.toString()).emit("course-created", savedCourse);
    }

    return res.status(200).json({ success: true, course: savedCourse });
  } catch (poolErr) {
    console.error("Erreur POST :", poolErr);
    return res.status(500).json({ success: false, message: "Erreur BDD ou serveur" });
  }
}