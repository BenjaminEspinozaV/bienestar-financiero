import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';

function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  return (
    <header className="header">
      <div className="container header-inner">
        
        <a href="/" className="logo">
          <div className="logo-icon">$</div>
          Pulso.
        </a>

        <nav className={`nav-links ${isMenuOpen ? 'open' : ''}`}>
          <NavLink to="/" end>Inicio</NavLink>

          <NavLink to="/private-sector">
            Sector Privado
          </NavLink>

          <NavLink to="/ica">
            Dashboards ICA
          </NavLink>

          <NavLink to="/methodology">
            Metodología
          </NavLink>

          <NavLink to="/publications">
            Publicaciones
          </NavLink>

          <NavLink to="/about">
            Sobre
          </NavLink>
        </nav>

        <div className="header-actions">
          <button className="nav-profile">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </button>

          <button className="mobile-menu-btn" onClick={toggleMenu} aria-label="Abrir menú">
            {isMenuOpen ? (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            )}
          </button>
        </div>

      </div>
    </header>
  );
}

export default Header;