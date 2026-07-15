'use client';
import { useEffect, useState, useRef } from 'react';
import { Image as ImageIcon, XCircle, Send, Bell } from "lucide-react";
import "@/css/annonce.css";
import Layout from "@/component/admin/Layout";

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

  useEffect(() => {
    const storedUsername = localStorage.getItem('username');
    const storedMatricule = localStorage.getItem('matricule');
    const storedRole = localStorage.getItem('role');
    const storedChoise = localStorage.getItem('choixannonce');
    
    if (storedUsername || storedMatricule) {
      setMatricule(matricule)
      setUsername(storedUsername);
      setRole(storedRole);
      setFormData((prev) => ({ ...prev, envoyeur: storedMatricule }));
    }
    
    if (storedChoise === 'null') {
      fetchAnnonce(storedRole);
      setSection(storedRole);
    } else {
      fetchAnnonce(storedChoise);
      setSection(storedChoise);
    }

    setTimeout(scrollToBottom, 100);
  }, []);

  // Actualiser les annonces périodiquement
  useEffect(() => {
    if (!section) return;

    const interval = setInterval(() => {
      fetchAnnonce(section);
    }, 10000); // Actualiser toutes les 10 secondes pour les annonces

    return () => clearInterval(interval);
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
      setAnnonces([...annonces, saved]);
      setTimeout(scrollToBottom, 100);
      setFormData({ ...formData, annonce: '' });
      setFile(null);
      setPreview(null);
    } catch (err) {
      console.error('Erreur réseau ou JSON:', err.message);
    }
    
    setTimeout(scrollToBottom, 100);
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
              {username.charAt(0).toUpperCase()}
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

        <div className="annonces-container" ref={annoncesEndRef}>
          {annonces.map((annonce, index) => (
            <div
              key={index}
              className={`annonce-wrapper ${annonce.username === username ? 'own-annonce' : 'other-annonce'}`}
            >
              <div className="annonce-content">
                <div className="annonce-header-info">
                  <span className="annonce-sender">{annonce.username}</span>
                  <span className="annonce-time">{new Date(annonce.date_envoye).toLocaleString()}</span>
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