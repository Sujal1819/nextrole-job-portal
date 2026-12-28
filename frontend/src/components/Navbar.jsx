import React, { useState, useRef, useEffect } from 'react';
import {
  Briefcase,
  Building2,
  Bookmark,
  CheckCircle2,
  Plus,
  Menu,
  X,
  Database,
  LogIn,
  User,
  LogOut,
  LayoutDashboard,
  Shield,
} from 'lucide-react';


/**
 * Sticky top navigation bar with Sign In (Google / Phone OTP),
 * User Profile menu, and Enrolled Company Hub tab.
 */
export default function Navbar({
  activeTab,
  onTabChange,
  savedCount,
  appliedCount,
  apiOnline,
  authUser,
  profile,
  onOpenAuth,
  onSignOut,
  onOpenPostJob,

  
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const navItems = [
    { id: 'jobs', label: 'Find Jobs', icon: Briefcase },
    { id: 'companies', label: 'Companies', icon: Building2 },
    { id: 'applied', label: 'Applied', icon: CheckCircle2, count: appliedCount },
    { id: 'saved', label: 'Saved', icon: Bookmark, count: savedCount },
  ];

  if (authUser) {
    navItems.push({
      id: 'company-hub',
      label: 'Company Hub',
      icon: LayoutDashboard,
    });
  }

    if (authUser?.email?.toLowerCase() === 'mranimator1819@gmail.com') {
    navItems.push({
      id: 'admin',
      label: 'Admin',
      icon: Shield,
    });
  }


  const handleSelect = (id) => {
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
    if (id === 'admin') {
      window.location.hash = '#admin';
      return;
    }
    onTabChange(id);
  };


  const displayName =
    profile?.fullName || authUser?.name || authUser?.phoneNumber || authUser?.email || 'Account';
  const initials = displayName
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const statusMeta = apiOnline
    ? null
    : { label: 'API Offline', className: 'status-pill status-offline' };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <button className="brand" onClick={() => handleSelect('jobs')} type="button">
          <span className="brand-mark">
            <Briefcase size={18} strokeWidth={2.4} />
          </span>
          <span className="brand-text">
            Next<span className="brand-accent">Role</span>
          </span>
        </button>

        <nav className="nav-links" aria-label="Main navigation">
          {navItems.map(({ id, label, icon: Icon, count }) => (
            <button
              key={id}
              type="button"
              onClick={() => handleSelect(id)}
              className={`nav-link ${activeTab === id ? 'active' : ''}`}
            >
              <Icon size={16} />
              <span>{label}</span>
              {count > 0 && <span className="nav-badge">{count}</span>}
            </button>
          ))}
        </nav>

        <div className="nav-actions">
          {statusMeta && (
            <span className={statusMeta.className} title="Backend API unreachable">
              <Database size={12} />
              <span>{statusMeta.label}</span>
            </span>
          )}

          <button type="button" className="btn btn-primary btn-sm" onClick={onOpenPostJob}>
            <Plus size={15} />
            <span>Post a Job</span>
          </button>

          {authUser ? (
            <div className="profile-menu-wrap" ref={menuRef}>
              <button
                type="button"
                className="avatar-btn"
                onClick={() => setProfileMenuOpen((p) => !p)}
                aria-label="Account menu"
              >
                {profile?.photoURL ? (
                  <img src={profile.photoURL} alt={displayName} />
                ) : (
                  <span>{initials}</span>
                )}
              </button>

              {profileMenuOpen && (
                <div className="profile-dropdown">
                  <div className="dropdown-user-info">
                    <strong>{displayName}</strong>
                    <span>
                      {profile?.role === 'company' && profile?.companyName
                        ? profile.companyName
                        : authUser.email || authUser.phoneNumber}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={() => handleSelect('profile')}
                  >
                    <User size={15} />
                    My Profile
                  </button>
                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={() => handleSelect('company-hub')}
                  >
                    <LayoutDashboard size={15} />
                    Company Hub
                  </button>
                  <button
                    type="button"
                    className="dropdown-item danger"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onSignOut();
                    }}
                  >
                    <LogOut size={15} />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenAuth}>
              <LogIn size={15} />
              <span>Sign In</span>
            </button>
          )}

          <button
            type="button"
            className="mobile-menu-btn"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="mobile-nav">
          {navItems.map(({ id, label, icon: Icon, count }) => (
            <button
              key={id}
              type="button"
              onClick={() => handleSelect(id)}
              className={`mobile-nav-link ${activeTab === id ? 'active' : ''}`}
            >
              <Icon size={18} />
              <span>{label}</span>
              {count > 0 && <span className="nav-badge">{count}</span>}
            </button>
          ))}
          {authUser && (
            <button
              type="button"
              onClick={() => handleSelect('profile')}
              className={`mobile-nav-link ${activeTab === 'profile' ? 'active' : ''}`}
            >
              <User size={18} />
              <span>My Profile</span>
            </button>
          )}

          <div className="mobile-nav-footer">
            {statusMeta && (
              <span className={statusMeta.className}>
                <Database size={12} />
                <span>{statusMeta.label}</span>
              </span>
            )}
            {authUser ? (
              <button
                type="button"
                className="btn btn-secondary btn-block"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSignOut();
                }}
              >
                <LogOut size={16} />
                <span>Sign Out ({displayName})</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-secondary btn-block"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth();
                }}
              >
                <LogIn size={16} />
                <span>Sign In (Google / Phone)</span>
              </button>
            )}
            <button
              type="button"
              className="btn btn-primary btn-block"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenPostJob();
              }}
            >
              <Plus size={16} />
              <span>Post a Job</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
