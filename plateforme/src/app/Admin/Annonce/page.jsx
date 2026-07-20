"use client";
import { useEffect, useState, useRef } from 'react';
import { Image as ImageIcon, XCircle, Send, Bell } from "lucide-react";
import "@/css/annonce.css";
import Layout from "@/component/admin/Layout";
import { io } from "socket.io-client";

let socket;

export default function AnnoncePage() {
  const [role, setRole] = useState('');
  const [matricule, setMatricule] = useState('');
  const [section, setSection] = useState('');
  const [annonces, setAnnonces] = useState([]);
  const [username, setUsername] = useState('');
  const annoncesEndRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [formData, setFormData] = useState({
    role: '',
    envoyeur: '',
    annonce: '',
  });

  const fetchAnnonce = async (DestParam) => {
    try {
      const params = new URLSearchParams({ destinataire: DestParam});
      const res = await fetch(`/api/annonce/annonce?${params.toString()}`);
      if (!res.ok) throw new Error("Erreur réseau");
      const data = await res.json();
      setAnnonces(data);
    } catch (err) {
      console.error("Erreur dans fetchAnnonce:", err);
    }
  };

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
          // Évite le doublon si l'annonceur reçoit son propre message via le socket
          const alreadyExists = prev.some((ann) => ann.id_annonce === newMessage.id_annonce);
          if (alreadyExists) return prev;
          return [...prev, newMessage];
        });
        setTimeout(scrollToBottom, 100);
      });

      // Écoute des modifications (Correction de la clé : id_annonce)
      socket.on("message-edited", (data) => {
        setAnnonces((prev) =>
          prev.map((annonce) =>
            annonce.id_annonce === data.id_annonce 
              ? { ...annonce, contenu_annonce: data.contenu_annonce } 
              : annonce
          )
        );
      });

      // Écoute des suppressions (Correction de la clé : id_annonce)
      socket.on("message-deleted", (data) => {
        setAnnonces((prev) => prev.filter((annonce) => annonce.id_annonce !== data.id_annonce));
      });
    };

    socketInitializer();

    return () => {
      if (socket) socket.disconnect();
    };
  }, []);

  useEffect(() => {
    const storedUsername = localStorage.getItem('username');
    const storedMatricule = localStorage.getItem('matricule');
    const storedRole = localStorage.getItem('role');
    const storedChoise = localStorage.getItem('choixannonce');
    
    if (storedUsername || storedMatricule) {
      setMatricule(storedMatricule); // Correction ici: storedMatricule au lieu de matricule
      setUsername(storedUsername);
      setRole(storedRole);
      setFormData((prev) => ({ ...prev, envoyeur: storedMatricule }));
    }

    const targetSection = storedChoise === 'null' ? storedRole : storedChoise;
    if (targetSection) {
      setSection(targetSection);
      fetchAnnonce(targetSection);
      
      if (socket) {
        socket.emit("join-room", targetSection);
      }
    }

    setTimeout(scrollToBottom, 100);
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
    formDataToSend.append('matricule', formData.envoyeur || 'Anonyme');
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
      
      // On l'ajoute localement immédiatement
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
      <div className="annonce-container">
        <div className="annonce-header">
          <div className="user-info">
            <div className="user-avatar">
              {username ? username.charAt(0).toUpperCase() : "?"}
            </div>
            <div className="user-details">
              <span className="username">{username}</span>
              <span className="user-role">{role}</span>
            </div>
          </div>
          <div className="annonce-title">
            <Bell size={24} />
            Annonces {section}
          </div>
        </div>

        <div className="annonces-container">
          {annonces.map((annonce) => (
            <div
              key={annonce.id_annonce} // Utilise l'id_annonce unique de ta base
              className={`annonce-wrapper ${annonce.username === username ? 'own-annonce' : 'other-annonce'}`}
            >
              <div className="annonce-content">
                <div className="annonce-header-info">
                  <span className="annonce-sender">{annonce.username}</span>
                  <span className="annonce-time">{new Date(annonce.date_envoye).toLocaleString("fr-FR")}</span>
                </div>
                
                {annonce.contenu_annonce && <div className="annonce-text">{annonce.contenu_annonce}</div>}
                
                {annonce.file && (
                  <div className="annonce-image">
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
          ))}
          <div ref={annoncesEndRef} />
        </div>

        <div className="annonce-form-container">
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
                <XCircle size={20} />
              </button>
            </div>
          )}
          
          <form onSubmit={handleSubmit} className="annonce-form">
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
              className="annonce-input"
              required={!file} // Obligatoire seulement s'il n'y a pas d'image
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