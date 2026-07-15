"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, ArrowLeft, BookOpen, User, Mail, Phone, Lock, Book, GraduationCap } from "lucide-react";
import "@/css/inscription.css";

export default function SignUpPage() {
  const router = useRouter();
  const [role, setRole] = useState("");
  const [niveaux, setNiveaux] = useState([]);
  const [selectedNiveau, setSelectedNiveau] = useState("");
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
    niveau: "",
    role: "",
  });

  // 🔁 Charger les niveaux
  const fetchNiveaux = async () => {
    try {
      const res = await fetch("/api/niveaux");
      const data = await res.json();
      setNiveaux(data);
    } catch (err) {
      console.error("Erreur chargement niveaux:", err);
    }
  };

  useEffect(() => {
    if (role === "Etudiant") {
      fetchNiveaux();
    } else {
      setNiveaux([]);
      setSelectedNiveau("");
      setFormData(prev => ({ ...prev, niveau: "" }));
    }
  }, [role]);

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.nom) newErrors.nom = "Le nom est requis";
    if (!formData.prenom) newErrors.prenom = "Le prénom est requis";
    if (!formData.username) newErrors.username = "Le nom d'utilisateur est requis";
    if (!formData.matricule) newErrors.matricule = "Le matricule est requis";
    if (!formData.mdp || formData.mdp.length < 6) newErrors.mdp = "Le mot de passe doit contenir au moins 6 caractères";
    if (!formData.email || !/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = "Email invalide";
    if (!formData.tel || !/^[0-9+\s()-]{10,}$/.test(formData.tel)) newErrors.tel = "Numéro de téléphone invalide";
    if (!formData.role) newErrors.role = "Le rôle est requis";
    if (formData.role === "Etudiant" && !formData.niveau) newErrors.niveau = "Le niveau est requis";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: "" }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setLoading(true);
    
    try {
      const res = await fetch("/api/inscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const result = await res.json();

      if (res.ok) {
        alert("Inscription réussie ✅\nVeuillez attendre la validation des administrateurs");
        setFormData({
          nom: "",
          prenom: "",
          username: "",
          matricule: "",
          mdp: "",
          email: "",
          tel: "",
          sexe: "M",
          niveau: "",
          role: "",
        });
        setRole("");
        setSelectedNiveau("");
      } else {
        alert(result.message || "❌ Erreur lors de l'inscription.");
      }
    } catch (error) {
      alert("❌ Erreur réseau. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  };

  const retour = (e) => {
    e.preventDefault();
    router.push('/login');
  };

  return (
    <div className="inscription-container">
      <div className="inscription-card">
        <div className="inscription-header">
          <div className="header-icon">
            <UserPlus size={32} />
          </div>
          <h1>Créer votre compte</h1>
          <p>Rejoignez notre plateforme éducative</p>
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
              placeholder="Au moins 6 caractères"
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
                  setFormData((prev) => ({ ...prev, role: e.target.value }));
                  if (errors.role) setErrors(prev => ({ ...prev, role: "" }));
                }}
                className={errors.role ? "error" : ""}
              >
                <option value="">-- Choisir un rôle --</option>
                <option value="Etudiant">Étudiant</option>
                <option value="Prof">Enseignant</option>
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
                  value={selectedNiveau}
                  onChange={(e) => {
                    setSelectedNiveau(e.target.value);
                    setFormData((prev) => ({ ...prev, niveau: e.target.value }));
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
              type="submit" 
              className="submit-btn"
              disabled={loading}
            >
              {loading ? "Inscription en cours..." : "S'inscrire"}
            </button>
            
            <button 
              type="button" 
              className="back-btn"
              onClick={retour}
            >
              <ArrowLeft size={16} />
              Retour à la connexion
            </button>
          </div>
        </form>

        <div className="inscription-footer">
          <p>Déjà un compte ? <a href="/login">Connectez-vous ici</a></p>
        </div>
      </div>
    </div>
  );
}