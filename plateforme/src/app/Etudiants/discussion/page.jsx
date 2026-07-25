'use client';
import { useEffect, useState, useRef } from 'react';
import { Image as ImageIcon, XCircle, Send, Edit, Trash2, X, Check, Users } from "lucide-react";
import "@/css/discu.css";
import Layout from "@/component/etudiants/Layout";
import { getRole, getEmail, getMatricule, getUsername, getIdniveau, getNiveau } from '@/lib/controle';
import { io } from "socket.io-client";

export default function DiscuEtudiants() {
  const [role, setRole] = useState(getRole() || '');
  const [messages, setMessages] = useState([]);
  const [username, setUsername] = useState(getUsername() || '');
  const [matricule, setMatricule] = useState(getMatricule() || '');
  const [niveau, setNiveau] = useState(getNiveau() || '');
  const messagesEndRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editText, setEditText] = useState('');
  const [formData, setFormData] = useState({
    nom: '',
    message: '',
  });
  const socketRef = useRef(null);

  const fetchMessage = async (messageParam) => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ groupe: messageParam });
      const res = await fetch(`/api/messages/message?${params.toString()}`);
      if (!res.ok) throw new Error("Erreur réseau");
      const data = await res.json();
      setMessages(data);
    } catch (err) {
      console.error("Erreur dans fetchMessage:", err);
    } finally {
      setLoading(false);
    }
  };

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
            socket.emit("join-room", niveau);
            console.log("ROOM =", niveau);
        });

        socket.on("receive-message", (newMessage) => {
          console.log("Nouveau message reçu en temps réel :", newMessage);
          setMessages((prev) => [...prev, newMessage]);
          setTimeout(scrollToBottom, 100);
        });

        socket.on("message-edited", (data) => {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id_mess === data.id_mess ? { ...msg, contenu_mess: data.contenu_mess } : msg
            )
          );
        });

        socket.on("message-deleted", (data) => {
          setMessages((prev) => prev.filter((msg) => msg.id_mess !== data.id_mess));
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

  useEffect(() => {
    fetchMessage(niveau);
    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit("join-room", niveau);
    }
  }, []);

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
    
    if (!formData.message.trim() && !file) return;
    
    const formDataToSend = new FormData();
    formDataToSend.append('username', matricule || 'Anonyme');
    formDataToSend.append('message', formData.message);
    formDataToSend.append('section', niveau);
    
    if (file) {
      formDataToSend.append('file', file);
    }
    
    try {
      const res = await fetch('/api/messages/message', {
        method: 'POST',
        body: formDataToSend,
      });
      
      if (!res.ok) {
        const errorText = await res.text();
        console.error('Erreur API:', errorText);
        return;
      }
      
      const saved = await res.json();
      setMessages([...messages, saved]);
      setFormData({ ...formData, message: '' });
      setFile(null);
      setPreview(null);
      
      // Scroll to bottom after state update
      setTimeout(scrollToBottom, 100);
    } catch (err) {
      console.error('Erreur réseau ou JSON:', err.message);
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
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message: editText }),
      });

      if (!res.ok) {
        const errorText = await res.text();
        console.error('Erreur API:', errorText);
        return;
      }

      // Mettre à jour localement le message modifié
      setMessages(messages.map(msg => 
        msg.id_mess === messageId ? { ...msg, message: editText } : msg
      ));
      
      setEditingMessageId(null);
      setEditText('');
    } catch (err) {
      console.error('Erreur lors de la modification:', err);
    }
  };

  const handleDelete = async (messageId) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer ce message ?")) return;

    try {
      const res = await fetch(`/api/messages/message?id=${messageId}`, {
        method: 'DELETE',
      });

      if (!res.ok) {
        const errorText = await res.text();
        console.error('Erreur API:', errorText);
        return;
      }

      // Supprimer le message localement
      setMessages(messages.filter(msg => msg.id_mess !== messageId));
    } catch (err) {
      console.error('Erreur lors de la suppression:', err);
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

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    });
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
            <Users size={24} />
            Discussion {niveau}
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