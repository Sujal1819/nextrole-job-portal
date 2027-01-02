import React, { useState, useEffect, useCallback } from 'react';
import {
  Shield,
  Users,
  Briefcase,
  FileText,
  Building2,
  Trash2,
  RefreshCw,
  LogOut,
  Search,
  ArrowLeft,
  Lock,
  CheckCircle2,
  XCircle,
  BadgeCheck,
  CloudDownload,
  Clock,
  Sparkles,
} from 'lucide-react';
import { auth, googleProvider, signInWithPopup, signOut } from '../firebase';
import {
  fetchAdminOverview,
  adminApproveJob,
  adminVerifyJob,
  adminSyncLiveJobs,
  adminPurgeDemoJobs,
  adminUpdateUserRole,
  adminVerifyCompany,
  adminDeleteRecord,
} from '../api/client';
import { formatRelativeTime } from '../utils/formatters';

export default function AdminPanel({ authUser, onExitAdmin, showToast }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [purging, setPurging] = useState(false);
  const [deniedError, setDeniedError] = useState('');
  const [activeCollection, setActiveCollection] = useState('pending');
  const [searchTerm, setSearchTerm] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const fetchAdminData = useCallback(async () => {
    if (!auth?.currentUser) return;
    setLoading(true);
    setDeniedError('');
    try {
      const json = await fetchAdminOverview();
      setData(json);
    } catch (err) {
      setDeniedError(err.message || 'Admin access denied.');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authUser) fetchAdminData();
    else {
      setData(null);
      setDeniedError('');
    }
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

  const handleSyncNow = async () => {
    setSyncing(true);
    try {
      const res = await adminSyncLiveJobs();
      showToast?.(res.message || 'Live jobs synced!');
      await fetchAdminData();
    } catch (err) {
      showToast?.(err.message || 'Sync failed.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handlePurgeDemo = async () => {
    if (!window.confirm('Delete all legacy seeded demo jobs (job-001 through job-012) from Firestore?')) {
      return;
    }
    setPurging(true);
    try {
      const res = await adminPurgeDemoJobs();
      showToast?.(res.message || 'Removed demo jobs.');
      await fetchAdminData();
    } catch (err) {
      showToast?.(err.message || 'Purge failed.', 'error');
    } finally {
      setPurging(false);
    }
  };

  const handleApproveJob = async (id, status) => {
    try {
      await adminApproveJob(id, status);
      showToast?.(status === 'approved' ? 'Job approved & published!' : 'Job rejected.');
      await fetchAdminData();
    } catch (err) {
      showToast?.(err.message, 'error');
    }
  };

  const handleVerifyJob = async (id, current) => {
    try {
      await adminVerifyJob(id, !current);
      showToast?.(!current ? 'Verified badge granted!' : 'Verified badge removed.');
      await fetchAdminData();
    } catch (err) {
      showToast?.(err.message, 'error');
    }
  };

  const handleDeleteRecord = async (collection, id, label) => {
    if (!window.confirm(`Permanently delete "${label}" from ${collection}?`)) return;
    try {
      await adminDeleteRecord(collection, id);
      showToast?.(`Deleted from ${collection}.`);
      await fetchAdminData();
    } catch (err) {
      showToast?.(err.message, 'error');
    }
  };

  const handleToggleRole = async (uid, currentRole) => {
    const nextRole = currentRole === 'company' ? 'candidate' : 'company';
    try {
      await adminUpdateUserRole(uid, nextRole);
      showToast?.(`User role updated to ${nextRole}.`);
      await fetchAdminData();
    } catch (err) {
      showToast?.(err.message, 'error');
    }
  };

  const handleVerifyCompany = async (uid, current) => {
    try {
      await adminVerifyCompany(uid, !current);
      showToast?.(!current ? 'Company verified!' : 'Company verification removed.');
      await fetchAdminData();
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
              <p style={{ margin: 0, fontSize: 13, color: '#94a3b8' }}>
                Verified Administrators Only
              </p>
            </div>
          </div>

          {deniedError && (
            <div
              style={{
                background: 'rgba(239,68,68,0.15)',
                border: '1px solid #ef4444',
                color: '#fca5a5',
                padding: 12,
                borderRadius: 8,
                fontSize: 13,
                marginBottom: 16,
              }}
            >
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
            style={{ width: '100%', marginBottom: 12 }}
          >
            {authBusy ? 'Verifying...' : 'Sign in with Verified Admin Google Account'}
          </button>

          <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 4, textAlign: 'center' }}>
            Only verified accounts configured in <code>ADMIN_EMAILS</code> can access this console.
          </p>

          <button
            type="button"
            onClick={onExitAdmin}
            style={{
              marginTop: 20,
              background: 'none',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 13,
            }}
          >
            <ArrowLeft size={14} /> Back to Job Portal
          </button>
        </div>
      </div>
    );
  }

  const listMap = {
    pending: data?.pendingJobs || [],
    jobs: data?.jobs || [],
    users: data?.users || [],
    applications: data?.applications || [],
  };
  const targetCollection = activeCollection === 'pending' ? 'jobs' : activeCollection;
  const records = listMap[activeCollection] || [];
  const filtered = records.filter((item) =>
    JSON.stringify(item).toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <Shield size={22} color="#38bdf8" />
          <strong>NextRole Admin Console</strong>
          <span
            style={{
              fontSize: 12,
              background: '#1e293b',
              padding: '3px 8px',
              borderRadius: 6,
              color: '#94a3b8',
            }}
          >
            {authUser.email}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleSyncNow}
            disabled={syncing}
            className="btn btn-primary btn-sm"
          >
            <CloudDownload size={14} />
            {syncing ? 'Syncing...' : 'Sync Real Jobs'}
          </button>
          <button
            type="button"
            onClick={handlePurgeDemo}
            disabled={purging}
            className="btn btn-secondary btn-sm"
          >
            <Sparkles size={14} />
            {purging ? 'Cleaning...' : 'Purge Demo Jobs'}
          </button>
          <button type="button" onClick={fetchAdminData} className="btn btn-secondary btn-sm">
            <RefreshCw size={14} /> Refresh
          </button>
          <button type="button" onClick={onExitAdmin} className="btn btn-secondary btn-sm">
            <ArrowLeft size={14} /> Portal
          </button>
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="btn btn-primary btn-sm"
            style={{ background: '#dc2626' }}
          >
            <LogOut size={14} /> Sign Out
          </button>
        </div>
      </header>

      <div className="container" style={{ padding: '24px 16px' }}>
        {data?.liveSync && (
          <div className="info-banner" style={{ marginBottom: 16 }}>
            <Clock size={15} />
            <span>
              <strong>Live Job Feed Sync:</strong>{' '}
              {data.liveSync.lastSyncedAt
                ? `Last synced ${formatRelativeTime(data.liveSync.lastSyncedAt)} (${data.liveSync.lastSyncedCount || 0} jobs • Remotive: ${data.liveSync.sources?.remotive || 0}, Arbeitnow: ${data.liveSync.sources?.arbeitnow || 0})`
                : 'Not synced yet. Click "Sync Real Jobs" to pull live company listings.'}
            </span>
          </div>
        )}

        {data?.stats && (
          <div className="admin-stats">
            <StatCard
              icon={<Clock size={20} color="#d97706" />}
              label="Pending Approvals"
              value={data.stats.pendingJobs || 0}
            />
            <StatCard
              icon={<Briefcase size={20} color="#7c3aed" />}
              label="Total Jobs"
              value={data.stats.totalJobs}
            />
            <StatCard
              icon={<Building2 size={20} color="#059669" />}
              label="Live API Jobs"
              value={data.stats.externalJobs || 0}
            />
            <StatCard
              icon={<Users size={20} color="#2563eb" />}
              label="Users"
              value={data.stats.totalUsers}
            />
            <StatCard
              icon={<FileText size={20} color="#ea580c" />}
              label="Applications"
              value={data.stats.totalApplications}
            />
          </div>
        )}

        <div className="admin-panel-box">
          <div className="admin-toolbar">
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {[
                { id: 'pending', label: `Pending (${data?.pendingJobs?.length || 0})` },
                { id: 'jobs', label: `All Jobs (${data?.jobs?.length || 0})` },
                { id: 'users', label: `Users (${data?.users?.length || 0})` },
                { id: 'applications', label: `Applications (${data?.applications?.length || 0})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveCollection(tab.id)}
                  className={
                    activeCollection === tab.id ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'
                  }
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div style={{ position: 'relative', minWidth: 240 }}>
              <Search size={15} style={{ position: 'absolute', left: 10, top: 10, color: '#64748b' }} />
              <input
                type="text"
                placeholder={`Search ${activeCollection}...`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px 8px 32px',
                  borderRadius: 8,
                  border: '1px solid #cbd5e1',
                }}
              />
            </div>
          </div>

          {loading ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>
              Loading Firestore database...
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <div
                className="admin-grid-row"
                style={{ background: '#f8fafc', fontWeight: 700, color: '#475569' }}
              >
                <div>Document ID</div>
                <div>Primary Details</div>
                <div>Metadata</div>
                <div>Actions</div>
              </div>
              {filtered.map((item) => (
                <div key={item.id} className="admin-grid-row">
                  <div style={{ fontFamily: 'monospace', fontSize: 12, wordBreak: 'break-all' }}>
                    {item.id}
                  </div>
                  <div>
                    {(activeCollection === 'jobs' || activeCollection === 'pending') && (
                      <>
                        <strong>{item.title}</strong>
                        <div style={{ color: '#64748b', fontSize: 12 }}>
                          {item.company} • {item.location} • {item.sourceLabel || item.source || 'employer'}
                        </div>
                        <div style={{ fontSize: 11, marginTop: 4, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <span className="badge badge-type">
                            {item.approvalStatus || 'approved'}
                          </span>
                          {item.verified && <span className="badge badge-applied">Verified</span>}
                          {item.externalApplyUrl && (
                            <span className="badge badge-enrolled">External Feed</span>
                          )}
                        </div>
                      </>
                    )}
                    {activeCollection === 'users' && (
                      <>
                        <strong>{item.fullName || item.companyName || 'Unnamed'}</strong>
                        <div style={{ color: '#64748b', fontSize: 12 }}>
                          {item.email || item.phone} ({item.role || 'candidate'})
                        </div>
                        {item.companyVerified && (
                          <span className="badge badge-applied" style={{ marginTop: 4 }}>
                            Verified Company
                          </span>
                        )}
                      </>
                    )}
                    {activeCollection === 'applications' && (
                      <>
                        <strong>{item.fullName}</strong> → {item.jobTitle}
                        <div style={{ color: '#64748b', fontSize: 12 }}>
                          {item.company} • {item.status}
                        </div>
                      </>
                    )}
                  </div>
                  <pre className="admin-json">{JSON.stringify(item, null, 2)}</pre>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {(activeCollection === 'pending' || activeCollection === 'jobs') && (
                      <>
                        {item.approvalStatus !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => handleApproveJob(item.id, 'approved')}
                            className="btn btn-primary btn-sm"
                            style={{ background: '#059669' }}
                          >
                            <CheckCircle2 size={13} /> Approve
                          </button>
                        )}
                        {item.approvalStatus === 'pending' && (
                          <button
                            type="button"
                            onClick={() => handleApproveJob(item.id, 'rejected')}
                            className="btn btn-secondary btn-sm"
                          >
                            <XCircle size={13} /> Reject
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleVerifyJob(item.id, item.verified)}
                          className="btn btn-secondary btn-sm"
                        >
                          <BadgeCheck size={13} /> {item.verified ? 'Unverify' : 'Verify'}
                        </button>
                      </>
                    )}
                    {activeCollection === 'users' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleToggleRole(item.id, item.role)}
                          className="btn btn-secondary btn-sm"
                        >
                          Switch Role
                        </button>
                        {item.role === 'company' && (
                          <button
                            type="button"
                            onClick={() => handleVerifyCompany(item.id, item.companyVerified)}
                            className="btn btn-secondary btn-sm"
                          >
                            <BadgeCheck size={13} />{' '}
                            {item.companyVerified ? 'Unverify Co.' : 'Verify Co.'}
                          </button>
                        )}
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        handleDeleteRecord(
                          targetCollection,
                          item.id,
                          item.title || item.fullName || item.id
                        )
                      }
                      className="btn btn-primary btn-sm"
                      style={{ background: '#dc2626' }}
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </div>
              ))}
              {filtered.length === 0 && (
                <div style={{ padding: 24, textAlign: 'center', color: '#94a3b8' }}>
                  No records found in {activeCollection}.
                </div>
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
