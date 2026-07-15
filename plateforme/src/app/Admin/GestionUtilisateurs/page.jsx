"use client";

import { useEffect, useState } from "react";
import { Plus, Search, Edit, BookOpen, Mail, X, Phone, GraduationCap, Trash2, User, UserPlus, Power, ChevronUp, ChevronDown, Lock, Book } from "lucide-react";
import "@/css/GestionUtilisateur.css";
import Layout from "@/component/admin/Layout";

export default function GestionUtilisateurs() {
    const [utilisateurs, setUtilisateurs] = useState([]);
    const [editingId, setEditingId] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [role, setRole] = useState("");
    const [niveaux, setNiveaux] = useState([]);
    const [selectedNiveau, setSelectedNiveau] = useState("");
    const [page, setPage] = useState(1);
    const [limit] = useState(10);
    const [sortField, setSortField] = useState("nom");
    const [sortOrder, setSortOrder] = useState("asc");
    const [searchTerm, setSearchTerm] = useState("");
    const [roleFilter, setRoleFilter] = useState("");
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const [formData, setFormData] = useState({
        nom: "",
        prenom: "",
        username: "",
        matricule: "",
        mdp: "",
        email: "",
        tel: "",
        sexe: "M",
        niveau: null,
        role: "",
    });

    const fetchNiveaux = async () => {
        try {
            const res = await fetch("/api/niveaux");
            const data = await res.json();
            setNiveaux(data);
        } catch (err) {
            console.error("Erreur chargement niveaux:", err);
        }
    };

    const fetchUtilisateurs = async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams({
                page: page,
                limit: limit,
                sort: sortField,
                order: sortOrder,
                search: searchTerm,
                role: roleFilter,
            });

            const res = await fetch(`/api/Gestion?${params.toString()}`);
            if (!res.ok) throw new Error("Erreur réseau");

            const data = await res.json();
            setUtilisateurs(data.utilisateurs || data);
            
            if (data.totalPages) {
                setTotalPages(data.totalPages);
            }
        } catch (err) {
            console.error("Erreur dans fetchUtilisateurs:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUtilisateurs();
    }, [page, sortField, sortOrder, searchTerm, roleFilter]);

    useEffect(() => {
        if (role === "Etudiant") {
            fetchNiveaux();
        } else {
            setSelectedNiveau("");
        }
    }, [role]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });

        // Effacer l'erreur quand l'utilisateur commence à taper
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: "" }));
        }
    };

    const validateForm = () => {
        const newErrors = {};

        if (!formData.nom.trim()) newErrors.nom = "Le nom est requis";
        if (!formData.prenom.trim()) newErrors.prenom = "Le prénom est requis";
        if (!formData.username.trim()) newErrors.username = "Le nom d'utilisateur est requis";
        if (!formData.matricule.trim()) newErrors.matricule = "Le matricule est requis";
        if (!editingId && (!formData.mdp || formData.mdp.length < 6)) 
            newErrors.mdp = "Le mot de passe doit contenir au moins 6 caractères";
        if (!formData.email || !/\S+@\S+\.\S+/.test(formData.email)) 
            newErrors.email = "Email invalide";
        if (!formData.tel || !/^[0-9+\s()-]{10,}$/.test(formData.tel)) 
            newErrors.tel = "Numéro de téléphone invalide";
        if (!formData.role) newErrors.role = "Le rôle est requis";
        if (formData.role === "Etudiant" && !formData.niveau) 
            newErrors.niveau = "Le niveau est requis";

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validateForm()) return;
        
        const url = editingId ? `/api/Gestion?id=${editingId}` : "/api/Gestion";
        const method = editingId ? "PUT" : "POST";

        // Préparer les données à envoyer
        const submitData = { ...formData };
        // ✅ Si on est en mode édition et que le mot de passe est vide, ne pas l'envoyer
    if (editingId && !submitData.mdp) {
        delete submitData.mdp;
    }

        try {
            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(submitData),
            });

            if (res.ok) {
                setFormData({
                    nom: "",
                    prenom: "",
                    username: "",
                    matricule: "",
                    mdp: "",
                    email: "",
                    tel: "",
                    sexe: "M",
                    niveau: null,
                    role: "",
                });
                setEditingId(null);
                setShowModal(false);
                setRole("");
                setSelectedNiveau("");
                fetchUtilisateurs();
            } else {
                const errorData = await res.json();
                alert(`Erreur: ${errorData.message || "Erreur lors de l'enregistrement"}`);
            }
        } catch (err) {
            console.error("Erreur:", err);
            alert("❌ Erreur lors de l'enregistrement.");
        }
    };

    const handleEdit = (u) => {
        setEditingId(u.matricule);
        setRole(u.role);
        setFormData({
            nom: u.nom || "",
            prenom: u.prenom || "",
            username: u.username || "",
            mdp: u.mdp || "", // Mot de passe laissé vide en édition
            email: u.email || "",
            sexe: u.sexe || "M",
            matricule: u.matricule || "",
            tel: u.telephone || "",
            niveau: u.id_niveau || "",
            role: u.role || "",
        });

        if (u.role === "Etudiant") {
            setSelectedNiveau(u.id_niveau || "");
            fetchNiveaux();
        }
        setShowModal(true);
    };

    const handleDelete = async (id) => {
        if (!confirm("Voulez-vous vraiment supprimer cet utilisateur ?")) return;

        try {
            const res = await fetch(`/api/Gestion/${id}`, {
                method: "DELETE",
            });

            if (res.ok) {
                await fetchUtilisateurs();
            } else {
                alert("❌ Erreur lors de la suppression.");
            }
        } catch (err) {
            console.error("Erreur:", err);
            alert("❌ Erreur lors de la suppression.");
        }
    };

    const handleActivation = async (id, statut) => {
        const action = statut === "Active" ? "DESACTIVATION" : "ACTIVATION";
        
        try {
            const res = await fetch(`/api/Gestion?id=${id}&action=${action}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
            });
            
            if (res.ok) {
                await fetchUtilisateurs();
            } else {
                alert("❌ Erreur lors de la modification.");
            }
        } catch (err) {
            console.error("Erreur:", err);
            alert("❌ Erreur lors de la modification.");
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

    const closeModal = () => {
        setShowModal(false);
        setEditingId(null);
        setFormData({
            nom: "",
            prenom: "",
            username: "",
            matricule: "",
            mdp: "",
            email: "",
            tel: "",
            sexe: "M",
            niveau: null,
            role: "",
        });
        setRole("");
        setSelectedNiveau("");
        setErrors({});
    };

    return (
        <Layout>
            <div className="gestion-container">
                <div className="gestion-header">
                    <h2>Gestion des Utilisateurs</h2>
                    <button
                        className="add-user-btn"
                        onClick={() => setShowModal(true)}
                    >
                        <Plus size={18} />
                        Ajouter un utilisateur
                    </button>
                </div>

                {/* MODAL FORM */}
                {showModal && (
                    <div className="modal-overlay">
                        <div className="modal-content">
                            <div className="modal-header">
                                <div className="header-icon">
                                    <UserPlus size={32} />
                                </div>
                                <h1>{editingId ? "Modifier" : "Ajouter"} un utilisateur</h1>
                                <p>Rejoignez notre plateforme éducative</p>
                                <button className="close-btn" onClick={closeModal}>
                                    <X size={20} />
                                </button>
                            </div>

                            <form onSubmit={handleSubmit} className="inscription-form">
                                <div className="form-grid">
                                    <div className="form-group">
                                        <label htmlFor="nom">
                                            <User size={16} />
                                            Nom
                                        </label>
                                        <input
                                            id="nom"
                                            type="text"
                                            name="nom"
                                            placeholder="Votre nom"
                                            value={formData.nom}
                                            onChange={handleChange}
                                            className={errors.nom ? "error" : ""}
                                        />
                                        {errors.nom && <span className="error-text">{errors.nom}</span>}
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="prenom">
                                            <User size={16} />
                                            Prénom
                                        </label>
                                        <input
                                            id="prenom"
                                            type="text"
                                            name="prenom"
                                            placeholder="Votre prénom"
                                            value={formData.prenom}
                                            onChange={handleChange}
                                            className={errors.prenom ? "error" : ""}
                                        />
                                        {errors.prenom && <span className="error-text">{errors.prenom}</span>}
                                    </div>
                                </div>

                                <div className="form-grid">
                                    <div className="form-group">
                                        <label htmlFor="username">
                                            <User size={16} />
                                            Nom d'utilisateur
                                        </label>
                                        <input
                                            id="username"
                                            type="text"
                                            name="username"
                                            placeholder="Choisissez un nom d'utilisateur"
                                            value={formData.username}
                                            onChange={handleChange}
                                            className={errors.username ? "error" : ""}
                                        />
                                        {errors.username && <span className="error-text">{errors.username}</span>}
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="matricule">
                                            <BookOpen size={16} />
                                            Matricule
                                        </label>
                                        <input
                                            id="matricule"
                                            type="text"
                                            name="matricule"
                                            placeholder="Votre matricule"
                                            value={formData.matricule}
                                            onChange={handleChange}
                                            className={errors.matricule ? "error" : ""}
                                            disabled={!!editingId}
                                        />
                                        {errors.matricule && <span className="error-text">{errors.matricule}</span>}
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label htmlFor="email">
                                        <Mail size={16} />
                                        Email
                                    </label>
                                    <input
                                        id="email"
                                        type="email"
                                        name="email"
                                        placeholder="votre@email.com"
                                        value={formData.email}
                                        onChange={handleChange}
                                        className={errors.email ? "error" : ""}
                                    />
                                    {errors.email && <span className="error-text">{errors.email}</span>}
                                </div>

                                <div className="form-grid">
                                    <div className="form-group">
                                        <label htmlFor="tel">
                                            <Phone size={16} />
                                            Téléphone
                                        </label>
                                        <input
                                            id="tel"
                                            type="tel"
                                            name="tel"
                                            placeholder="Votre numéro"
                                            value={formData.tel}
                                            onChange={handleChange}
                                            className={errors.tel ? "error" : ""}
                                        />
                                        {errors.tel && <span className="error-text">{errors.tel}</span>}
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="sexe">
                                            <User size={16} />
                                            Genre
                                        </label>
                                        <select
                                            id="sexe"
                                            name="sexe"
                                            value={formData.sexe}
                                            onChange={handleChange}
                                        >
                                            <option value="M">Masculin</option>
                                            <option value="F">Féminin</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label htmlFor="mdp">
                                        <Lock size={16} />
                                        Mot de passe
                                    </label>
                                    <input
                                        id="mdp"
                                        type="password"
                                        name="mdp"
                                        placeholder={"Au moins 6 caractères"}
                                        value={formData.mdp}
                                        onChange={handleChange}
                                        className={errors.mdp ? "error" : ""}
                                    />
                                    {errors.mdp && <span className="error-text">{errors.mdp}</span>}
                                </div>

                                <div className="form-grid">
                                    <div className="form-group">
                                        <label htmlFor="role">
                                            <GraduationCap size={16} />
                                            Rôle
                                        </label>
                                        <select
                                            id="role"
                                            value={role}
                                            onChange={(e) => {
                                                setRole(e.target.value);
                                                setFormData(prev => ({ ...prev, role: e.target.value, niveau: null }));
                                                setSelectedNiveau("");
                                                if (errors.role) setErrors(prev => ({ ...prev, role: "" }));
                                            }}
                                            className={errors.role ? "error" : ""}
                                        >
                                            <option value="">-- Choisir un rôle --</option>
                                            <option value="Etudiant">Étudiant</option>
                                            <option value="Prof">Enseignant</option>
                                            <option value="Admin">Administrateur</option>
                                        </select>
                                        {errors.role && <span className="error-text">{errors.role}</span>}
                                    </div>

                                    {role === "Etudiant" && (
                                        <div className="form-group">
                                            <label htmlFor="niveau">
                                                <Book size={16} />
                                                Niveau
                                            </label>
                                            <select
                                                id="niveau"
                                                value={formData.niveau || ""}
                                                onChange={(e) => {
                                                    setFormData(prev => ({ ...prev, niveau: e.target.value }));
                                                    if (errors.niveau) setErrors(prev => ({ ...prev, niveau: "" }));
                                                }}
                                                className={errors.niveau ? "error" : ""}
                                            >
                                                <option value="">-- Choisir un niveau --</option>
                                                {niveaux.map((niv) => (
                                                    <option key={niv.id_niveau} value={niv.id_niveau}>
                                                        {niv.nom_niveau}
                                                    </option>
                                                ))}
                                            </select>
                                            {errors.niveau && <span className="error-text">{errors.niveau}</span>}
                                        </div>
                                    )}
                                </div>

                                <div className="form-actions">
                                    <button
                                        type="button"
                                        className="back-btn"
                                        onClick={closeModal}
                                    >
                                        Retour
                                    </button>
                                    <button
                                        type="submit"
                                        className="submit-btn"
                                        disabled={loading}
                                    >
                                        {loading ? "Traitement en cours..." : editingId ? "Modifier" : "Inscrire"}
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
                            placeholder="Rechercher un utilisateur..."
                            value={searchTerm}
                            onChange={(e) => {
                                setSearchTerm(e.target.value);
                                setPage(1);
                            }}
                        />
                    </div>

                    <select
                        value={roleFilter}
                        onChange={(e) => {
                            setRoleFilter(e.target.value);
                            setPage(1);
                        }}
                        className="role-filter"
                    >
                        <option value="">Tous les rôles</option>
                        <option value="Admin">Administrateurs</option>
                        <option value="Etudiant">Étudiants</option>
                        <option value="Prof">Enseignants</option>
                    </select>

                    <div className="header-stats">
                        <span className="stat-badge">{utilisateurs.length} utilisateur(s) trouvé(s)</span>
                    </div>
                </div>

                {loading && <div className="loading">Chargement...</div>}

                {/* TABLEAU pour PC */}
                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th onClick={() => toggleSort("matricule")}>
                                    <div className="th-content">
                                        Matricule {sortIndicator("matricule")}
                                    </div>
                                </th>
                                <th onClick={() => toggleSort("nom")}>
                                    <div className="th-content">
                                        Nom {sortIndicator("nom")}
                                    </div>
                                </th>
                                <th onClick={() => toggleSort("prenom")}>
                                    <div className="th-content">
                                        Prénom {sortIndicator("prenom")}
                                    </div>
                                </th>
                                <th onClick={() => toggleSort("username")}>
                                    <div className="th-content">
                                        Nom d'utilisateur {sortIndicator("username")}
                                    </div>
                                </th>
                                <th>Téléphone</th>
                                <th>Genre</th>
                                <th onClick={() => toggleSort("role")}>
                                    <div className="th-content">
                                        Rôle {sortIndicator("role")}
                                    </div>
                                </th>
                                <th>Niveau</th>
                                <th onClick={() => toggleSort("status")}>
                                    <div className="th-content">
                                        Statut {sortIndicator("status")}
                                    </div>
                                </th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {utilisateurs.map((u) => (
                                <tr key={u.matricule} className={u.status === "desactive" ? "inactive-user" : ""}>
                                    <td>{u.matricule}</td>
                                    <td>{u.nom}</td>
                                    <td>{u.prenom}</td>
                                    <td>{u.username}</td>
                                    <td>{u.telephone}</td>
                                    <td>{u.sexe === "M" ? "Masculin" : "Féminin"}</td>
                                    <td>
                                        <span className={`role-badge ${u.role.toLowerCase()}`}>
                                            {u.role}
                                        </span>
                                    </td>
                                    <td>{u.nom_niveau || "-"}</td>
                                    <td>
                                        <span className={`status-badge ${u.status === "Active" ? "active" : "desactive"}`}>
                                            {u.status === "Active" ? "Actif" : "Inactif"}
                                        </span>
                                    </td>
                                    <td>
                                        <div className="action-buttons">
                                            <button
                                                className="action-btn edit"
                                                onClick={() => handleEdit(u)}
                                                title="Modifier"
                                            >
                                                <Edit size={16} />
                                            </button>
                                            <button
                                                className={`action-btn ${u.status === "Active" ? "deactivate" : "activate"}`}
                                                onClick={() => handleActivation(u.matricule, u.status)}
                                                title={u.status === "Active" ? "Désactiver" : "Activer"}
                                            >
                                                <Power size={16} />
                                            </button>
                                            <button
                                                className="action-btn delete"
                                                onClick={() => handleDelete(u.matricule)}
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

                    {utilisateurs.length === 0 && !loading && (
                        <div className="no-data">Aucun utilisateur trouvé</div>
                    )}
                </div>

                {/* CARTES pour Mobile */}
                <div className="cards-container">
                    {utilisateurs.map((u) => (
                        <div key={u.matricule} className={`user-card ${u.status === "Inactive" ? "inactive" : ""}`}>
                            <div className="card-header">
                                <div className="user-avatar">
                                    {u.username.charAt(0).toUpperCase()}
                                </div>
                                <div className="user-info">
                                    <p className="username">@{u.username}</p>
                                </div>
                                <span className={`status-badge ${u.status === "Active" ? "active" : "inactive"}`}>
                                    {u.status === "Active" ? "Actif" : "Inactif"}
                                </span>
                            </div>

                            <div className="card-details">
                                <div className="detail-item">
                                    <span className="label">Matricule:</span>
                                    <span>{u.matricule}</span>
                                </div>
                                <div className="detail-item">
                                    <span className="label">Nom:</span>
                                    <span>{u.nom}</span>
                                </div>
                                <div className="detail-item">
                                    <span className="label">Prenom:</span>
                                    <span>{u.prenom}</span>
                                </div>
                                <div className="detail-item">
                                    <span className="label">Téléphone:</span>
                                    <span>{u.telephone}</span>
                                </div>
                                <div className="detail-item">
                                    <span className="label">Rôle:</span>
                                    <span className={`role-badge ${u.role.toLowerCase()}`}>
                                        {u.role}
                                    </span>
                                </div>
                                <div className="detail-item">
                                    <span className="label">Niveau:</span>
                                    <span>{u.nom_niveau || "-"}</span>
                                </div>
                            </div>

                            <div className="card-actions">
                                <button
                                    className="action-btn edit"
                                    onClick={() => handleEdit(u)}
                                >
                                    <Edit size={16} />
                                </button>
                                <button
                                    className={`action-btn ${u.status === "Active" ? "deactivate" : "activate"}`}
                                    onClick={() => handleActivation(u.matricule, u.status)}
                                >
                                    <Power size={16} />
                                </button>
                                <button
                                    className="action-btn delete"
                                    onClick={() => handleDelete(u.matricule)}
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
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
                )}
            </div>
        </Layout>
    );
}