"use client";
import { useState, useEffect, useRef } from "react";
import { Search, Download, BookOpen, Filter, ChevronUp, ChevronDown } from "lucide-react";
import Layout from "@/component/etudiants/Layout";
import "@/css/Gestion.css";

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
  const containerRef = useRef(null);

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
      <div className="gestion-container" ref={containerRef}>
        {/* HEADER */}
        <div className="gestion-header">
          <h2>
            <BookOpen size={22} style={{ marginRight: "8px", verticalAlign: "middle" }} />
            Gestion des Cours
          </h2>
          <div className="header-stats" style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
            <span className="stat-badge">{cours.length} Cours affichés</span>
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

        {/* CONTENU : TABLEAU (PC) */}
        {loading ? (
          <div className="loading">Chargement des cours...</div>
        ) : cours.length === 0 ? (
          <div className="no-data">
            <BookOpen size={40} style={{ opacity: 0.3, marginBottom: "0.5rem" }} />
            <p>Aucun cours trouvé.</p>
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
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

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