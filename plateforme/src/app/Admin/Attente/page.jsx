"use client";

import { useEffect, useState } from "react";
import { Search, CheckCircle, XCircle, ChevronUp, ChevronDown, UserCheck, UserX } from "lucide-react";
import Layout from "@/component/admin/Layout";
import "@/css/Gestion.css";
import { io } from "socket.io-client"; // 1. Importer Socket.io
import {getMatricule} from "@/lib/controle";
let socket;

export default function GestionAttente() {
    const [utilisateur, setUtilisateur] = useState([]);
    const [page, setPage] = useState(1);
    const [limit] = useState(10);
    const [sortField, setSortField] = useState("id_attente");
    const [sortOrder, setSortOrder] = useState("asc");
    const [searchTerm, setSearchTerm] = useState("");
    const [users, setUsers] = useState("");
    const [loading, setLoading] = useState(false);
    const [totalPages, setTotalPages] = useState(1);

    const fetchUtilisateur = async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams({
                _page: page,
                _limit: limit,
                _sort: sortField,
                _order: sortOrder,
                q: searchTerm,
                b: users,
            });
            const res = await fetch(`/api/inscription?${params.toString()}`);
            if (!res.ok) throw new Error("Erreur réseau");
            const data = await res.json();
            setUtilisateur(data.users || data);
            
            // Si l'API renvoie des informations de pagination
            if (data.totalPages) {
                setTotalPages(data.totalPages);
            }
        } catch (err) {
            console.error("Erreur dans fetchUtilisateur:", err);
        } finally {
            setLoading(false);
        }
    };

    // 1. Initialisation du Socket
  useEffect(() => {
    const socketInitializer = async () => {
        // Appelle la route pour s'assurer que le serveur Socket est démarré
        await fetch("/api/socket");
        
        socket = io({
            path: "/api/socket",
        });

        socket.on("connect", () => {
            console.log("Connecté au serveur Socket !");
        });

        // Écoute des messages en temps réel
        socket.on("receive-message", (newMessage) => {
            setUtilisateur((prev) => [...prev, newMessage]);
            setTimeout(scrollToBottom, 100);
        });

        // Écoute des modifications
        socket.on("message-edited", (data) => {
            setUtilisateur((prev) =>
            prev.map((user) =>
                user.id_attente === data.id_attente ? { ...user, contenu_attente: data.contenu_attente } : user
            )
            );
        });

        // Écoute des suppressions
        socket.on("message-deleted", (data) => {
            setUtilisateur((prev) => prev.filter((user) => user.id_attente !== data.id_attente));
        });
        };

        socketInitializer();

        // Nettoyage lors du démontage du composant
        return () => {
        if (socket) socket.disconnect();
        };
    }, []);

    useEffect(() => {
        if (getMatricule() === null) {
            return;
        }
        fetchUtilisateur();
    }, [page, sortField, sortOrder, searchTerm, users]);

    const handleDelete = async (id) => {
        if (!confirm("Voulez-vous vraiment refuser l'inscription de cet utilisateur ?")) return;

        const res = await fetch(`/api/inscription?id=${id}`, {
            method: "DELETE",
        });

        if (res.ok) {
            await fetchUtilisateur();
        } else {
            alert("❌ Erreur lors de la suppression.");
        }
    };

    const suppression = async (id) => {
        const res = await fetch(`/api/inscription?id=${id}`, {
            method: "DELETE",
        });
    };

    const handleSubmit = async (e) => {
        const newData = {
            nom: e.nom_attente,
            prenom: e.prenom_attente,
            username: e.username_attente,
            matricule: e.matricule_attente,
            mdp: e.mdp_attente,
            email: e.email_attente,
            tel: e.telephone_attente,
            sexe: e.sexe_attente,
            niveau: e.niveau_attente,
            role: e.role_attente,
        };

        const res = await fetch("/api/Gestion", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(newData),
        });

        if (res.ok) {
            await suppression(e.id_attente);
            await fetchUtilisateur();
        } else {
            alert("❌ Erreur lors de l'enregistrement.");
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

    if (getMatricule() === null) {
        return <h1>Veuillez vous connecter!!</h1>;
    }

    return (
        <Layout>
            <div className="gestion-container">
                <div className="gestion-header">
                    <h2>
                        <UserCheck size={24} />
                        Demandes d'Inscription en Attente
                    </h2>
                    <div className="header-stats">
                        <span className="stat-badge">{utilisateur.length} demande(s) en attente</span>
                    </div>
                </div>

                {/* Filtres et recherche */}
                <div className="filters-container">
                    <div className="search-box">
                        <Search size={18} />
                        <input
                            type="text"
                            placeholder="Rechercher une demande..."
                            value={searchTerm}
                            onChange={(e) => {
                                setSearchTerm(e.target.value);
                                setPage(1);
                            }}
                        />
                    </div>
                    
                    <select 
                        value={users} 
                        onChange={(e) => {
                            setUsers(e.target.value);
                            setPage(1);
                        }}
                        className="role-filter"
                    >
                        <option value="">Tous les rôles</option>
                        <option value="Admin">Administrateurs</option>
                        <option value="Etudiants">Étudiants</option>
                        <option value="Prof">Enseignants</option>
                    </select>
                </div>

                {loading && <div className="loading">Chargement des demandes...</div>}

                {/* TABLEAU pour PC */}
                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th onClick={() => toggleSort("id_attente")}>
                                    <div className="th-content">
                                        ID {sortIndicator("id_attente")}
                                    </div>
                                </th>
                                <th onClick={() => toggleSort("matricule_attente")}>
                                    <div className="th-content">
                                        Matricule {sortIndicator("matricule_attente")}
                                    </div>
                                </th>
                                <th onClick={() => toggleSort("nom_attente")}>
                                    <div className="th-content">
                                        Nom {sortIndicator("nom_attente")}
                                    </div>
                                </th>
                                <th onClick={() => toggleSort("prenom_attente")}>
                                    <div className="th-content">
                                        Prénom {sortIndicator("prenom_attente")}
                                    </div>
                                </th>
                                <th>Nom d'utilisateur</th>
                                <th>Email</th>
                                <th>Genre</th>
                                <th onClick={() => toggleSort("role_attente")}>
                                    <div className="th-content">
                                        Rôle {sortIndicator("role_attente")}
                                    </div>
                                </th>
                                <th>Téléphone</th>
                                <th>Niveau</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {utilisateur.map((c) => (
                                <tr key={c.id_attente}>
                                    <td>{c.id_attente}</td>
                                    <td>{c.matricule_attente}</td>
                                    <td>{c.nom_attente}</td>
                                    <td>{c.prenom_attente}</td>
                                    <td>{c.username_attente}</td>
                                    <td>{c.email_attente}</td>
                                    <td>{c.sexe_attente === "M" ? "Masculin" : "Féminin"}</td>
                                    <td>
                                        <span className={`role-badge ${c.role_attente.toLowerCase()}`}>
                                            {c.role_attente}
                                        </span>
                                    </td>
                                    <td>{c.telephone_attente}</td>
                                    <td>{c.nom_niveau || "-"}</td>
                                    <td>
                                        <div className="action-buttons">
                                            <button 
                                                className="action-btn validate"
                                                onClick={() => handleSubmit(c)}
                                                title="Valider l'inscription"
                                            >
                                                <CheckCircle size={16} />
                                            </button>
                                            <button 
                                                className="action-btn reject"
                                                onClick={() => handleDelete(c.id_attente)}
                                                title="Refuser l'inscription"
                                            >
                                                <XCircle size={16} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    
                    {utilisateur.length === 0 && !loading && (
                        <div className="no-data">
                            <UserX size={48} />
                            <p>Aucune demande d'inscription en attente</p>
                        </div>
                    )}
                </div>

                {/* CARTES pour Mobile */}
                <div className="cards-container">
                    {utilisateur.map((c) => (
                        <div key={c.id_attente} className="demande-card">
                            <div className="card-header">
                                <div className="user-avatar">
                                    {c.nom_attente.charAt(0).toUpperCase()}
                                </div>
                                <div className="user-info">
                                    <h4>{c.prenom_attente} {c.nom_attente}</h4>
                                    <p className="username">@{c.username_attente}</p>
                                </div>
                                <span className={`role-badge ${c.role_attente.toLowerCase()}`}>
                                    {c.role_attente}
                                </span>
                            </div>
                            
                            <div className="card-details">
                                <div className="detail-item">
                                    <span className="label">Matricule:</span>
                                    <span>{c.matricule_attente}</span>
                                </div>
                                <div className="detail-item">
                                    <span className="label">Email:</span>
                                    <span>{c.email_attente}</span>
                                </div>
                                <div className="detail-item">
                                    <span className="label">Téléphone:</span>
                                    <span>{c.telephone_attente}</span>
                                </div>
                                <div className="detail-item">
                                    <span className="label">Genre:</span>
                                    <span>{c.sexe_attente === "M" ? "Masculin" : "Féminin"}</span>
                                </div>
                                <div className="detail-item">
                                    <span className="label">Niveau:</span>
                                    <span>{c.niveau_attente || "-"}</span>
                                </div>
                            </div>
                            
                            <div className="card-actions">
                                <button 
                                    className="action-btn validate"
                                    onClick={() => handleSubmit(c)}
                                >
                                    <CheckCircle size={16} />
                                    Valider
                                </button>
                                <button 
                                    className="action-btn reject"
                                    onClick={() => handleDelete(c.id_attente)}
                                >
                                    <XCircle size={16} />
                                    Refuser
                                </button>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Pagination */}
                <div className="pagination">
                    <button 
                        onClick={() => setPage(page - 1)} 
                        disabled={page === 1}
                        className="pagination-btn"
                    >
                        Précédent
                    </button>
                    
                    <div className="page-info">
                        Page {page} sur {totalPages}
                    </div>
                    
                    <button
                        onClick={() => setPage(page + 1)}
                        disabled={page >= totalPages}
                        className="pagination-btn"
                    >
                        Suivant
                    </button>
                </div>
            </div>
        </Layout>
    );
}