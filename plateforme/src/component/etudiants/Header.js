"use client";
import { useEffect, useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Menu,
  X,
  MessageSquare,
  Bell,
  BookOpen,
  LogOut,
} from "lucide-react";
import "@/css/header.css";

export default function Header() {
  const router = useRouter();
  const [niveaux, setNiveaux] = useState("");
  const [id_niveau, setIdNiveau] = useState("");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ x: 20, y: 20 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const menuButtonRef = useRef(null);
  
  useEffect(() => {
    const storedNiveau = localStorage.getItem("niveau");
    const storedIdNiveau = localStorage.getItem("id_niveau");
    setIdNiveau(storedIdNiveau);
    setNiveaux(storedNiveau);

    // Position initiale depuis le localStorage si disponible
    const savedPosition = localStorage.getItem("menuPosition");
    if (savedPosition) {
      setMenuPosition(JSON.parse(savedPosition));
    }
  }, []);

  // Sauvegarder la position quand elle change
  useEffect(() => {
    if (menuPosition.x !== 20 || menuPosition.y !== 20) {
      localStorage.setItem("menuPosition", JSON.stringify(menuPosition));
    }
  }, [menuPosition]);

  // Navigation
  const navigate = (path) => (e) => {
    e.preventDefault();
    localStorage.setItem("id_niveau", id_niveau);
    localStorage.setItem("niveau", niveaux);
    setIsMenuOpen(false);
    router.push(path);
  };

  const logOut = (e) => {
    e.preventDefault();
    localStorage.clear();
    router.push("/login");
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
      y: Math.sin(angle) * radius,
    };
  };

  const menuItems = [
    {
      id: "discussion",
      icon: MessageSquare,
      label: "Discussion",
      action: navigate("/Etudiants/discussion"),
      color: "var(--blue)",
    },
    {
      id: "annonce",
      icon: Bell,
      label: "Annonce",
      action: navigate("/Etudiants/Annonce"),
      color: "var(--warning)",
    },
    {
      id: "cours",
      icon: BookOpen,
      label: "Cours",
      action: navigate("/Etudiants/cours"),
      color: "var(--info)",
    },
    {
      id: "logout",
      icon: LogOut,
      label: "Déconnexion",
      action: logOut,
      color: "var(--danger)",
    },
  ];

  return (
    <>
      {/* Bouton menu déplaçable */}
      <button
        ref={menuButtonRef}
        id="floatingMenuButton"
        className={`floating-menu-button ${isMenuOpen ? "active" : ""} ${
          isDragging ? "dragging" : ""
        }`}
        style={{
          left: `${menuPosition.x}px`,
          top: `${menuPosition.y}px`,
          transform: isDragging ? "scale(1.1)" : "scale(1)",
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
          }}
        ></div>
      )}

      {/* Menu circulaire */}
      {isMenuOpen && (
        <div
          className="circular-menu"
          style={{
            left: `${menuPosition.x}px`,
            top: `${menuPosition.y}px`,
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
                  "--x": `${position.x}px`,
                  "--y": `${position.y}px`,
                  backgroundColor: item.color,
                  animationDelay: `${index * 0.05}s`,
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
    </>
  );
}