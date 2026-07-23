"use client";
import { useEffect, useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { 
  Menu, X, MessageSquare, Users, Bell, BookOpen, 
  BarChart3, LogOut} from "lucide-react";
import "@/css/header.css";
import { setChoixA, setChoixD } from "@/lib/save";

export default function Header() {
  const router = useRouter();
  const [niveaux, setNiveaux] = useState([]);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [menuPosition, setMenuPosition] = useState({ x: 20, y: 20 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const menuButtonRef = useRef(null);

  // Récupération des niveaux
  const fetchNiveaux = async () => {
    try {
      const res = await fetch("/api/niveaux");
      const data = await res.json();
      setNiveaux(data);
    } catch (err) {
      console.error("Erreur chargement niveaux:", err);
    }
  };

  useEffect(() => {
    fetchNiveaux();
    
    // Position initiale depuis le localStorage si disponible
    const savedPosition = localStorage.getItem('menuPosition');
    if (savedPosition) {
      setMenuPosition(JSON.parse(savedPosition));
    }
  }, []);

  // Sauvegarder la position quand elle change
  useEffect(() => {
    if (menuPosition.x !== 20 || menuPosition.y !== 20) {
      localStorage.setItem('menuPosition', JSON.stringify(menuPosition));
    }
  }, [menuPosition]);

  // Navigation
  const navigate = (path) => (e) => {
    e.preventDefault();
    setIsMenuOpen(false);
    setActiveDropdown(null);
    router.push(path);
  };

  const logOut = (e) => {
    e.preventDefault();
    localStorage.clear();
    router.push("/login");
  };

  // Handlers pour les select
  const handleDiscuChange = (e) => {
    const selected = e.target.value;
    if (!selected) return;
    setChoixD(selected);
    console.log("Valeur sélectionnée:", selected);
    setIsMenuOpen(false);
    setActiveDropdown(null);
    router.push("/Admin/discussion");
  };

  const handleAnnonceChange = (e) => {
    const selected = e.target.value;
    if (!selected) return;
    setChoixA(selected);
    console.log("Valeur sélectionnée:", selected);
    setIsMenuOpen(false);
    setActiveDropdown(null);
    router.push("/Admin/Annonce");
  };

  const toggleDropdown = (dropdownName) => {
    setActiveDropdown(activeDropdown === dropdownName ? null : dropdownName);
  };

  // Gestion du drag and drop - version améliorée avec support tactile
  const handleStartDrag = useCallback((clientX, clientY) => {
    setIsDragging(true);
    setDragStart({
      x: clientX - menuPosition.x,
      y: clientY - menuPosition.y
    });
  }, [menuPosition]);

  const handleMouseDown = (e) => {
    e.preventDefault();
    handleStartDrag(e.clientX, e.clientY);
  };

  const handleTouchStart = (e) => {
    e.preventDefault();
    const touch = e.touches[0];
    handleStartDrag(touch.clientX, touch.clientY);
  };

  const handleDrag = useCallback((clientX, clientY) => {
    if (!isDragging) return;
    
    const newX = clientX - dragStart.x;
    const newY = clientY - dragStart.y;
    
    // Limiter la position aux bords de l'écran
    const maxX = window.innerWidth - 60;
    const maxY = window.innerHeight - 60;
    
    setMenuPosition({
      x: Math.max(0, Math.min(newX, maxX)),
      y: Math.max(0, Math.min(newY, maxY))
    });
  }, [isDragging, dragStart]);

  const handleMouseMove = useCallback((e) => {
    handleDrag(e.clientX, e.clientY);
  }, [handleDrag]);

  const handleTouchMove = useCallback((e) => {
    const touch = e.touches[0];
    handleDrag(touch.clientX, touch.clientY);
  }, [handleDrag]);

  const handleEndDrag = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Ajouter les écouteurs d'événements pour le drag
  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleEndDrag);
      document.addEventListener('touchmove', handleTouchMove);
      document.addEventListener('touchend', handleEndDrag);
      document.body.style.cursor = 'grabbing';
      document.body.style.userSelect = 'none';
      document.body.style.touchAction = 'none';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleEndDrag);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleEndDrag);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      document.body.style.touchAction = '';
    };
  }, [isDragging, handleMouseMove, handleTouchMove, handleEndDrag]);

  // Calculer les positions des boutons circulaires
  const getCircularPosition = (index, totalItems, radius = 120) => {
    const angle = (index * (2 * Math.PI)) / totalItems - Math.PI / 2;
    return {
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius
    };
  };

  const menuItems = [
    { 
      id: 'discussion', 
      icon: MessageSquare, 
      label: 'Discussion', 
      action: () => toggleDropdown('discussion'),
      color: 'var(--blue)'
    },
    { 
      id: 'gestion', 
      icon: Users, 
      label: 'Gestion', 
      action: () => toggleDropdown('gestion'),
      color: 'var(--success)'
    },
    { 
      id: 'annonce', 
      icon: Bell, 
      label: 'Annonce', 
      action: () => toggleDropdown('annonce'),
      color: 'var(--warning)'
    },
    { 
      id: 'matieres', 
      icon: BookOpen, 
      label: 'Matières', 
      action: navigate('/Admin/GestionMatieres'),
      color: 'var(--info)'
    },
    { 
      id: 'stats', 
      icon: BarChart3, 
      label: 'Stats', 
      action: navigate('/Admin/statistique'),
      color: 'var(--purple)'
    },
    { 
      id: 'logout', 
      icon: LogOut, 
      label: 'Déconnexion', 
      action: logOut,
      color: 'var(--danger)'
    }
  ];

  return (
    <>
      {/* Bouton menu déplaçable */}
      <button 
        ref={menuButtonRef}
        id="floatingMenuButton"
        className={`floating-menu-button ${isMenuOpen ? 'active' : ''} ${isDragging ? 'dragging' : ''}`}
        style={{
          left: `${menuPosition.x}px`,
          top: `${menuPosition.y}px`,
          transform: isDragging ? 'scale(1.1)' : 'scale(1)'
        }}
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
        onClick={() => !isDragging && setIsMenuOpen(!isMenuOpen)}
        aria-label="Menu principal"
      >
        {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Overlay pour fermer le menu en cliquant à côté */}
      {isMenuOpen && (
        <div 
          className="menu-overlay"
          onClick={() => {
            setIsMenuOpen(false);
            setActiveDropdown(null);
          }}
        ></div>
      )}

      {/* Menu circulaire */}
      {isMenuOpen && (
        <div 
          className="circular-menu"
          style={{
            left: `${menuPosition.x}px`,
            top: `${menuPosition.y}px`
          }}
        >
          {menuItems.map((item, index) => {
            const position = getCircularPosition(index, menuItems.length);
            const IconComponent = item.icon;
            
            return (
              <button
                key={item.id}
                className="circular-menu-item"
                style={{
                  '--x': `${position.x}px`,
                  '--y': `${position.y}px`,
                  backgroundColor: item.color,
                  animationDelay: `${index * 0.05}s`
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  item.action(e);
                }}
                aria-label={item.label}
              >
                <IconComponent size={20} />
                <span className="tooltip">{item.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Dropdowns modaux */}
      {activeDropdown && (
        <div className="dropdown-modal-overlay">
          <div className="dropdown-modal">
            <div className="dropdown-modal-header">
              <h3>
                {activeDropdown === 'discussion' && 'Discussion'}
                {activeDropdown === 'gestion' && 'Gestion'}
                {activeDropdown === 'annonce' && 'Annonce'}
              </h3>
              <button 
                className="close-dropdown"
                onClick={() => setActiveDropdown(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="dropdown-modal-content">
              {activeDropdown === 'discussion' && (
                <>
                  <label>Choisir un groupe de discussion:</label>
                  <select 
                    onChange={handleDiscuChange}
                    className="modal-select"
                    defaultValue=""
                  >
                    <option value="" disabled>Choisir un groupe</option>
                    <option value="Admin">Administrateurs</option>
                    <option value="Prof">Enseignants</option>
                    {niveaux.map((n) => (
                      <option key={n.nom_niveau} value={n.nom_niveau}>
                        {n.nom_niveau}
                      </option>
                    ))}
                  </select>
                </>
              )}

              {activeDropdown === 'gestion' && (
                <div className="modal-buttons-grid">
                  <button 
                    onClick={navigate("/Admin/GestionUtilisateurs")}
                    className="modal-button"
                  >
                    <Users size={18} />
                    Utilisateurs
                  </button>
                  <button 
                    onClick={navigate("/Admin/GestionCours")}
                    className="modal-button"
                  >
                    <BookOpen size={18} />
                    Cours
                  </button>
                  <button 
                    onClick={navigate("/Admin/Attente")}
                    className="modal-button"
                  >
                    <Bell size={18} />
                    En attente
                  </button>
                </div>
              )}

              {activeDropdown === 'annonce' && (
                <>
                  <label>Choisir un groupe pour annonce:</label>
                  <select 
                    onChange={handleAnnonceChange}
                    className="modal-select"
                    defaultValue=""
                  >
                    <option value="" disabled>Choisir un groupe</option>
                    <option value="Prof">Enseignants</option>
                    <option value="Etudiant">Étudiants</option>
                  </select>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}