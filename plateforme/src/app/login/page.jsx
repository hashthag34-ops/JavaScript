"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import "@/css/login.css";

export default function LoginPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({ matricule: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setFormData((f) => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });


      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Erreur de connexion");
      }

      if (data.role === "Admin") {
        console.log("Redirection Admin");
        localStorage.setItem("matricule", data.matricule);
        localStorage.setItem("username", data.username);
        localStorage.setItem("role", data.role);
        localStorage.setItem("choixdiscu", "null");
        router.push(`/Admin/discussion`);
      } else if (data.role === "Prof") {
        console.log("Redirection Prof");
        localStorage.setItem("matricule", data.matricule);
        localStorage.setItem("username", data.username);
        localStorage.setItem("role", data.role);
        localStorage.setItem("choixdiscu", "null");
        router.push(`/Enseignants/discussion`);
      } else if (data.role === "Etudiant") {
        console.log("Redirection Etudiant");
        localStorage.setItem("matricule", data.matricule);
        localStorage.setItem("username", data.username);
        localStorage.setItem("niveau", data.niveau);
        localStorage.setItem("id_niveau", data.id_niveau);
        localStorage.setItem("role", data.role);
        router.push(`/Etudiants/discussion`);
      } else {
        setError("Rôle utilisateur inconnu");
      }
    } catch (err) {
      console.error("Erreur dans handleSubmit:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="body">
      <div className="wrapper">
        <form onSubmit={handleSubmit}>
          <h1>Login</h1>
          <div className="input-box">
            <input
              type="text"
              id="matricule"
              name="matricule"
              placeholder="Matricule"
              value={formData.matricule}
              onChange={handleChange}
              required
              autoComplete="matricule"
            />
          </div>

          <div className="input-box">
            <input
              type="password"
              id="password"
              name="password"
              placeholder="Mot de passe"
              value={formData.password}
              onChange={handleChange}
              required
              autoComplete="current-password"
            />
          </div>

          {error && (
            <div style={{ marginBottom: "1rem", color: "red" }}>
              {error}
            </div>
          )}
          <button type="submit" disabled={loading} className="btn">
            {loading ? "Connexion..." : "Se connecter"}
          </button>
          <div className="register-link">
            <p>Pas encore de compte ? <a href="/Inscription">S'inscrire</a></p>
          </div>
        </form>
      </div>
      </div>
  );
}
