"use client";
import { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import { Plus, Search, Edit, Trash2, Download, X, ChevronUp, ChevronDown, BookOpen, Upload, Filter } from "lucide-react";
import Layout from "@/component/admin/Layout";
import "@/css/Gestion.css";
import {getMatricule} from "@/lib/controle";

let socket;

export default function GestionCoursAdmin() {
  const [matricule, setMatricule] = useState("");
  const [cours, setCours] = useState([]);
  const [niveaux, setNiveaux] = useState([]);
  const [matieres, setMatieres] = useState([]);
  const [modalmatieres, setModalMatieres] = useState([]);
  const [niveauChoisi, setNiveauChoisi] = useState("");
  const [selectedNiveau, setSelectedNiveau] = useState("");
  const [selectedMatiere, setSelectedMatiere] = useState("");
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [sortField, setSortField] = useState("date_upload");
  const [sortOrder, setSortOrder] = useState("desc");
  const [searchTerm, setSearchTerm] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fileInputRef = useRef(null);
  const containerRef = useRef(null);

  const [formData, setFormData] = useState({
    titre: "",
    niveau_id: "",
    matiere_id: "",
    annee: "",
    fichier: null,
    uploadeur: "",
  });

  // Init Socket.io
  useEffect(() => {
    const socketInitializer = async () => {
      await fetch("/api/socket");
      
      socket = io({
        path: "/api/socket",
      });

      socket.on("connect", () => {
        console.log("WebSocket connecté pour la gestion des cours !");
      });

      socket.on("course-created", (newCourse) => {
        setCours((prev) => [newCourse, ...prev]);
      });

      socket.on("course-updated", (updatedCourse) => {
        setCours((prev) =>
          prev.map((c) => (c.id_cours === updatedCourse.id_cours ? updatedCourse : c))
        );
      });

      socket.on("course-deleted", (data) => {
        setCours((prev) => prev.filter((c) => c.id_cours !== data.id_cours));
      });
    };

    socketInitializer();

    return () => {
      if (socket) socket.disconnect();
    };
  }, []);

  useEffect(() => {
    if (socket && selectedNiveau) {
      socket.emit("join-room", selectedNiveau.toString());
    }
  }, [selectedNiveau]);

  const fetchNiveaux = async () => {
    try {
      const res = await fetch("/api/niveaux");
      const data = await res.json();
      setNiveaux(data);
    } catch (err) {
      setError("Erreur lors du chargement des niveaux");
    }
  };

  const fetchMatieres = async (niveauId) => {
    try {
      if (!niveauId) {
        setMatieres([]);
        return;
      }
      const params = new URLSearchParams({ niveau: niveauId });
      const res = await fetch(`/api/matieres?${params.toString()}`);
      const data = await res.json();
      setMatieres(data);
    } catch (err) {
      setError("Erreur lors du chargement des matières");
    }
  };

  const fetchModalMatieres = async () => {
    try {
      const res = await fetch(`/api/matieres`);
      const data = await res.json();
      setModalMatieres(data);
    } catch (err) {
      setError("Erreur lors du chargement des matières sur le modal");
    }
  };

  const fetchCours = async (niveauParam, matiereParam) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        niveau: niveauParam,
        b: matiereParam,
        _page: page,
        _limit: limit,
        _sort: sortField,
        _order: sortOrder,
        q: searchTerm,
      });

      const res = await fetch(`/api/cours?${params.toString()}`);
      if (!res.ok) throw new Error("Erreur réseau");

      const data = await res.json();
      setCours(data);
    } catch (err) {
      setError("Erreur lors du chargement des cours");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const mat = getMatricule();
    if (mat) {
      setFormData((prev) => ({ ...prev, uploadeur: mat }));
      setMatricule(mat);
    }
    fetchNiveaux();
    fetchModalMatieres();
  }, []);

  useEffect(() => {
    if (selectedNiveau) {
      fetchMatieres(selectedNiveau);
      setSelectedMatiere("");
    }
  }, [selectedNiveau]);

  useEffect(() => {
    if (selectedNiveau) {
      fetchCours(selectedNiveau, selectedMatiere);
    }
  }, [selectedNiveau, selectedMatiere, page, sortField, sortOrder, searchTerm]);

  const handleChange = (e) => {
    const { name, value, files } = e.target;
  
    if (name === "fichier") {
      setFormData({ ...formData, fichier: files[0] });
    } else if (name === "matiere_id") {
      const selected = modalmatieres.find((m) => m.id_matiere.toString() === value);
      setFormData({
        ...formData,
        matiere_id: value,
        niveau_id: selected ? selected.id_niveau : "",
      });
      setNiveauChoisi(selected ? selected.nom_niveau : "");
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    const data = new FormData();
    for (const key in formData) {
      if (formData[key] !== null) {
        data.append(key, formData[key]);
      }
    }

    const url = editingId ? `/api/cours/upload?courseId=${editingId}` : "/api/cours/upload";
    const method = editingId ? "PUT" : "POST";

    try {
      const res = await fetch(url, { method, body: data });
      const result = await res.json();

      if (result.success) {
        alert(editingId ? "Cours modifié avec succès !" : "Cours ajouté avec succès !");
        resetForm();
        fetchCours(selectedNiveau, selectedMatiere);
      } else {
        alert("Erreur lors de l'envoi.");
      }
    } catch (err) {
      alert("Erreur réseau lors de l'envoi.");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (c) => {
    setEditingId(c.id_cours);
    setFormData({
      titre: c.titre,
      niveau_id: c.id_niveau,
      matiere_id: c.id_matiere,
      annee: c.annee_scolaire,
      fichier: null,
      uploadeur: c.matricule,
    });
    setNiveauChoisi(c.nom_niveau || "");
    if (fileInputRef.current) {
      fileInputRef.current.value = null;
    }
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!confirm("Supprimer ce cours ?")) return;
    
    try {
      const res = await fetch(`/api/cours/upload?courseId=${id}`, { method: "DELETE" });
      const result = await res.json();
      
      if (result.success) {
        alert("Cours supprimé !");
        setCours((prev) => prev.filter((c) => c.id_cours !== id));
      } else {
        alert("Erreur lors de la suppression.");
      }
    } catch (err) {
      alert("Erreur lors de la suppression.");
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setShowModal(false);
    setFormData({
      titre: "",
      niveau_id: "",
      matiere_id: "",
      annee: "",
      fichier: null,
      uploadeur: matricule || "",
    });
    setNiveauChoisi("");
    if (fileInputRef.current) {
      fileInputRef.current.value = null;
    }
  };

  const toggleSort = (field) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
    setPage(1);
  };

  const sortIndicator = (field) => {
    if (sortField !== field) return <ChevronUp size={14} style={{ opacity: 0.3 }} />;
    return sortOrder === "asc" ? <ChevronUp size={14} /> : <ChevronDown size={14} />;
  };

  return (
    <Layout>
      <div className="gestion-container" ref={containerRef}>
        {/* HEADER */}
        <div className="gestion-header">
          <h2>
            <BookOpen size={22} style={{ marginRight: "8px", verticalAlign: "middle" }} />
            Gestion des Cours
          </h2>
          <div className="header-stats" style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
            <span className="stat-badge">{cours.length} Cours affichés</span>
            <button
              className="add-user-btn"
              onClick={() => {
                resetForm();
                setShowModal(true);
              }}
            >
              <Plus size={18} />
              Ajouter un cours
            </button>
          </div>
        </div>

        {/* FILTRES & RECHERCHE */}
        <div className="filters-container">
          <div className="search-box">
            <Search size={18} />
            <input
              type="text"
              placeholder="Rechercher un cours..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <select
            className="role-filter"
            value={selectedNiveau}
            onChange={(e) => {
              setSelectedNiveau(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Tous les niveaux</option>
            {niveaux.map((n) => (
              <option key={n.id_niveau} value={n.id_niveau}>
                {n.nom_niveau}
              </option>
            ))}
          </select>

          <select
            className="role-filter"
            value={selectedMatiere}
            onChange={(e) => {
              setSelectedMatiere(e.target.value);
              setPage(1);
            }}
            disabled={!selectedNiveau}
          >
            <option value="">Toutes les matières</option>
            {matieres.map((m) => (
              <option key={m.id_matiere} value={m.id_matiere}>
                {m.nom_matiere}
              </option>
            ))}
          </select>
        </div>

        {/* MODAL SOMBRE & EPURÉE */}
        {showModal && (
          <div className="modal-overlay">
            <div className="modal-content">
              <div className="modal-header">
                <h1>{editingId ? "Modifier" : "Ajouter"} un cours</h1>
                <button className="close-btn" onClick={resetForm}>
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="inscription-form">
                <input type="hidden" name="uploadeur" value={formData.uploadeur} readOnly />

                <div className="form-group">
                  <label>Titre du cours</label>
                  <input
                    type="text"
                    name="titre"
                    placeholder="Ex: Architecture des ordinateurs"
                    value={formData.titre}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label>Matière</label>
                    <select
                      name="matiere_id"
                      value={formData.matiere_id}
                      onChange={handleChange}
                      required
                    >
                      <option value="">-- Sélectionner --</option>
                      {modalmatieres.map((m) => (
                        <option key={m.id_matiere} value={m.id_matiere}>
                          {m.nom_matiere} {m.nom_niveau && `(${m.nom_niveau})`}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Année scolaire</label>
                    <input
                      type="text"
                      name="annee"
                      placeholder="Ex: 2025-2026"
                      value={formData.annee}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>

                {niveauChoisi && (
                  <div style={{ fontSize: "0.85rem", color: "#58a6ff" }}>
                    Niveau assigné automatiquement : <strong>{niveauChoisi}</strong>
                  </div>
                )}

                <div className="form-group">
                  <label>Fichier du cours</label>
                  <div
                    style={{
                      border: "1px dashed rgba(255, 255, 255, 0.15)",
                      borderRadius: "8px",
                      padding: "1.2rem",
                      textAlign: "center",
                      cursor: "pointer",
                      backgroundColor: "#21262d",
                    }}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload size={22} style={{ color: "#8b949e", marginBottom: "0.4rem" }} />
                    <p style={{ margin: 0, fontSize: "0.85rem", color: "#f0f6fc" }}>
                      {formData.fichier ? formData.fichier.name : "Cliquez pour sélectionner un fichier"}
                    </p>
                    <input
                      type="file"
                      name="fichier"
                      ref={fileInputRef}
                      onChange={handleChange}
                      required={!editingId}
                      style={{ display: "none" }}
                    />
                  </div>
                </div>

                <div className="form-actions">
                  <button type="button" className="back-btn" onClick={resetForm}>
                    Annuler
                  </button>
                  <button type="submit" className="submit-btn" disabled={loading}>
                    {loading ? "Envoi..." : editingId ? "Enregistrer" : "Créer le cours"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* CONTENU : TABLEAU (PC) */}
        {loading ? (
          <div className="loading">Chargement des cours...</div>
        ) : cours.length === 0 ? (
          <div className="no-data">
            <BookOpen size={40} style={{ opacity: 0.3, marginBottom: "0.5rem" }} />
            <p>Aucun cours trouvé.</p>
            {!selectedNiveau && <p style={{ fontSize: "0.8rem" }}>Veuillez sélectionner un niveau pour commencer.</p>}
          </div>
        ) : (
          <>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th onClick={() => toggleSort("titre")} style={{ cursor: "pointer" }}>
                      <div className="th-content">
                        Titre {sortIndicator("titre")}
                      </div>
                    </th>
                    <th>Niveau</th>
                    <th>Matière</th>
                    <th>Auteur</th>
                    <th onClick={() => toggleSort("annee_scolaire")} style={{ cursor: "pointer" }}>
                      <div className="th-content">
                        Année {sortIndicator("annee_scolaire")}
                      </div>
                    </th>
                    <th onClick={() => toggleSort("date_upload")} style={{ cursor: "pointer" }}>
                      <div className="th-content">
                        Date d'ajout {sortIndicator("date_upload")}
                      </div>
                    </th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {cours.map((c) => (
                    <tr key={c.id_cours}>
                      <td style={{ fontWeight: 600 }}>{c.titre}</td>
                      <td>
                        <span className="role-badge etudiant">{c.nom_niveau}</span>
                      </td>
                      <td>{c.matiere}</td>
                      <td>{c.username}</td>
                      <td>{c.annee_scolaire}</td>
                      <td style={{ color: "#8b949e", fontSize: "0.82rem" }}>
                        {new Date(c.date_upload).toLocaleDateString("fr-FR")}
                      </td>
                      <td>
                        <div className="action-buttons" style={{ justifyContent: "flex-end" }}>
                          <a
                            href={`/uploads/${c.fichier}`}
                            download
                            className="action-btn edit"
                            title="Télécharger"
                          >
                            <Download size={16} />
                          </a>
                          <button
                            onClick={() => handleEdit(c)}
                            className="action-btn edit"
                            title="Modifier"
                          >
                            <Edit size={16} />
                          </button>
                          <button
                            onClick={() => handleDelete(c.id_cours)}
                            className="action-btn delete"
                            title="Supprimer"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* CONTENU : CARTES (MOBILE) */}
            <div className="cards-container">
              {cours.map((c) => (
                <div key={c.id_cours} className="user-card">
                  <div className="card-header">
                    <h4 style={{ margin: 0, color: "#f0f6fc" }}>{c.titre}</h4>
                    <span className="role-badge etudiant">{c.nom_niveau}</span>
                  </div>

                  <div className="card-details">
                    <div className="detail-item">
                      <span className="label">Matière:</span>
                      <span>{c.matiere}</span>
                    </div>
                    <div className="detail-item">
                      <span className="label">Envoyé par:</span>
                      <span>{c.username}</span>
                    </div>
                    <div className="detail-item">
                      <span className="label">Année:</span>
                      <span>{c.annee_scolaire}</span>
                    </div>
                    <div className="detail-item">
                      <span className="label">Date:</span>
                      <span>{new Date(c.date_upload).toLocaleDateString("fr-FR")}</span>
                    </div>
                  </div>

                  <div className="card-actions">
                    <a
                      href={`/uploads/${c.fichier}`}
                      download
                      className="action-btn edit"
                      title="Télécharger"
                    >
                      <Download size={16} />
                    </a>
                    <button
                      onClick={() => handleEdit(c)}
                      className="action-btn edit"
                      title="Modifier"
                    >
                      <Edit size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(c.id_cours)}
                      className="action-btn delete"
                      title="Supprimer"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* PAGINATION */}
        {cours.length > 0 && (
          <div className="pagination">
            <button
              onClick={() => setPage(page - 1)}
              disabled={page === 1}
              className="pagination-btn"
            >
              Précédent
            </button>

            <div className="page-info">Page {page}</div>

            <button
              onClick={() => setPage(page + 1)}
              disabled={cours.length < limit}
              className="pagination-btn"
            >
              Suivant
            </button>
          </div>
        )}
      </div>
    </Layout>
  );
}