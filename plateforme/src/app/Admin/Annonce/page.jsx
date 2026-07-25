"use client";
import { useEffect, useState, useRef } from 'react';
import { Image as ImageIcon, XCircle, Send, Bell } from "lucide-react";
import "@/css/discu.css";
import Layout from "@/component/admin/Layout";
import { io } from "socket.io-client";
import { getRole, getEmail, getMatricule, getUsername } from '@/lib/controle';
import { getChoixA } from '@/lib/save';
let socket;

export default function AnnoncePage() {
  const [role, setRole] = useState(getRole() || '');
  const [matricule, setMatricule] = useState(getMatricule() || '');
  const [section, setSection] = useState('');
  const [annonces, setAnnonces] = useState([]);
  const [username, setUsername] = useState(getUsername() || '');
  const annoncesEndRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [formData, setFormData] = useState({
    role: '',
    envoyeur: '',
    annonce: '',
  });
  
  const previousSectionRef = useRef(null);
  const socketRef = useRef(null);
  const sectionRef = useRef('');

  const fetchAnnonce = async (DestParam) => {
    try {
      const params = new URLSearchParams({ destinataire: DestParam });
      const res = await fetch(`/api/annonce/annonce?${params.toString()}`);
      if (!res.ok) throw new Error("Erreur réseau");
      const data = await res.json();
      setAnnonces(data);
    } catch (err) {
      console.error("Erreur dans fetchAnnonce:", err);
    }
  };

  useEffect(() => {
    setSection(getChoixA() || role || '');

    const handleChoixAChange = (e) => {
      const nouvelleSection = e.detail || role || '';
      console.log("Événement choixA-changed reçu :", nouvelleSection);
      setSection(nouvelleSection);
    };

    window.addEventListener('choixA-changed', handleChoixAChange);

    return () => {
      window.removeEventListener('choixA-changed', handleChoixAChange);
    };
  }, [role]);

  // Garde la ref à jour à chaque changement de section
  useEffect(() => {
    sectionRef.current = section;
    console.log("section (state) =", section);
  }, [section]);

  // 1. Initialisation du Socket
  useEffect(() => {
    const socketInitializer = async () => {
      await fetch("/api/socket");
      
      socket = io({
        path: "/api/socket",
      });

      socket.on("connect", () => {
        console.log("Connecté au serveur Socket !");
      });

      // Écoute des messages en temps réel
      socket.on("receive-message", (newMessage) => {
        setAnnonces((prev) => {
          const alreadyExists = prev.some((ann) => ann.id_annonce === newMessage.id_annonce);
          if (alreadyExists) return prev;
          return [...prev, newMessage];
        });
        setTimeout(scrollToBottom, 100);
      });

      // Écoute des modifications
      socket.on("message-edited", (data) => {
        setAnnonces((prev) =>
          prev.map((annonce) =>
            annonce.id_annonce === data.id_annonce 
              ? { ...annonce, contenu_annonce: data.contenu_annonce } 
              : annonce
          )
        );
      });

      // Écoute des suppressions
      socket.on("message-deleted", (data) => {
        setAnnonces((prev) => prev.filter((annonce) => annonce.id_annonce !== data.id_annonce));
      });
    };

    socketInitializer();

    return () => {
      if (socket) socket.disconnect();
    };
  }, []);

  // Rejoindre la room dès que la section change (et quitter l'ancienne)
  useEffect(() => {
    if (!section) return;

    fetchAnnonce(section);
    console.log("section utilisée pour fetchAnnonce:", section);

    if (socketRef.current && socketRef.current.connected) {
      if (previousSectionRef.current && previousSectionRef.current !== section) {
        socketRef.current.emit("leave-room", previousSectionRef.current);
        console.log("On quitte la room :", previousSectionRef.current);
      }
      socketRef.current.emit("join-room", section);
      previousSectionRef.current = section;
      console.log("On rejoint la room :", section);
    }
  }, [section]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
    }
  };

  const cancelImage = () => {
    setFile(null);
    setPreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formDataToSend = new FormData();
    formDataToSend.append('matricule', matricule || 'Anonyme');
    formDataToSend.append('annonce', formData.annonce);
    formDataToSend.append('section', section);
    
    if (file) {
      formDataToSend.append('file', file);
    }
    
    try {
      const res = await fetch('/api/annonce/annonce', {
        method: 'POST',
        body: formDataToSend,
      });
      
      if (!res.ok) {
        const errorText = await res.text();
        console.error('Erreur API:', errorText);
        return;
      }
      
      const saved = await res.json();
      
      setAnnonces((prev) => {
        const alreadyExists = prev.some((ann) => ann.id_annonce === saved.id_annonce);
        if (alreadyExists) return prev;
        return [...prev, saved];
      });

      setFormData({ ...formData, annonce: '' });
      setFile(null);
      setPreview(null);
      setTimeout(scrollToBottom, 100);
    } catch (err) {
      console.error('Erreur réseau ou JSON:', err.message);
    }
  };

  const scrollToBottom = () => {
    if (annoncesEndRef.current) {
      annoncesEndRef.current.scrollIntoView({
        behavior: "smooth",
        block: "end",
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
            <span>Annonces {section}</span>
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

        {/* Zone de Saisie du Formulaire en Bas */}
        <div className="message-form-container">
          {preview && (
            <div className="image-preview-container">
              <img
                src={preview}
                alt="Aperçu"
                className="image-preview-small"
              />
              <button
                type="button"
                onClick={cancelImage}
                className="cancel-preview-btn"
              >
                <XCircle size={18} />
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="message-form">
            <input type="hidden" name="envoyeur" value={formData.envoyeur} />

            <label htmlFor="fileInput" className="file-input-label">
              <ImageIcon size={20} />
            </label>
            <input
              id="fileInput"
              type="file"
              onChange={handleFileChange}
              accept="image/*"
              className="hidden"
            />

            <input
              type="text"
              name="annonce"
              placeholder="Écrivez votre annonce..."
              value={formData.annonce}
              onChange={handleChange}
              className="message-input"
              required={!file}
            />

            <button type="submit" className="send-button">
              <Send size={20} />
            </button>
          </form>
        </div>
      </div>
    </Layout>
  );
}