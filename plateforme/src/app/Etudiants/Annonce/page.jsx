'use client';
import { useEffect, useState, useRef } from 'react';
import { Bell, Download, Eye } from "lucide-react";
import "@/css/discu.css";
import Layout from "@/component/etudiants/Layout";
import { getRole, getUsername } from '@/lib/controle';
import { io } from "socket.io-client";

export default function AnnonceEnseignants() {
  const [role, setRole] = useState(getRole() || '');
  const [annonces, setAnnonces] = useState([]);
  const [username, setUsername] = useState(getUsername() || '');
  const [loading, setLoading] = useState(true);
  const annoncesEndRef = useRef(null);
  const socketRef = useRef(null);
  
  // Initialisation unique du Socket
  useEffect(() => {
    const initSocket = async () => {
      await fetch("/api/socket");

      if (!socketRef.current) {
        const socket = io({
          path: "/api/socket",
          transports: ["polling", "websocket"],
        });

        socket.on("connect", () => {
          console.log("Connecté au WebSockets avec ID :", socket.id);
            socket.emit("join-room", role);
            console.log("ROOM =", role);
        });

        socket.on("receive-message", (newMessage) => {
          console.log("Nouveau message reçu en temps réel :", newMessage);
          setAnnonces((prev) => [...prev, newMessage]);
          setTimeout(scrollToBottom, 100);
        });

        socket.on("message-edited", (data) => {
          setAnnonces((prev) =>
            prev.map((msg) =>
              msg.id_annonce === data.id_annonce ? { ...msg, contenu_annonce: data.contenu_annonce } : msg
            )
          );
        });

        socket.on("message-deleted", (data) => {
          setAnnonces((prev) => prev.filter((msg) => msg.id_annonce !== data.id_annonce));
        });

        socketRef.current = socket;
      }
    };

    initSocket();

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, []);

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
    
    fetchAnnonce();
    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit("join-room", section);
    }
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
          <div className="discussion-container">
            {/* Header Style Dark Messenger */}
            <div className="discussion-header">
              <div className="user-info">
                <div className="user-avatar">
                  {username ? username.charAt(0).toUpperCase() : "?"}
                </div>
                <div className="user-details">
                  <span className="username">{username || 'Utilisateur'}</span>
                  <span className="user-role">{role || 'Membre'}</span>
                </div>
              </div>
              <div className="discussion-title" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Bell size={16} />
                <span>Annonces Etudiant</span>
              </div>
            </div>
    
            {/* Zone des Messages/Annonces */}
            <div className="messages-container">
              {annonces.map((annonce) => {
                const isOwn = annonce.username === username;
                return (
                  <div
                    key={annonce.id_annonce}
                    className={`message-wrapper ${isOwn ? 'own-message' : 'other-message'}`}
                  >
                    <div className="message-content">
                      <div className="message-header">
                        <span className="message-sender">{annonce.username}</span>
                        <span className="message-time">
                          {new Date(annonce.date_envoye).toLocaleTimeString("fr-FR", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
    
                      {annonce.contenu_annonce && (
                        <div className="message-text">{annonce.contenu_annonce}</div>
                      )}
    
                      {annonce.file && (
                        <div className="message-image">
                          <a href={`/uploads/${annonce.file}`} download target="_blank" rel="noopener noreferrer">
                            <img
                              src={`/uploads/${annonce.file}`}
                              alt="Pièce jointe"
                              className="image-preview"
                            />
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              <div ref={annoncesEndRef} />
            </div>
          </div>
        </Layout>
  );
}