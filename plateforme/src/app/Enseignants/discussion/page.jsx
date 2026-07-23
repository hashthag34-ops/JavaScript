'use client';
import { useEffect, useState, useRef } from 'react';
import "@/css/discu.css";
import Layout from "@/component/enseignants/Layout";
import { Image as ImageIcon, XCircle, Send, Edit, Trash2, X, Check } from "lucide-react";

export default function AdminPage() {
  const [role, setRole] = useState('');
  const [section, setSection] = useState('');
  const [messages, setMessages] = useState([]);
  const [matricule, setMatricule] = useState('');
  const [username, setUsername] = useState('');
  const messagesEndRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editText, setEditText] = useState('');
  const [formData, setFormData] = useState({
    role: '',
    nom: '',
    message: '',
  });
  const socketRef = useRef(null);
  const sectionRef = useRef('');

  const fetchMessage = async (messageParam) => {
    try {
      const params = new URLSearchParams({ groupe: messageParam });
      const res = await fetch(`/api/messages/message?${params.toString()}`);
      if (!res.ok) throw new Error("Erreur réseau");
      const data = await res.json();
      setMessages(data);
    } catch (err) {
      console.error("Erreur dans fetchMessage:", err);
    }
  };

  useEffect(() => {
    const storedUsername = localStorage.getItem('username');
    setUsername(storedUsername || '');
    const storedRole = localStorage.getItem('role');
    const storedMatricule = localStorage.getItem('matricule');
    
    if (!storedMatricule) {
      return Response.json({ error: "Veuillez vous connectez!!" }, { status: 500 });
    }
    
    const storedChoise = localStorage.getItem('choixdiscu');
    
    if (storedUsername) {
      setMatricule(storedMatricule);
      setRole(storedRole);
      setFormData((prev) => ({ ...prev, nom: storedMatricule }));
    }
    
    if (storedChoise == 'null') {
      fetchMessage(storedRole);
      setSection(storedRole);
    } else {
      fetchMessage(storedChoise);
      setSection(storedChoise);
    }
    
    setTimeout(scrollToBottom, 100);
  }, []);

  // Garde la ref à jour à chaque changement de section
  useEffect(() => {
    sectionRef.current = section;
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
          // On utilise la ref, pas le state capturé dans la closure
          if (sectionRef.current) {
            socket.emit("join-room", sectionRef.current);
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

  // Rejoindre la room dès que la section change
  useEffect(() => {
    if (!section) return;

    fetchMessage(section);

    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit("join-room", section);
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
      
      if (!res.ok) {
        const errorText = await res.text();
        console.error('Erreur API:', errorText);
        return;
      }
      
      const saved = await res.json();
      setMessages([...messages, saved]);
      setTimeout(scrollToBottom, 100);
      setFormData({ ...formData, message: '' });
      setFile(null);
      setPreview(null);
    } catch (err) {
      console.error('Erreur réseau ou JSON:', err.message);
    }
    
    setTimeout(scrollToBottom, 100);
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