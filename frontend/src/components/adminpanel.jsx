import React, { useState, useEffect, useCallback } from 'react';
import { Shield, Users, Briefcase, FileText, Building2, Trash2, RefreshCw, LogOut, Search, ArrowLeft, Lock } from 'lucide-react';
import { auth, googleProvider, signInWithPopup, signOut } from '../firebase';

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5001').replace(/\/$/, '');

export default function AdminPanel({ authUser, onExitAdmin, showToast }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [deniedError, setDeniedError] = useState('');
  const [activeCollection, setActiveCollection] = useState('jobs');
  const [searchTerm, setSearchTerm] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const fetchAdminData = useCallback(async () => {
    if (!auth?.currentUser) return;
    setLoading(true);
    setDeniedError('');
    try {
      const token = await auth.currentUser.getIdToken();
      const res = await fetch(`${API_BASE}/api/admin/overview`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Admin access denied.');
      setData(json);
    } catch (err) {
      setDeniedError(err.message);
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authUser) fetchAdminData();
    else { setData(null); setDeniedError(''); }
  }, [authUser, fetchAdminData]);

  const handleGoogleLogin = async () => {
    setAuthBusy(true);
    setDeniedError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setDeniedError(err.message);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleDeleteRecord = async (collection, id, label) => {
    if (!window.confirm(`Permanently delete "${label}" from ${collection}?`)) return;
    try {
      const token = await auth.currentUser.getIdToken();
      const res = await fetch(`${API_BASE}/api/admin/${collection}/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Delete failed.');
      showToast?.(`Deleted from ${collection}`);
      fetchAdminData();
    } catch (err) {
      showToast?.(err.message, 'error');
    }
  };

  const handleToggleRole = async (uid, currentRole) => {
    const nextRole = currentRole === 'company' ? 'candidate' : 'company';
    try {
      const token = await auth.currentUser.getIdToken();
      const res = await fetch(`${API_BASE}/api/admin/users/${uid}/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ role: nextRole }),
      });
      if (!res.ok) throw new Error('Failed to update role.');
      showToast?.(`User role updated to ${nextRole}`);
      fetchAdminData();
    } catch (err) {
      showToast?.(err.message, 'error');
    }
  };
  if (!authUser || deniedError) {
    return (
      <div className="admin-login-wrap">
        <div className="admin-login-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <div style={{ background: '#2563eb', padding: 10, borderRadius: 10 }}>
              <Shield size={24} color="#fff" />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 20 }}>NextRole Admin Portal</h2>
              <p style={{ margin: 0, fontSize: 13, color: '#94a3b8' }}>Authorized Administrators Only</p>
            </div>
          </div>

          {deniedError && (
            <div style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid #ef4444', color: '#fca5a5', padding: 12, borderRadius: 8, fontSize: 13, marginBottom: 16 }}>
              <Lock size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              {deniedError}
              {authUser && (
                <div style={{ marginTop: 8 }}>
                  <button
                    type="button"
                    onClick={() => signOut(auth)}
                    className="btn btn-primary"
                    style={{ background: '#ef4444', fontSize: 12 }}
                  >
                    Sign out ({authUser.email})
                  </button>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={authBusy}
            className="btn btn-primary"
            style={{ width: '100%', marginBottom: 16 }}
          >
            {authBusy ? 'Verifying...' : 'Sign in with Admin Google Account'}
          </button>

          <form onSubmit={(e) => { e.preventDefault(); handleGoogleLogin(); }} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input type="email" placeholder="Admin Email" value={email} onChange={(e) => setEmail(e.target.value)} required className="admin-input" />
            <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required className="admin-input" />
            <button type="submit" disabled={authBusy} className="btn btn-secondary">Sign in with Email</button>
          </form>

          <button
            type="button"
            onClick={onExitAdmin}
            style={{ marginTop: 20, background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}
          >
            <ArrowLeft size={14} /> Back to Job Portal
          </button>
        </div>
      </div>
    );
  }

  const records = data?.[activeCollection] || [];
  const filtered = records.filter((item) => JSON.stringify(item).toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Shield size={22} color="#38bdf8" />
          <strong>NextRole Admin Console</strong>
          <span style={{ fontSize: 12, background: '#1e293b', padding: '3px 8px', borderRadius: 6, color: '#94a3b8' }}>
            {authUser.email}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" onClick={fetchAdminData} className="btn btn-secondary">
            <RefreshCw size={14} /> Refresh DB
          </button>
          <button type="button" onClick={onExitAdmin} className="btn btn-secondary">
            <ArrowLeft size={14} /> Portal
          </button>
          <button type="button" onClick={() => signOut(auth)} className="btn btn-primary" style={{ background: '#dc2626' }}>
            <LogOut size={14} /> Sign Out
          </button>
        </div>
      </header>
      <div className="container" style={{ padding: '24px 16px' }}>
        {data?.stats && (
          <div className="admin-stats">
            <StatCard icon={<Users size={20} color="#2563eb" />} label="Total Users" value={data.stats.totalUsers} />
            <StatCard icon={<Building2 size={20} color="#059669" />} label="Companies" value={data.stats.totalCompanies} />
            <StatCard icon={<Briefcase size={20} color="#7c3aed" />} label="Active Jobs" value={data.stats.totalJobs} />
            <StatCard icon={<FileText size={20} color="#ea580c" />} label="Applications" value={data.stats.totalApplications} />
          </div>
        )}

        <div className="admin-panel-box">
          <div className="admin-toolbar">
            <div style={{ display: 'flex', gap: 8 }}>
              {['jobs', 'users', 'applications'].map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => setActiveCollection(col)}
                  className={activeCollection === col ? 'btn btn-primary' : 'btn btn-secondary'}
                  style={{ textTransform: 'capitalize' }}
                >
                  {col} ({data?.[col]?.length || 0})
                </button>
              ))}
            </div>
            <div style={{ position: 'relative', minWidth: 260 }}>
              <Search size={15} style={{ position: 'absolute', left: 10, top: 11, color: '#64748b' }} />
              <input
                type="text"
                placeholder={`Search ${activeCollection}...`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ width: '100%', padding: '8px 12px 8px 32px', borderRadius: 8, border: '1px solid #cbd5e1' }}
              />
            </div>
          </div>

          {loading ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>Loading Firestore database...</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <div className="admin-grid-row" style={{ background: '#f8fafc', fontWeight: 700, color: '#475569' }}>
                <div>Document ID</div><div>Primary Details</div><div>Raw Firestore Fields</div><div>Actions</div>
              </div>
              {filtered.map((item) => (
                <div key={item.id} className="admin-grid-row">
                  <div style={{ fontFamily: 'monospace', fontSize: 12, wordBreak: 'break-all' }}>{item.id}</div>
                  <div>
                    {activeCollection === 'jobs' && <><strong>{item.title}</strong><div style={{ color: '#64748b', fontSize: 12 }}>{item.company} • {item.location}</div></>}
                    {activeCollection === 'users' && <><strong>{item.fullName || item.companyName || 'Unnamed'}</strong><div style={{ color: '#64748b', fontSize: 12 }}>{item.email} ({item.role || 'candidate'})</div></>}
                    {activeCollection === 'applications' && <><strong>{item.fullName}</strong> → {item.jobTitle}<div style={{ color: '#64748b', fontSize: 12 }}>{item.company} • {item.status}</div></>}
                  </div>
                  <pre className="admin-json">{JSON.stringify(item, null, 2)}</pre>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {activeCollection === 'users' && (
                      <button type="button" onClick={() => handleToggleRole(item.id, item.role)} className="btn btn-secondary" style={{ fontSize: 12 }}>
                        Switch Role
                      </button>
                    )}
                    <button type="button" onClick={() => handleDeleteRecord(activeCollection, item.id, item.title || item.fullName || item.id)} className="btn btn-primary" style={{ background: '#dc2626', fontSize: 12 }}>
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </div>
              ))}
              {filtered.length === 0 && (
                <div style={{ padding: 24, textAlign: 'center', color: '#94a3b8' }}>No records found in {activeCollection}.</div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value }) {
  return (
    <div className="admin-stat-card">
      <div style={{ background: '#f1f5f9', padding: 10, borderRadius: 10 }}>{icon}</div>
      <div>
        <div style={{ fontSize: 12, color: '#64748b' }}>{label}</div>
        <div style={{ fontSize: 22, fontWeight: 700 }}>{value}</div>
      </div>
    </div>
  );
}
