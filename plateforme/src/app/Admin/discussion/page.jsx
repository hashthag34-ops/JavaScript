'use client';
import { useEffect, useState, useRef } from 'react';
import { io } from "socket.io-client";
import { Image as ImageIcon, XCircle, Send, Edit, Trash2, X, Check } from "lucide-react";
import "@/css/discu.css";
import Layout from "@/component/admin/Layout";
import { getRole, getEmail, getMatricule, getUsername } from '@/lib/controle';
import { getChoixD } from '@/lib/save';


export default function AdminPage() {
  const [role, setRole] = useState(getRole() || '');
  const [matricule, setMatricule] = useState(getMatricule() || '');
  const email = getEmail();
  const [username, setUsername] = useState(getUsername() || '');
  const [section, setSection] = useState('');
  const [messages, setMessages] = useState([]);
  const messagesEndRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editText, setEditText] = useState('');
  const [formData, setFormData] = useState({ role: '', nom: '', message: '' });

  const socketRef = useRef(null);
  const sectionRef = useRef('');
  const previousSectionRef = useRef(null);

  // Lecture initiale + écoute des changements en direct via l'event
  // NOUVEAU : ça règle le cas où le composant ne remonte pas
  // (ex: router.push vers la même route /Admin/discussion)
  useEffect(() => {
    setSection(getChoixD() || role || '');

    const handleChoixDChange = (e) => {
      const nouvelleSection = e.detail || role || '';
      console.log("Événement choixD-changed reçu :", nouvelleSection);
      setSection(nouvelleSection);
    };

    window.addEventListener('choixD-changed', handleChoixDChange);

    return () => {
      window.removeEventListener('choixD-changed', handleChoixDChange);
    };
  }, [role]);

  // Garde la ref à jour à chaque changement de section
  useEffect(() => {
    sectionRef.current = section;
    console.log("section (state) =", section);
  }, [section]);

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
          if (sectionRef.current) {
            socket.emit("join-room", sectionRef.current);
            previousSectionRef.current = sectionRef.current;
            console.log("ROOM =", sectionRef.current);
          }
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

  // Rejoindre la room dès que la section change (et quitter l'ancienne)
  useEffect(() => {
    if (!section) return;

    fetchMessage(section);
    console.log("section utilisée pour fetchMessage:", section);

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

      setFormData({ ...formData, message: '' });
      setFile(null);
      setPreview(null);
    } catch (err) {
      console.error('Erreur d\'envoi:', err.message);
    }
  };

  const handleEdit = (message) => {
    setEditingMessageId(message.id_mess);
    setEditText(message.contenu_mess || '');
  };

  const handleCancelEdit = () => {
    setEditingMessageId(null);
    setEditText('');
  };

  const handleSaveEdit = async (messageId) => {
    try {
      const res = await fetch(`/api/messages/message?id=${messageId}&section=${section}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: editText }),
      });

      if (!res.ok) return;

      setEditingMessageId(null);
      setEditText('');
    } catch (err) {
      console.error('Erreur modification:', err);
    }
  };

  const handleDelete = async (messageId) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer ce message ?")) return;

    try {
      const res = await fetch(`/api/messages/message?id=${messageId}&section=${section}`, {
        method: 'DELETE',
      });

      if (!res.ok) return;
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
              {username ? username.charAt(0).toUpperCase() : '?'}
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

        <div className="messages-container">
          {messages.map((mess, index) => (
            <div
              key={mess.id_mess || index}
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
          <div ref={messagesEndRef} />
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
            <input type="hidden" name="nom" value={formData.nom || ''} />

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