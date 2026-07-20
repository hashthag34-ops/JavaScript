"use client";

import { useEffect, useState, useMemo } from "react";
import { Plus, Search, Edit, Trash2, X, ChevronUp, ChevronDown } from "lucide-react";
import Layout from "@/component/admin/Layout";
import "@/css/GestionMatieres.css";

export default function GestionMatieres() {
  // Liste complète brute reçue de l'API
  const [allMatieres, setAllMatieres] = useState([]);
  const [niveaux, setNiveaux] = useState([]);
  const [enseignants, setEnseignants] = useState([]);
  
  const [editingId, setEditingId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    nom: "",
    id_niveau: "",
    matricule_prof: "",
  });

  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const limit = 10;
  const [sortField, setSortField] = useState("nom_matiere");
  const [sortOrder, setSortOrder] = useState("asc");
  const [loading, setLoading] = useState(false);

  const fetchEnseignants = async () => {
    try {
      const res = await fetch("/api/teacher");
      const data = await res.json();
      setEnseignants(data);
    } catch (err) {
      console.error("Erreur chargement enseignants:", err);
    }
  };

  const fetchNiveaux = async () => {
    try {
      const res = await fetch("/api/niveaux");
      const data = await res.json();
      setNiveaux(data);
    } catch (err) {
      console.error("Erreur chargement niveaux:", err);
    }
  };

  const fetchMatieres = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/matieres");
      const data = await res.json();
      setAllMatieres(data);
    } catch (err) {
      console.error("Erreur chargement matières:", err);
    } finally {
      setLoading(false);
    }
  };

  // Chargement initial des données
  useEffect(() => {
    fetchEnseignants();
    fetchNiveaux();
    fetchMatieres();
  }, []);

  // FILTRAGE ET TRI des matières côté client (très rapide et évite les requêtes inutiles)
  const processedMatieres = useMemo(() => {
    // 1. Filtrage par recherche
    let result = allMatieres.filter((m) =>
      m.nom_matiere.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (m.username && m.username.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (m.nom_niveau && m.nom_niveau.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    // 2. Tri dynamique
    result.sort((a, b) => {
      let valA = a[sortField] || "";
      let valB = b[sortField] || "";

      if (sortField === "nom_matiere") {
        valA = a.nom_matiere;
        valB = b.nom_matiere;
      } else if (sortField === "nom_niveau") {
        valA = a.nom_niveau;
        valB = b.nom_niveau;
      } else if (sortField === "username") {
        valA = a.username;
        valB = b.username;
      }

      return sortOrder === "asc"
        ? valA.localeCompare(valB)
        : valB.localeCompare(valA);
    });

    return result;
  }, [allMatieres, searchTerm, sortField, sortOrder]);

  // PAGINATION sur les données filtrées
  const paginatedMatieres = useMemo(() => {
    const startIndex = (page - 1) * limit;
    return processedMatieres.slice(startIndex, startIndex + limit);
  }, [processedMatieres, page, limit]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const url = editingId ? `/api/matieres?id=${editingId}` : "/api/matieres";
    const method = editingId ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formData),
    });

    if (res.ok) {
      setFormData({ nom: "", id_niveau: "", matricule_prof: "" });
      setEditingId(null);
      setShowModal(false);
      fetchMatieres(); // Rafraîchit la liste brute
    } else {
      alert("❌ Erreur lors de l'enregistrement.");
    }
  };

  const handleEdit = (matiere) => {
    setEditingId(matiere.id_matiere);
    setFormData({
      nom: matiere.nom_matiere,
      id_niveau: matiere.id_niveau,
      matricule_prof: matiere.matricule,
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!confirm("Supprimer cette matière ?")) return;

    const res = await fetch(`/api/matieres?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      fetchMatieres();
    } else {
      alert("❌ Erreur lors de la suppression.");
    }
  };

  const toggleSort = (field) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
    setPage(1); // Retour à la page 1 lors d'un tri
  };

  const sortIndicator = (field) => {
    if (sortField !== field) return <ChevronUp size={14} style={{ opacity: 0.3 }} />;
    return sortOrder === "asc" ? <ChevronUp size={14} /> : <ChevronDown size={14} />;
  };

  return (
    <Layout>
      <div className="gestion-container">
        <div className="gestion-header">
          <h2>Gestion des Matières</h2>
          <button
            className="add-btn"
            onClick={() => {
              setFormData({ nom: "", id_niveau: "", matricule_prof: "" });
              setEditingId(null);
              setShowModal(true);
            }}
          >
            <Plus size={18} />
            Ajouter une matière
          </button>
        </div>

        {/* MODAL FORM */}
        {showModal && (
          <div className="modal-overlay">
            <div className="modal-content">
              <div className="modal-header">
                <h3>{editingId ? "Modifier" : "Ajouter"} une matière</h3>
                <button className="close-btn" onClick={() => setShowModal(false)}>
                  <X size={20} />
                </button>
              </div>
              
              <form onSubmit={handleSubmit} className="matiere-form">
                <div className="form-group">
                  <label>Nom de la matière</label>
                  <input
                    type="text"
                    name="nom"
                    placeholder="Nom de la matière"
                    value={formData.nom}
                    onChange={handleChange}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label>Niveau</label>
                  <select
                    name="id_niveau"
                    value={formData.id_niveau}
                    onChange={handleChange}
                    required
                  >
                    <option value="">-- Sélectionner un niveau --</option>
                    {niveaux.map((n) => (
                      <option key={n.id_niveau} value={n.id_niveau}>
                        {n.nom_niveau}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label>Enseignant</label>
                  <select
                    name="matricule_prof"
                    value={formData.matricule_prof}
                    onChange={handleChange}
                    required
                  >
                    <option value="">-- Sélectionner un enseignant --</option>
                    {enseignants.map((e) => (
                      <option key={e.matricule} value={e.matricule}>
                        {e.nom} {e.prenom} ({e.matricule})
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="form-actions">
                  <button type="button" className="cancel-btn" onClick={() => setShowModal(false)}>
                    Annuler
                  </button>
                  <button type="submit" className="submit-btn">
                    {editingId ? "Mettre à jour" : "Ajouter"}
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
              placeholder="Rechercher une matière, enseignant, niveau..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1); // Toujours revenir à la première page lors d'une recherche
              }}
            />
          </div>
        </div>

        {loading && <div className="loading">Chargement...</div>}

        {/* TABLEAU pour PC */}
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th onClick={() => toggleSort("nom_matiere")} style={{ cursor: 'pointer' }}>
                  <div className="th-content">
                    Matière {sortIndicator("nom_matiere")}
                  </div>
                </th>
                <th onClick={() => toggleSort("nom_niveau")} style={{ cursor: 'pointer' }}>
                  <div className="th-content">
                    Niveau {sortIndicator("nom_niveau")}
                  </div>
                </th>
                <th onClick={() => toggleSort("username")} style={{ cursor: 'pointer' }}>
                  <div className="th-content">
                    Enseignant {sortIndicator("username")}
                  </div>
                </th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedMatieres.map((m) => (
                <tr key={m.id_matiere}>
                  <td>{m.id_matiere}</td>
                  <td>{m.nom_matiere}</td>
                  <td>
                    <span className="niveau-badge">{m.nom_niveau}</span>
                  </td>
                  <td>{m.username}</td>
                  <td>
                    <div className="action-buttons">
                      <button 
                        className="action-btn edit"
                        onClick={() => handleEdit(m)}
                        title="Modifier"
                      >
                        <Edit size={16} />
                      </button>
                      <button 
                        className="action-btn delete"
                        onClick={() => handleDelete(m.id_matiere)}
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
          
          {paginatedMatieres.length === 0 && !loading && (
            <div className="no-data">Aucune matière trouvée</div>
          )}
        </div>

        {/* CARTES pour Mobile */}
        <div className="cards-container">
          {paginatedMatieres.map((m) => (
            <div key={m.id_matiere} className="matiere-card">
              <div className="card-header">
                <h4>{m.nom_matiere}</h4>
                <span className="niveau-badge">{m.nom_niveau}</span>
              </div>
              
              <div className="card-details">
                <div className="detail-item">
                  <span className="label">ID:</span>
                  <span>{m.id_matiere}</span>
                </div>
                <div className="detail-item">
                  <span className="label">Enseignant:</span>
                  <span>{m.username}</span>
                </div>
              </div>
              
              <div className="card-actions">
                <button 
                  className="action-btn edit"
                  onClick={() => handleEdit(m)}
                >
                  <Edit size={16} />
                </button>
                <button 
                  className="action-btn delete"
                  onClick={() => handleDelete(m.id_matiere)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Pagination */}
        <div className="pagination">
          <button 
            onClick={() => setPage((prev) => Math.max(prev - 1, 1))} 
            disabled={page === 1}
            className="pagination-btn"
          >
            Précédent
          </button>
          
          <div className="page-info">
            Page {page} sur {Math.max(1, Math.ceil(processedMatieres.length / limit))}
          </div>
          
          <button
            onClick={() => setPage((prev) => prev + 1)}
            disabled={page >= Math.ceil(processedMatieres.length / limit)}
            className="pagination-btn"
          >
            Suivant
          </button>
        </div>
      </div>
    </Layout>
  );
}