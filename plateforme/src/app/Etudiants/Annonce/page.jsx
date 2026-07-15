'use client';
import { useEffect, useState, useRef } from 'react';
import { Bell, Download, Eye } from "lucide-react";
import "@/css/annonce-enseignants.css";
import Layout from "@/component/etudiants/Layout";

export default function AnnonceEnseignants() {
  const [role, setRole] = useState('');
  const [annonces, setAnnonces] = useState([]);
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(true);
  const annoncesEndRef = useRef(null);

  const fetchAnnonce = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ destinataire: "Etudiant"});
      const res = await fetch(`/api/annonce/annonce?${params.toString()}`);
      if (!res.ok) throw new Error("Erreur réseau");
      const data = await res.json();
      setAnnonces(data);
    } catch (err) {
      console.error("Erreur dans fetchAnnonce:", err);
    } finally {
      setLoading(false);
    }
  };

  // Charger les annonces au démarrage
  useEffect(() => {
    const storedUsername = localStorage.getItem('username');
    const storedRole = localStorage.getItem('role');
    
    if (storedUsername) {
      setUsername(storedUsername);
      setRole(storedRole);
    }
    
    fetchAnnonce();
  }, []);

  // Actualiser les annonces périodiquement
  useEffect(() => {
    const interval = setInterval(() => {
      fetchAnnonce();
    }, 15000); // Actualiser toutes les 15 secondes

    return () => clearInterval(interval);
  }, []);

  const scrollToBottom = () => {
    if (annoncesEndRef.current) {
      annoncesEndRef.current.scrollIntoView({
        behavior: "smooth",
        block: "end",
      });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [annonces]);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      return `Aujourd'hui à ${date.toLocaleTimeString('fr-FR', { 
        hour: '2-digit', 
        minute: '2-digit' 
      })}`;
    } else if (diffDays === 1) {
      return `Hier à ${date.toLocaleTimeString('fr-FR', { 
        hour: '2-digit', 
        minute: '2-digit' 
      })}`;
    } else {
      return date.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    }
  };

  return (
    <Layout>
      <div className="annonce-enseignant-container">
        <div className="annonce-enseignant-header">
          <div className="user-info">
            <div className="user-avatar">
              {username.charAt(0).toUpperCase()}
            </div>
            <div className="user-details">
              <span className="username">{username}</span>
              <span className="user-role">{role}</span>
            </div>
          </div>
          <div className="annonce-title">
            <Bell size={24} />
            Annonces Administratives
            <span className="annonce-count">{annonces.length} annonce(s)</span>
          </div>
        </div>

        {loading ? (
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p>Chargement des annonces...</p>
          </div>
        ) : (
          <div className="annonces-list-container">
            {annonces.length === 0 ? (
              <div className="empty-state">
                <Bell size={48} className="empty-icon" />
                <h3>Aucune annonce</h3>
                <p>Les annonces administratives apparaîtront ici</p>
              </div>
            ) : (
              <div className="annonces-list" ref={annoncesEndRef}>
                {annonces.map((annonce, index) => (
                  <div
                    key={index}
                    className={`annonce-card ${annonce.username === username ? 'own-annonce' : ''}`}
                  >
                    <div className="annonce-card-header">
                      <div className="annonce-sender-info">
                        <span className="annonce-sender">{annonce.username}</span>
                        <span className="annonce-role">Administrateur</span>
                      </div>
                      <span className="annonce-time">
                        {formatDate(annonce.date_envoye)}
                      </span>
                    </div>
                    
                    <div className="annonce-content">
                      {annonce.contenu_annonce && (
                        <div className="annonce-text">
                          {annonce.contenu_annonce}
                        </div>
                      )}
                      
                      {annonce.file && (
                        <div className="annonce-attachment">
                          <div className="attachment-header">
                            <Eye size={16} />
                            <span>Pièce jointe</span>
                          </div>
                          <a 
                            href={`/uploads/${annonce.file}`} 
                            download 
                            target="_blank"
                            rel="noopener noreferrer"
                            className="attachment-link"
                          >
                            <Download size={16} />
                            <span>Télécharger le fichier</span>
                          </a>
                        </div>
                      )}
                    </div>
                    
                    {annonce.username === username && (
                      <div className="annonce-badge">
                        Vous
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="annonce-info-footer">
          <div className="info-message">
            <Eye size={16} />
            <span>Mode lecture seule - Consultation des annonces administratives</span>
          </div>
        </div>
      </div>
    </Layout>
  );
}