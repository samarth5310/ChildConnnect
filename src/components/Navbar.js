import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { supabase } from '../supabase/client';

const Navbar = () => {
  const [session, setSession] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const linkClasses = ({ isActive }) =>
    `text-light-pink hover:text-pink transition-all duration-300 ease-in-out transform hover:scale-105 ${isActive ? 'text-lg font-semibold' : ''}`;

  return (
    <nav className="navbar-blur p-4 fixed w-full z-50 top-0 left-0 right-0">
      <div className="container mx-auto flex justify-between items-center">
        <NavLink to="/" className="flex items-center gap-2 transition-all duration-300 ease-in-out transform hover:scale-105 navbar-logo-glow">
          <img 
            src="/logo.png" 
            alt="ChildConnect Logo" 
            className="h-10 w-auto object-contain navbar-logo-image"
            onError={(e) => {
              // Fallback to text if image not found
              e.target.style.display = 'none';
              const textSpan = e.target.parentElement.querySelector('.navbar-logo-text');
              if (textSpan) textSpan.style.display = 'block';
            }}
          />
          <span className="text-light-pink text-2xl font-bold navbar-logo-text" style={{ display: 'none' }}>ChildConnect</span>
        </NavLink>
        <ul className="flex space-x-4">
          <li><NavLink to="/" className={linkClasses}>Home</NavLink></li>
          <li><NavLink to="/report-missing" className={linkClasses}>Report Missing</NavLink></li>
          <li><NavLink to="/report-found" className={linkClasses}>Report Found</NavLink></li>
          <li><NavLink to="/gallery" className={linkClasses}>Gallery</NavLink></li>
          <li><NavLink to="/success-stories" className={linkClasses}>Success Stories</NavLink></li>
          <li><NavLink to="/emergency-contacts" className={linkClasses}>Emergency</NavLink></li>
          <li><NavLink to="/about" className={linkClasses}>About</NavLink></li>
          {session && <li><NavLink to="/dashboard" className={linkClasses}>Dashboard</NavLink></li>}
          <li>
            {session ? (
              <button onClick={handleLogout} className="text-light-pink hover:text-pink transition-all duration-300 ease-in-out transform hover:scale-105">Logout</button>
            ) : (
              <NavLink to="/login" className={linkClasses}>Login</NavLink>
            )}
          </li>
        </ul>
      </div>
    </nav>
  );
};

export default Navbar;
