"use client";
import { useState, useEffect } from "react";
import { Search, Download, BookOpen, Filter, ChevronUp, ChevronDown } from "lucide-react";
import Layout from "@/component/etudiants/Layout";
import "@/css/CoursEtudiants.css";

export default function PageCoursEtudiants() {
  const [cours, setCours] = useState([]);
  const [matieres, setMatieres] = useState([]);
  const [selectedMatiere, setSelectedMatiere] = useState("");
  const [page, setPage] = useState(1);
  const [limit] = useState(9); // 9 cartes pour une grille 3x3
  const [sortField, setSortField] = useState("date_upload");
  const [sortOrder, setSortOrder] = useState("desc");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [niveau, setNiveau] = useState("");
  const [idNiveau, setIdNiveau] = useState("");

  // Charger les matières pour le niveau de l'étudiant
  const fetchMatieres = async (niveauId) => {
    try {
      if (!niveauId) return;
      
      const params = new URLSearchParams({
        niveau: niveauId,
      });
      const res = await fetch(`/api/matieres?${params.toString()}`);
      const data = await res.json();
      setMatieres(data);
    } catch (err) {
      console.error("Erreur chargement matières:", err);
    }
  };

  // Charger les cours
  const fetchCours = async (nive,matiereParam = "") => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        niveau: nive,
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

  // Initialisation
  useEffect(() => {
    const storedNiveau = localStorage.getItem("niveau");
    const storedIdNiveau = localStorage.getItem("id_niveau");
    if (storedNiveau) {
      setNiveau(storedNiveau);
      setIdNiveau(storedIdNiveau);
      fetchMatieres(storedIdNiveau);
      fetchCours(storedIdNiveau);
    }
  }, []);

  // Recharger les cours quand les filtres changent
  useEffect(() => {
    if (idNiveau) {
      fetchCours(idNiveau,selectedMatiere);
    }
  }, [idNiveau, selectedMatiere, page, sortField, sortOrder, searchTerm]);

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

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <Layout>
      <div className="cours-etudiant-container">
        <div className="cours-header">
          <div className="header-content">
            <div className="header-title">
              <BookOpen size={28} />
              <h1>Cours disponibles</h1>
            </div>
            <div className="niveau-badge">
              Niveau : {niveau}
            </div>
          </div>
          <p className="header-subtitle">Consultez et téléchargez les ressources de votre niveau</p>
        </div>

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
              <label>Matière</label>
              <select
                value={selectedMatiere}
                onChange={(e) => {
                  setSelectedMatiere(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Toutes les matières</option>
                {matieres.map((m) => (
                  <option key={m.id_matiere} value={m.id_matiere}>
                    {m.nom_matiere}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label>Trier par</label>
              <div className="sort-buttons">
                <button 
                  onClick={() => toggleSort("date_upload")}
                  className={`sort-btn ${sortField === "date_upload" ? "active" : ""}`}
                >
                  Date {sortIndicator("date_upload")}
                </button>
                <button 
                  onClick={() => toggleSort("titre")}
                  className={`sort-btn ${sortField === "titre" ? "active" : ""}`}
                >
                  Titre {sortIndicator("titre")}
                </button>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="error-message">
            <p>{error}</p>
            <button onClick={() => setError(null)}>×</button>
          </div>
        )}

        {loading && (
          <div className="loading">
            <div className="loading-spinner"></div>
            <p>Chargement des cours...</p>
          </div>
        )}

        {/* Liste des cours */}
        <div className="cours-content">
          {cours.length === 0 && !loading && (
            <div className="empty-state">
              <BookOpen size={48} />
              <h3>Aucun cours disponible</h3>
              <p>Aucun cours n'a été partagé pour votre niveau pour le moment.</p>
            </div>
          )}

          <div className="cours-grid">
            {cours.map((c) => (
              <div key={c.id_cours} className="cours-card">
                <div className="card-header">
                  <h3 className="cours-title">{c.titre}</h3>
                  <span className="matiere-badge">{c.matiere}</span>
                </div>
                
                <div className="card-content">
                  <div className="cours-details">
                    <div className="detail-item">
                      <span className="label">Par:</span>
                      <span className="value">{c.username}</span>
                    </div>
                    <div className="detail-item">
                      <span className="label">Date:</span>
                      <span className="value">{formatDate(c.date_upload)}</span>
                    </div>
                    <div className="detail-item">
                      <span className="label">Année:</span>
                      <span className="value">{c.annee_scolaire}</span>
                    </div>
                  </div>

                  <div className="file-info">
                    <div className="file-type">PDF</div>
                    <span className="file-size">Document</span>
                  </div>
                </div>

                <div className="card-actions">
                  <a 
                    href={`/uploads/${c.fichier}`} 
                    download 
                    className="download-btn"
                  >
                    <Download size={18} />
                    Télécharger
                  </a>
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

        <div className="info-footer">
          <p>💡 Vous pouvez filtrer par matière et rechercher des cours spécifiques</p>
        </div>
      </div>
    </Layout>
  );
}