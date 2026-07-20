'use client';
import { useEffect, useState, useRef } from 'react';
import { io } from "socket.io-client"; // 1. Importer Socket.io Client
import { Image as ImageIcon, XCircle, Send, Edit, Trash2, X, Check } from "lucide-react";
import "@/css/discu.css";
import Layout from "@/component/admin/Layout";

let socket; // Variable persistante hors du rendu pour le socket

export default function AdminPage() {
  const [role, setRole] = useState('');
  const [matricule, setMatricule] = useState('');
  const [section, setSection] = useState('');
  const [messages, setMessages] = useState([]);
  const [username, setUsername] = useState('');
  const messagesEndRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editText, setEditText] = useState('');
  const [formData, setFormData] = useState({ role: '', nom: '', message: '' });

  // Récupérer les messages initiaux depuis l'API
  const fetchMessage = async (messageParam) => {
    try {
      const params = new URLSearchParams({ groupe: messageParam });
      const res = await fetch(`/api/messages/message?${params.toString()}`);
      if (!res.ok) throw new Error("Erreur réseau");
      const data = await res.json();
      setMessages(data);
      setTimeout(scrollToBottom, 100);
    } catch (err) {
      console.error("Erreur dans fetchMessage:", err);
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
        setMessages((prev) => [...prev, newMessage]);
        setTimeout(scrollToBottom, 100);
      });

      // Écoute des modifications
      socket.on("message-edited", (data) => {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id_mess === data.id_mess ? { ...msg, contenu_mess: data.contenu_mess } : msg
          )
        );
      });

      // Écoute des suppressions
      socket.on("message-deleted", (data) => {
        setMessages((prev) => prev.filter((msg) => msg.id_mess !== data.id_mess));
      });
    };

    socketInitializer();

    // Nettoyage lors du démontage du composant
    return () => {
      if (socket) socket.disconnect();
    };
  }, []);

  // 2. Gestion des Rooms quand la "section" change
  useEffect(() => {
    const storedUsername = localStorage.getItem('username');
    const storedRole = localStorage.getItem('role');
    const storedMatricule = localStorage.getItem('matricule');
    const storedChoise = localStorage.getItem('choixdiscu');
    
    if (storedUsername) {
      setUsername(storedUsername);
      setMatricule(storedMatricule);
      setRole(storedRole);
      setFormData((prev) => ({ ...prev, nom: storedMatricule }));
    }
    
    const targetSection = storedChoise === 'null' ? storedRole : storedChoise;
    if (targetSection) {
      setSection(targetSection);
      fetchMessage(targetSection);
      
      // Rejoindre le salon correspondant sur le WebSocket
      if (socket) {
        socket.emit("join-room", targetSection);
      }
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

  // Soumission HTTP classique (qui va ensuite trigger le WebSocket côté serveur)
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.message.trim() && !file) return;

    const formDataToSend = new FormData();
    formDataToSend.append('username', matricule || 'Anonyme');
    formDataToSend.append('message', formData.message);
    formDataToSend.append('section', section);
    
    if (file) {
      formDataToSend.append('file', file);
    }
    
    try {
      const res = await fetch('/api/messages/message', {
        method: 'POST',
        body: formDataToSend,
      });
      
      if (!res.ok) return;
      
      // Optionnel : l'événement socket est envoyé par l'API (Étape 3),
      // donc le "receive-message" va s'occuper d'ajouter le message à l'écran tout seul !
      setFormData({ ...formData, message: '' });
      setFile(null);
      setPreview(null);
    } catch (err) {
      console.error('Erreur d\'envoi:', err.message);
    }
  };

  const handleEdit = (message) => {
    setEditingMessageId(message.id_mess);
    setEditText(message.contenu_mess);
  };

  const handleCancelEdit = () => {
    setEditingMessageId(null);
    setEditText('');
  };

  const handleSaveEdit = async (messageId) => {
    try {
      const res = await fetch(`/api/messages/message?id=${messageId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: editText }),
      });

      if (!res.ok) return;

      // Mis à jour en local immédiatement ou géré par l'event "message-edited" reçu du serveur
      setMessages(messages.map(msg => 
        msg.id_mess === messageId ? { ...msg, contenu_mess: editText } : msg
      ));
      setEditingMessageId(null);
      setEditText('');
    } catch (err) {
      console.error('Erreur modification:', err);
    }
  };

  const handleDelete = async (messageId) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer ce message ?")) return;

    try {
      const res = await fetch(`/api/messages/message?id=${messageId}`, {
        method: 'DELETE',
      });

      if (!res.ok) return;

      // Mis à jour localement
      setMessages(messages.filter(msg => msg.id_mess !== messageId));
    } catch (err) {
      console.error('Erreur suppression:', err);
    }
  };

  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({
        behavior: "smooth",
        block: "end",
      });
    }
  };

  return (
    <Layout>
      <div className="discussion-container">
        <div className="discussion-header">
          <div className="user-info">
            <div className="user-avatar">
              {username.charAt(0).toUpperCase()}
            </div>
            <div className="user-details">
              <span className="username">{username}</span>
              <span className="user-role">{role}</span>
            </div>
          </div>
          <div className="discussion-title">
            Discussion {section}
          </div>
        </div>

        <div className="messages-container" ref={messagesEndRef}>
          {messages.map((mess, index) => (
            <div
              key={index}
              className={`message-wrapper ${mess.username === username ? 'own-message' : 'other-message'}`}
            >
              {mess.username === username && editingMessageId !== mess.id_mess && (
                <div className="message-actions">
                  <button 
                    onClick={() => handleEdit(mess)}
                    className="action-btn edit-btn"
                    title="Modifier"
                  >
                    <Edit size={14} />
                  </button>
                  <button 
                    onClick={() => handleDelete(mess.id_mess)}
                    className="action-btn delete-btn"
                    title="Supprimer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              )}
              <div className="message-content">
                <div className="message-header">
                  <span className="message-sender">{mess.username}</span>
                  <span className="message-time">{new Date(mess.date_envoye).toLocaleString()}</span>
                </div>
                
                {editingMessageId === mess.id_mess ? (
                  <div className="edit-message-container">
                    <input
                      type="text"
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      className="edit-message-input"
                    />
                    <div className="edit-actions">
                      <button 
                        onClick={() => handleSaveEdit(mess.id_mess)}
                        className="edit-confirm-btn"
                      >
                        <Check size={16} />
                      </button>
                      <button 
                        onClick={handleCancelEdit}
                        className="edit-cancel-btn"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {mess.contenu_mess && <div className="message-text">{mess.contenu_mess}</div>}
                    
                    {mess.file && (
                      <div className="message-image">
                        <a href={`/uploads/${mess.file}`} download target="_blank" rel="noopener noreferrer">
                          <img
                            src={`/uploads/${mess.file}`}
                            alt="Pièce jointe"
                            className="image-preview"
                          />
                        </a>
                      </div>
                    )}
                  </>
                )}
              </div>
              {mess.username !== username && (
                <div className="message-actions">
                  <button 
                    onClick={() => handleDelete(mess.id_mess)}
                    className="action-btn delete-btn"
                    title="Supprimer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              )}
              
            </div>
          ))}
        </div>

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
                <XCircle size={20} />
              </button>
            </div>
          )}
          
          <form onSubmit={handleSubmit} className="message-form">
            <input type="hidden" name="nom" value={formData.nom} />
            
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
              name="message"
              placeholder="Écrivez un message..."
              value={formData.message}
              onChange={handleChange}
              className="message-input"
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