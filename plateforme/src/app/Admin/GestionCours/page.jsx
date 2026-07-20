"use client";
import { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client"; // 1. Importer Socket.io
import { Plus, Search, Edit, Trash2, Download, X, ChevronUp, ChevronDown, BookOpen, Upload, Filter } from "lucide-react";
import Layout from "@/component/admin/Layout";
import "@/css/GestionCours.css";

let socket; // Variable persistante pour l'instance globale du socket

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
  const [showFilters, setShowFilters] = useState(false);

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
      await fetch("/api/socket"); // Initialise le serveur WebSocket
      
      socket = io({
        path: "/api/socket",
      });

      socket.on("connect", () => {
        console.log("WebSocket connecté pour la gestion des cours !");
      });

      // Écouteurs de mise à jour en temps réel
      socket.on("course-created", (newCourse) => {
        // N'ajouter que si l'utilisateur consulte la matière correspondante (ou toutes)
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

  // S'abonner au salon (room) du niveau dès qu'il change
  useEffect(() => {
    if (socket && selectedNiveau) {
      socket.emit("join-room", selectedNiveau.toString());
    }
  }, [selectedNiveau]);

  // Charger les niveaux au démarrage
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
    const mat = localStorage.getItem("matricule");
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
        // Optionnel : L'UI va se rafraîchir d'elle-même grâce au Socket !
        // Mais pour la personne qui fait l'action, on peut forcer un re-fetch par sécurité si besoin :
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
        // Mise à jour de l'état local (ou gérée par le socket)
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
      uploadeur: localStorage.getItem("matricule") || "",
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
        <div className="gestion-header">
          <h2>
            <BookOpen size={24} />
            Gestion des Cours
          </h2>
          <button
            className="add-btn"
            onClick={() => {
              setFormData({
                titre: "",
                niveau_id: "",
                matiere_id: "",
                annee: "",
                fichier: null,
                uploadeur: localStorage.getItem("matricule") || "",
              });
              setEditingId(null);
              setShowModal(true);
            }}
          >
            <Plus size={18} />
            Ajouter un cours
          </button>
        </div>

        {/* MODAL FORM */}
        {showModal && (
          <div className="modal-overlay">
            <div className="modal-content">
              <div className="modal-header">
                <h3>{editingId ? "Modifier" : "Ajouter"} un cours</h3>
                <button className="close-btn" onClick={resetForm}>
                  <X size={20} />
                </button>
              </div>
              
              <form onSubmit={handleSubmit} className="cours-form">
                <input type="hidden" name="uploadeur" value={formData.uploadeur} readOnly />

                <div className="form-group">
                  <label>Titre du cours</label>
                  <input
                    type="text"
                    name="titre"
                    placeholder="Titre du cours"
                    value={formData.titre}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Matière</label>
                  <select
                    name="matiere_id"
                    value={formData.matiere_id}
                    onChange={handleChange}
                    required
                  >
                    <option value="">-- Sélectionner une matière --</option>
                    {modalmatieres.map((m) => (
                      <option key={m.id_matiere} value={m.id_matiere}>
                        {m.nom_matiere} {m.nom_niveau && `(${m.nom_niveau})`}
                      </option>
                    ))}
                  </select>
                </div>

                {niveauChoisi && (
                  <div className="niveau-info">
                    <span>Niveau : </span>
                    <strong>{niveauChoisi}</strong>
                  </div>
                )}

                <div className="form-group">
                  <label>Année scolaire</label>
                  <input
                    type="text"
                    name="annee"
                    placeholder="Ex: 2024-2025"
                    value={formData.annee}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Fichier</label>
                  <div 
                    className="file-upload-area"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload size={24} />
                    <p>{formData.fichier ? formData.fichier.name : "Cliquez pour choisir un fichier"}</p>
                    <input
                      type="file"
                      name="fichier"
                      ref={fileInputRef}
                      onChange={handleChange}
                      required={!editingId}
                      className="hidden"
                    />
                  </div>
                </div>

                <div className="form-actions">
                  <button type="button" className="cancel-btn" onClick={resetForm}>
                    Annuler
                  </button>
                  <button type="submit" className="submit-btn" disabled={loading}>
                    {loading ? "Envoi en cours..." : editingId ? "Modifier" : "Ajouter"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Filtres et recherche */}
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
          
          <button 
            className="filter-toggle"
            onClick={() => setShowFilters(!showFilters)}
          >
            <Filter size={18} />
            Filtres
          </button>
        </div>

        {showFilters && (
          <div className="advanced-filters">
            <div className="filter-group">
              <label>Niveau</label>
              <select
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
            </div>

            <div className="filter-group">
              <label>Matière</label>
              <select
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
          </div>
        )}

        {loading && <div className="loading">Chargement des cours...</div>}

        {/* Liste des cours */}
        <div className="cours-content">
          {cours.length === 0 && !loading && (
            <div className="empty-state">
              <BookOpen size={48} />
              <p>Aucun cours trouvé</p>
              {!selectedNiveau && (
                <p>Sélectionnez un niveau pour afficher les cours</p>
              )}
            </div>
          )}

          <div className="cours-grid">
            {cours.map((c) => (
              <div key={c.id_cours} className="cours-card">
                <div className="card-header">
                  <h4>{c.titre}</h4>
                  <span className="niveau-badge">{c.nom_niveau}</span>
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
                    <span className="label">Date:</span>
                    <span>{new Date(c.date_upload).toLocaleString("fr-FR")}</span>
                  </div>
                  <div className="detail-item">
                    <span className="label">Année:</span>
                    <span>{c.annee_scolaire}</span>
                  </div>
                </div>
                
                <div className="card-actions">
                  <a 
                    href={`/uploads/${c.fichier}`} 
                    download 
                    className="action-btn download"
                  >
                    <Download size={16} />
                    Télécharger
                  </a>
                  <button 
                    onClick={() => handleEdit(c)}
                    className="action-btn edit"
                  >
                    <Edit size={16} />
                    Modifier
                  </button>
                    <button onClick={() => handleDelete(c.id_cours)} className="action-btn delete">
                    <Trash2 size={16} />
                    Supprimer
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Pagination */}
        {cours.length > 0 && (
          <div className="pagination">
            <button 
              onClick={() => setPage(page - 1)} 
              disabled={page === 1}
              className="pagination-btn"
            >
              Précédent
            </button>
            
            <div className="page-info">
              Page {page}
            </div>
            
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