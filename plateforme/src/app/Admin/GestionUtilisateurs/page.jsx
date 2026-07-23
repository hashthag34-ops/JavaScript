"use client";

import { useEffect, useState, useCallback } from "react";
import { Plus, Search, Edit, BookOpen, Mail, X, Phone, GraduationCap, Trash2, User, UserPlus, Power, ChevronUp, ChevronDown, Lock, Book } from "lucide-react";
import "@/css/Gestion.css";
import Layout from "@/component/admin/Layout";

const initialFormState = {
    nom: "", prenom: "", username: "", matricule: "", mdp: "", email: "", tel: "", sexe: "M", niveau: null, role: "",
};

export default function GestionUtilisateurs() {
    const [utilisateurs, setUtilisateurs] = useState([]);
    const [niveaux, setNiveaux] = useState([]);
    const [editingId, setEditingId] = useState(null);
    const [showModal, setShowModal] = useState(false);
    
    const [page, setPage] = useState(1);
    const [sortField, setSortField] = useState("nom");
    const [sortOrder, setSortOrder] = useState("asc");
    const [searchTerm, setSearchTerm] = useState("");
    const [roleFilter, setRoleFilter] = useState("");
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const [formData, setFormData] = useState(initialFormState);

    const limit = 10;

    const fetchNiveaux = async () => {
        try {
            const res = await fetch("/api/niveaux");
            setNiveaux(await res.json());
        } catch (err) {
            console.error("Erreur chargement niveaux:", err);
        }
    };

    const fetchUtilisateurs = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams({
                page, limit, sort: sortField, order: sortOrder, search: searchTerm, role: roleFilter,
            });

            const res = await fetch(`/api/Gestion?${params.toString()}`);
            if (!res.ok) throw new Error();
            const data = await res.json();
            
            setUtilisateurs(data.utilisateurs || []);
            setTotalPages(data.totalPages || 1);
        } catch (err) {
            console.error("Erreur dans fetchUtilisateurs:", err);
        } finally {
            setLoading(false);
        }
    }, [page, sortField, sortOrder, searchTerm, roleFilter]);

    useEffect(() => {
        fetchUtilisateurs();
    }, [fetchUtilisateurs]);

    useEffect(() => {
        if (formData.role === "Etudiant") {
            fetchNiveaux();
        }
    }, [formData.role]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        if (errors[name]) setErrors(prev => ({ ...prev, [name]: "" }));
    };

    const validateForm = () => {
        const errs = {};
        if (!formData.nom.trim()) errs.nom = "Nom requis";
        if (!formData.prenom.trim()) errs.prenom = "Prénom requis";
        if (!formData.username.trim()) errs.username = "Username requis";
        if (!formData.matricule.trim()) errs.matricule = "Matricule requis";
        if (!editingId && (!formData.mdp || formData.mdp.length < 6)) errs.mdp = "Min. 6 caractères";
        if (!formData.email || !/\S+@\S+\.\S+/.test(formData.email)) errs.email = "Email invalide";
        if (!formData.tel) errs.tel = "Téléphone requis";
        if (!formData.role) errs.role = "Rôle requis";
        if (formData.role === "Etudiant" && !formData.niveau) errs.niveau = "Niveau requis";

        setErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validateForm()) return;
        
        const url = editingId ? `/api/Gestion?id=${editingId}` : "/api/Gestion";
        const submitData = { ...formData };
        if (editingId && !submitData.mdp) delete submitData.mdp;

        try {
            const res = await fetch(url, {
                method: editingId ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(submitData),
            });

            if (res.ok) {
                closeModal();
                fetchUtilisateurs();
            } else {
                alert("Erreur lors de l'enregistrement.");
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleEdit = (u) => {
        setEditingId(u.matricule);
        setFormData({
            nom: u.nom || "",
            prenom: u.prenom || "",
            username: u.username || "",
            mdp: "", 
            email: u.email || "",
            sexe: u.sexe || "M",
            matricule: u.matricule || "",
            tel: u.telephone || "",
            niveau: u.id_niveau || "",
            role: u.role || "",
        });
        setShowModal(true);
    };

    const handleDelete = async (id) => {
        if (!confirm("Supprimer cet utilisateur ?")) return;
        try {
            const res = await fetch(`/api/Gestion?id=${id}`, { method: "DELETE" });
            if (res.ok) fetchUtilisateurs();
        } catch (err) {
            console.error(err);
        }
    };

    const handleActivation = async (id, statut) => {
        const action = statut === "Active" ? "DESACTIVATION" : "ACTIVATION";
        try {
            const res = await fetch(`/api/Gestion?id=${id}&action=${action}`, { method: "PUT" });
            if (res.ok) fetchUtilisateurs();
        } catch (err) {
            console.error(err);
        }
    };

    const toggleSort = (field) => {
        setSortOrder(sortField === field && sortOrder === "asc" ? "desc" : "asc");
        setSortField(field);
        setPage(1);
    };

    const sortIndicator = (field) => {
        if (sortField !== field) return <ChevronUp size={14} style={{ opacity: 0.3 }} />;
        return sortOrder === "asc" ? <ChevronUp size={14} /> : <ChevronDown size={14} />;
    };

    const closeModal = () => {
        setShowModal(false);
        setEditingId(null);
        setFormData(initialFormState);
        setErrors({});
    };

    return (
        <Layout>
            <div className="gestion-container">
                <div className="gestion-header">
                    <h2>Gestion des Utilisateurs</h2>
                    <button className="add-user-btn" onClick={() => setShowModal(true)}>
                        <Plus size={18} /> Ajouter
                    </button>
                </div>

                <div className="filters-container">
                    <div className="search-box">
                        <Search size={18} />
                        <input
                            type="text"
                            placeholder="Rechercher un utilisateur..."
                            value={searchTerm}
                            onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
                        />
                    </div>

                    <select value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }} className="role-filter">
                        <option value="">Tous les rôles</option>
                        <option value="Admin">Administrateurs</option>
                        <option value="Etudiant">Étudiants</option>
                        <option value="Prof">Enseignants</option>
                    </select>

                    <div className="header-stats">
                        <span className="stat-badge">{utilisateurs.length} trouvé(s)</span>
                    </div>
                </div>

                {loading && <div className="loading">Chargement...</div>}

                {/* TABLE PC */}
                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th onClick={() => toggleSort("matricule")} style={{ cursor: "pointer" }}>
                                    <div className="th-content">Matricule {sortIndicator("matricule")}</div>
                                </th>
                                <th onClick={() => toggleSort("nom")} style={{ cursor: "pointer" }}>
                                    <div className="th-content">Nom {sortIndicator("nom")}</div>
                                </th>
                                <th onClick={() => toggleSort("prenom")} style={{ cursor: "pointer" }}>
                                    <div className="th-content">Prénom {sortIndicator("prenom")}</div>
                                </th>
                                <th onClick={() => toggleSort("username")} style={{ cursor: "pointer" }}>
                                    <div className="th-content">Username {sortIndicator("username")}</div>
                                </th>
                                <th>Téléphone</th>
                                <th>Genre</th>
                                <th onClick={() => toggleSort("role")} style={{ cursor: "pointer" }}>
                                    <div className="th-content">Rôle {sortIndicator("role")}</div>
                                </th>
                                <th>Niveau</th>
                                <th onClick={() => toggleSort("status")} style={{ cursor: "pointer" }}>
                                    <div className="th-content">Statut {sortIndicator("status")}</div>
                                </th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {utilisateurs.map((u) => (
                                <tr key={u.matricule} className={u.status === "Desactive" ? "inactive-user" : ""}>
                                    <td>{u.matricule}</td>
                                    <td>{u.nom}</td>
                                    <td>{u.prenom}</td>
                                    <td>{u.username}</td>
                                    <td>{u.telephone}</td>
                                    <td>{u.sexe === "M" ? "M" : "F"}</td>
                                    <td><span className={`role-badge ${u.role.toLowerCase()}`}>{u.role}</span></td>
                                    <td>{u.nom_niveau || "-"}</td>
                                    <td>
                                        <span className={`status-badge ${u.status === "Active" ? "active" : "desactive"}`}>
                                            {u.status === "Active" ? "Actif" : "Inactif"}
                                        </span>
                                    </td>
                                    <td>
                                        <div className="action-buttons">
                                            <button className="action-btn edit" onClick={() => handleEdit(u)} title="Modifier"><Edit size={16} /></button>
                                            <button className={`action-btn ${u.status === "Active" ? "deactivate" : "activate"}`} onClick={() => handleActivation(u.matricule, u.status)} title={u.status === "Active" ? "Désactiver" : "Activer"}><Power size={16} /></button>
                                            <button className="action-btn delete" onClick={() => handleDelete(u.matricule)} title="Supprimer"><Trash2 size={16} /></button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {!loading && utilisateurs.length === 0 && <div className="no-data">Aucun utilisateur trouvé</div>}
                </div>

                {/* MOBILE CARDS */}
                <div className="cards-container">
                    {utilisateurs.map((u) => (
                        <div key={u.matricule} className={`user-card ${u.status === "Desactive" ? "inactive" : ""}`}>
                            <div className="card-header">
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                                    <div className="user-avatar">{u.username ? u.username.charAt(0).toUpperCase() : "?"}</div>
                                    <p style={{ margin: 0, fontWeight: 600 }}>@{u.username}</p>
                                </div>
                                <span className={`status-badge ${u.status === "Active" ? "active" : "inactive"}`}>{u.status === "Active" ? "Actif" : "Inactif"}</span>
                            </div>
                            <div className="card-details">
                                <div className="detail-item"><span className="label">Matricule:</span><span>{u.matricule}</span></div>
                                <div className="detail-item"><span className="label">Nom complet:</span><span>{u.nom} {u.prenom}</span></div>
                                <div className="detail-item"><span className="label">Rôle:</span><span className={`role-badge ${u.role.toLowerCase()}`}>{u.role}</span></div>
                                <div className="detail-item"><span className="label">Niveau:</span><span>{u.nom_niveau || "-"}</span></div>
                            </div>
                            <div className="card-actions">
                                <button className="action-btn edit" onClick={() => handleEdit(u)}><Edit size={16} /></button>
                                <button className={`action-btn ${u.status === "Active" ? "deactivate" : "activate"}`} onClick={() => handleActivation(u.matricule, u.status)}><Power size={16} /></button>
                                <button className="action-btn delete" onClick={() => handleDelete(u.matricule)}><Trash2 size={16} /></button>
                            </div>
                        </div>
                    ))}
                </div>

                {/* PAGINATION */}
                {totalPages > 1 && (
                    <div className="pagination">
                        <button onClick={() => setPage(p => Math.max(p - 1, 1))} disabled={page === 1} className="pagination-btn">Précédent</button>
                        <div className="page-info">Page {page} sur {totalPages}</div>
                        <button onClick={() => setPage(p => Math.min(p + 1, totalPages))} disabled={page >= totalPages} className="pagination-btn">Suivant</button>
                    </div>
                )}

                {/* MODAL SOMBRE */}
                {showModal && (
                    <div className="modal-overlay">
                        <div className="modal-content">
                            <div className="modal-header">
                                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                                    <UserPlus size={20} color="#0084ff" />
                                    <h1>{editingId ? "Modifier" : "Ajouter"} un utilisateur</h1>
                                </div>
                                <button className="close-btn" onClick={closeModal}><X size={20} /></button>
                            </div>

                            <form onSubmit={handleSubmit} className="inscription-form">
                                <div className="form-grid">
                                    <div className="form-group">
                                        <label><User size={14} /> Nom</label>
                                        <input type="text" name="nom" value={formData.nom} onChange={handleChange} className={errors.nom ? "error" : ""} />
                                        {errors.nom && <span className="error-text">{errors.nom}</span>}
                                    </div>
                                    <div className="form-group">
                                        <label><User size={14} /> Prénom</label>
                                        <input type="text" name="prenom" value={formData.prenom} onChange={handleChange} className={errors.prenom ? "error" : ""} />
                                        {errors.prenom && <span className="error-text">{errors.prenom}</span>}
                                    </div>
                                </div>

                                <div className="form-grid">
                                    <div className="form-group">
                                        <label><User size={14} /> Username</label>
                                        <input type="text" name="username" value={formData.username} onChange={handleChange} className={errors.username ? "error" : ""} />
                                        {errors.username && <span className="error-text">{errors.username}</span>}
                                    </div>
                                    <div className="form-group">
                                        <label><BookOpen size={14} /> Matricule</label>
                                        <input type="text" name="matricule" value={formData.matricule} onChange={handleChange} disabled={!!editingId} className={errors.matricule ? "error" : ""} />
                                        {errors.matricule && <span className="error-text">{errors.matricule}</span>}
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label><Mail size={14} /> Email</label>
                                    <input type="email" name="email" value={formData.email} onChange={handleChange} className={errors.email ? "error" : ""} />
                                    {errors.email && <span className="error-text">{errors.email}</span>}
                                </div>

                                <div className="form-grid">
                                    <div className="form-group">
                                        <label><Phone size={14} /> Téléphone</label>
                                        <input type="tel" name="tel" value={formData.tel} onChange={handleChange} className={errors.tel ? "error" : ""} />
                                        {errors.tel && <span className="error-text">{errors.tel}</span>}
                                    </div>
                                    <div className="form-group">
                                        <label><User size={14} /> Genre</label>
                                        <select name="sexe" value={formData.sexe} onChange={handleChange}>
                                            <option value="M">Masculin</option>
                                            <option value="F">Féminin</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label><Lock size={14} /> Mot de passe {editingId && "(Optionnel)"}</label>
                                    <input type="password" name="mdp" placeholder="Minimum 6 caractères" value={formData.mdp} onChange={handleChange} className={errors.mdp ? "error" : ""} />
                                    {errors.mdp && <span className="error-text">{errors.mdp}</span>}
                                </div>

                                <div className="form-grid">
                                    <div className="form-group">
                                        <label><GraduationCap size={14} /> Rôle</label>
                                        <select name="role" value={formData.role} onChange={handleChange} className={errors.role ? "error" : ""}>
                                            <option value="">-- Rôle --</option>
                                            <option value="Etudiant">Étudiant</option>
                                            <option value="Prof">Enseignant</option>
                                            <option value="Admin">Administrateur</option>
                                        </select>
                                        {errors.role && <span className="error-text">{errors.role}</span>}
                                    </div>

                                    {formData.role === "Etudiant" && (
                                        <div className="form-group">
                                            <label><Book size={14} /> Niveau</label>
                                            <select name="niveau" value={formData.niveau || ""} onChange={handleChange} className={errors.niveau ? "error" : ""}>
                                                <option value="">-- Niveau --</option>
                                                {niveaux.map((niv) => (
                                                    <option key={niv.id_niveau} value={niv.id_niveau}>{niv.nom_niveau}</option>
                                                ))}
                                            </select>
                                            {errors.niveau && <span className="error-text">{errors.niveau}</span>}
                                        </div>
                                    )}
                                </div>

                                <div className="form-actions">
                                    <button type="button" className="back-btn" onClick={closeModal}>Annuler</button>
                                    <button type="submit" className="submit-btn" disabled={loading}>
                                        {loading ? "Enregistrement..." : editingId ? "Enregistrer" : "Inscrire"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </Layout>
    );
}