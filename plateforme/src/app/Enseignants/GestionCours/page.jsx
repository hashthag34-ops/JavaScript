"use client";
import { useState, useEffect, useRef } from "react";
import { Plus, Search, Edit, Trash2, Download, X, ChevronUp, ChevronDown, BookOpen, Upload, Filter } from "lucide-react";
import Layout from "@/component/enseignants/Layout";
import "@/css/GestionCours.css";

export default function GestionCoursEnseignants() {
  const [matricule, setMatricule] = useState("");
  const [cours, setCours] = useState([]);
  const [niveaux, setNiveaux] = useState([]);
  const [matieres, setMatieres] = useState([]);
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
  
  // Instance du WebSocket stockée dans une référence
  const socketRef = useRef(null);

  const [formData, setFormData] = useState({
    titre: "",
    niveau_id: "",
    matiere_id: "",
    annee: "",
    fichier: null,
    uploadeur: "",
  });

  // Fonction utilitaire pour envoyer des notifications via WebSocket
  const notifyWsUpdate = () => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ type: "COURS_UPDATED" }));
    }
  };

  // Initialisation de la connexion WebSocket
  useEffect(() => {
    // Initialiser la route du serveur d'abord si nécessaire
    fetch("/api/socket").finally(() => {
      // Connexion au path configuré /api/socket
      const socket = io({
        path: "/api/socket",
      });

      socketRef.current = socket;

      socket.on("connect", () => {
        console.log("Connecté au serveur Socket.io avec l'ID:", socket.id);
      });

      // Écouter l'événement envoyé par l'API Upload
      socket.on("cours-mis-a-jour", () => {
        console.log("🔄 Les cours ont été modifiés par un utilisateur. Actualisation...");
        fetchCours(selectedNiveau, selectedMatiere);
      });
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [selectedNiveau, selectedMatiere]); // On ré-écoute si les filtres actuels changent pour garder les variables à jour

  // Charger les niveaux
  const fetchNiveaux = async (matri) => {
    try {
      const params = new URLSearchParams({
        matricule: matri,
      });
      const res = await fetch(`/api/niveauxEnseignants?${params.toString()}`);
      const data = await res.json();
      setNiveaux(data);
    } catch (err) {
      setError("Erreur lors du chargement des niveaux");
      console.error("Erreur:", err);
    }
  };

  // Charger les matières en fonction du niveau
  const fetchMatieres = async (matri, niveauId) => {
    try {
      if (!niveauId) {
        setMatieres([]);
        return;
      }
      const params = new URLSearchParams({
        niveau: niveauId || "",
        matricule: matri,
      });
      const res = await fetch(`/api/MatiereEnseignants?${params.toString()}`);
      const data = await res.json();
      setMatieres(data);
    } catch (err) {
      setError("Erreur lors du chargement des matières");
      console.error("Erreur:", err);
    }
  };

  // Charger les cours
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
      console.error("Erreur:", err);
    } finally {
      setLoading(false);
    }
  };

  // Init
  useEffect(() => {
    const mat = localStorage.getItem("matricule");
    if (mat) {
      setFormData((prev) => ({ ...prev, uploadeur: mat }));
      setMatricule(mat);
    }
    fetchNiveaux(mat);
  }, []);

  // Charger les matières quand un niveau est choisi
  useEffect(() => {
    if (selectedNiveau) {
      fetchMatieres(matricule, selectedNiveau);
      setSelectedMatiere(""); // reset matière quand niveau change
    }
  }, [selectedNiveau]);

  // Charger les cours quand filtres changent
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
      const selected = matieres.find((m) => m.id_matiere.toString() === value);
      setFormData({
        ...formData,
        matiere_id: value,
        niveau_id: selected ? selected.niveau_id || selected.id_niveau : "",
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

    const url = editingId ? `/api/GestionCoursEnseignants/upload?courseId=${editingId}` : "/api/GestionCoursEnseignants/upload";
    const method = editingId ? "PUT" : "POST";

    try {
      const res = await fetch(url, { method, body: data });
      const result = await res.json();

      if (result.success) {
        alert(editingId ? "Cours modifié avec succès !" : "Cours ajouté avec succès !");
        resetForm();
        fetchCours(selectedNiveau, selectedMatiere);
        
        // 🟢 Notification WebSocket en temps réel
        notifyWsUpdate();
      } else {
        alert(result.message || "Erreur lors de l'envoi du cours.");
      }
    } catch (err) {
      alert("Erreur réseau lors de l'envoi du cours.");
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
    setNiveauChoisi(c.niveau || "");
    if (fileInputRef.current) {
      fileInputRef.current.value = null;
    }
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!confirm("Supprimer ce cours ?")) return;
    
    try {
      const res = await fetch(`/api/GestionCoursEnseignants/upload?courseId=${id}`, { method: "DELETE" });
      const result = await res.json();
      
      if (result.success) {
        alert("Cours supprimé !");
        fetchCours(selectedNiveau, selectedMatiere);
        
        // 🟢 Notification WebSocket en temps réel
        notifyWsUpdate();
      } else {
        alert(result.message || "Erreur lors de la suppression.");
      }
    } catch (err) {
      alert("Erreur réseau lors de la suppression.");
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
                    {matieres.map((m) => (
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

        {error && (
          <div className="error-message">
            <p>{error}</p>
            <button onClick={() => setError(null)}>×</button>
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
                  <button 
                    onClick={() => handleDelete(c.id_cours)}
                    className="action-btn delete"
                  >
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