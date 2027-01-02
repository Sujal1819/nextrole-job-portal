import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Routes, Route, useNavigate, useLocation, useParams } from 'react-router-dom';
import {
  SearchX,
  RotateCcw,
  Bookmark,
  CheckCircle2,
  AlertCircle,
  Loader2,
  WifiOff,
} from 'lucide-react';
import Navbar from './components/Navbar';
import HeroSearch from './components/HeroSearch';
import JobCard from './components/JobCard';
import JobDetailPage from './components/JobDetailPage';
import ApplyModal from './components/ApplyModal';
import PostJobModal from './components/PostJobModal';
import AuthModal from './components/AuthModal';
import ProfileView from './components/ProfileView';
import CompanyDashboardView from './components/CompanyDashboardView';
import CompaniesView from './components/CompaniesView';
import AppliedView from './components/AppliedView';
import AdminPanel from './components/AdminPanel';
import { auth, isFirebaseAuthConfigured, onAuthStateChanged, signOut } from './firebase';
import {
  setAuthTokenProvider,
  fetchHealth,
  fetchJobs,
  createJob,
  deleteJob,
  fetchProfile,
  saveProfile,
  fetchApplications,
  submitApplication,
  updateApplicationStatus,
  fetchCompanyDashboard,
  fetchCompanies,
} from './api/client';

const DEFAULT_FILTERS = {
  search: '',
  location: '',
  industry: 'All',
  workMode: 'All',
  jobType: 'All',
  experience: 'All',
  salaryMin: 0,
  company: '',
  sort: 'newest',
};

const SAVED_STORAGE_KEY = 'nextrole_saved_job_ids';

function JobDetailRouteWrapper({
  jobs,
  savedIds,
  appliedJobIds,
  canDeleteJob,
  onBack,
  onToggleSave,
  onApplyClick,
  onDeleteJob,
}) {
  const { id } = useParams();
  const decodedId = decodeURIComponent(id || '');
  const job = jobs.find((j) => j.id === decodedId);

  if (!job) {
    return (
      <section className="container page-section">
        <div className="empty-state-card">
          <AlertCircle size={34} />
          <h3>Job listing not found</h3>
          <p>This role may have expired or been removed.</p>
          <button type="button" className="btn btn-primary" onClick={onBack}>
            Back to All Jobs
          </button>
        </div>
      </section>
    );
  }

  return (
    <JobDetailPage
      job={job}
      isSaved={savedIds.includes(job.id)}
      isApplied={appliedJobIds.has(job.id)}
      canDelete={canDeleteJob(job)}
      onBack={onBack}
      onToggleSave={onToggleSave}
      onApplyClick={onApplyClick}
      onDeleteJob={onDeleteJob}
    />
  );
}

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [previousPath, setPreviousPath] = useState('/');

  const [apiOnline, setApiOnline] = useState(true);
  const [apiError, setApiError] = useState('');

  const [authUser, setAuthUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const firebaseUserRef = useRef(null);

  const [jobs, setJobs] = useState([]);
  const [totalJobsCount, setTotalJobsCount] = useState(0);
  const [applications, setApplications] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [companyDashboard, setCompanyDashboard] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [searchDraft, setSearchDraft] = useState('');
  const [locationDraft, setLocationDraft] = useState('');

  const [applyModalJob, setApplyModalJob] = useState(null);
  const [postJobOpen, setPostJobOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [toast, setToast] = useState(null);

  const [savedIds, setSavedIds] = useState(() => {
    try {
      const raw = localStorage.getItem(SAVED_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedIds));
    } catch {
      // ignore storage quota errors
    }
  }, [savedIds]);

 useEffect(() => {
  setAuthTokenProvider(async () => {
    const currentUser = auth?.currentUser || firebaseUserRef.current;
    if (isFirebaseAuthConfigured && currentUser) {
      return currentUser.getIdToken();
    }
    return null;
  });
}, []);

  useEffect(() => {
  if (window.location.hash && window.location.hash.startsWith('#')) {
    const cleanPath = `/${window.location.hash.slice(1).replace(/^\/+/, '')}`;
    window.history.replaceState(null, '', cleanPath);
    navigate(cleanPath, { replace: true });
  }
}, [navigate]);



  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3600);
  }, []);

  const loadAuthedData = useCallback(async () => {
    if (!firebaseUserRef.current) {
      setProfile(null);
      setApplications([]);
      setCompanyDashboard(null);
      return;
    }

    try {
      const [profileRes, appsRes] = await Promise.all([
        fetchProfile(),
        fetchApplications(),
      ]);
      const loadedProfile = profileRes.profile || null;
      setProfile(loadedProfile);
      setApplications(appsRes.applications || []);

      if (Array.isArray(loadedProfile?.savedJobIds)) {
        setSavedIds((prev) => {
          const merged = Array.from(new Set([...prev, ...loadedProfile.savedJobIds]));
          if (merged.length !== loadedProfile.savedJobIds.length) {
            saveProfile({ savedJobIds: merged }).catch(() => {});
          }
          return merged;
        });
      }
    } catch (err) {
      console.error('Failed to load user data:', err.message);
    }
  }, []);

  const loadCompanyHub = useCallback(async () => {
    if (!firebaseUserRef.current) {
      setCompanyDashboard(null);
      return;
    }
    setDashboardLoading(true);
    try {
      const res = await fetchCompanyDashboard();
      setCompanyDashboard(res);
    } catch (err) {
      showToast(err.message || 'Could not load Company Hub.', 'error');
    } finally {
      setDashboardLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (!isFirebaseAuthConfigured || !auth) return undefined;

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      firebaseUserRef.current = firebaseUser;
      if (firebaseUser) {
        setAuthUser({
          uid: firebaseUser.uid,
          name: firebaseUser.displayName || '',
          email: firebaseUser.email || '',
          phoneNumber: firebaseUser.phoneNumber || '',
          picture: firebaseUser.photoURL || '',
          provider: firebaseUser.providerData?.[0]?.providerId || 'firebase',
        });
        await loadAuthedData();
      } else {
        setAuthUser(null);
        setProfile(null);
        setApplications([]);
        setCompanyDashboard(null);
      }
    });
    return () => unsubscribe();
  }, [loadAuthedData]);

  const loadPublicMeta = useCallback(async () => {
    try {
      const [, compRes] = await Promise.all([fetchHealth(), fetchCompanies()]);
      setApiOnline(true);
      setCompanies(compRes.companies || []);
    } catch {
      setApiOnline(false);
    }
  }, []);

  useEffect(() => {
    loadPublicMeta();
  }, [loadPublicMeta]);

  const loadJobs = useCallback(async (activeFilters) => {
    setLoading(true);
    setApiError('');
    try {
      const data = await fetchJobs(activeFilters);
      const list = data.jobs || [];
      setJobs(list);
      setApiOnline(true);

      const isUnfiltered =
        !activeFilters.search &&
        !activeFilters.location &&
        !activeFilters.company &&
        activeFilters.industry === 'All' &&
        activeFilters.workMode === 'All' &&
        activeFilters.jobType === 'All' &&
        activeFilters.experience === 'All' &&
        !activeFilters.salaryMin;
      if (isUnfiltered) setTotalJobsCount(list.length);
    } catch (err) {
      setApiError(err.message || 'Could not reach the backend API.');
      setApiOnline(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadJobs(filters);
  }, [filters, loadJobs]);

  useEffect(() => {
    if (location.pathname === '/company-hub' && authUser) {
      loadCompanyHub();
    }
  }, [location.pathname, authUser, loadCompanyHub]);

  useEffect(() => {
    if (authUser && pendingAction) {
      if (pendingAction.type === 'apply') {
        setApplyModalJob(pendingAction.job);
      } else if (pendingAction.type === 'post') {
        setPostJobOpen(true);
      }
      setPendingAction(null);
    }
  }, [authUser, pendingAction]);

  const appliedJobIds = useMemo(
    () => new Set(applications.map((a) => a.jobId)),
    [applications]
  );

  const isSavedRoute = location.pathname === '/saved';

  const displayedJobs = useMemo(() => {
    const base = isSavedRoute ? jobs.filter((job) => savedIds.includes(job.id)) : [...jobs];
    if (filters.sort === 'salary_desc') {
      base.sort((a, b) => (Number(b.salaryMaxLPA) || 0) - (Number(a.salaryMaxLPA) || 0));
    } else if (filters.sort === 'applicants_asc') {
      base.sort((a, b) => (Number(a.applicants) || 0) - (Number(b.applicants) || 0));
    }
    return base;
  }, [isSavedRoute, jobs, savedIds, filters.sort]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.search) count += 1;
    if (filters.location) count += 1;
    if (filters.industry !== 'All') count += 1;
    if (filters.workMode !== 'All') count += 1;
    if (filters.jobType !== 'All') count += 1;
    if (filters.experience !== 'All') count += 1;
    if (Number(filters.salaryMin) > 0) count += 1;
    if (filters.company) count += 1;
    return count;
  }, [filters]);

  const handleSignOut = async () => {
    if (isFirebaseAuthConfigured && auth) {
      await signOut(auth);
    }
    firebaseUserRef.current = null;
    setAuthUser(null);
    setProfile(null);
    setApplications([]);
    setCompanyDashboard(null);
    if (location.pathname === '/profile' || location.pathname === '/company-hub') {
      navigate('/');
    }
    showToast('Signed out successfully.');
  };

  const requireSignedIn = (action) => {
    if (!authUser) {
      setPendingAction(action);
      setAuthModalOpen(true);
      return false;
    }
    return true;
  };

  const handleOpenJobDetails = (job) => {
    setPreviousPath(location.pathname.startsWith('/jobs/') ? '/' : location.pathname);
    navigate(`/jobs/${encodeURIComponent(job.id)}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackFromDetails = () => {
    navigate(previousPath || '/');
  };

  const handleHeroSearch = () => {
    navigate('/');
    setFilters((prev) => ({
      ...prev,
      search: searchDraft.trim(),
      location: locationDraft.trim(),
    }));
  };

  const handleQuickTag = (tag) => {
    navigate('/');
    if (tag === 'Remote') {
      setFilters((prev) => ({ ...prev, workMode: 'Remote' }));
      return;
    }
    if (tag === 'Fresher') {
      setFilters((prev) => ({ ...prev, experience: 'Fresher' }));
      return;
    }
    if (['Sangli', 'Kolhapur', 'Pune', 'Bengaluru'].includes(tag)) {
      setLocationDraft(tag);
      setFilters((prev) => ({ ...prev, location: tag }));
      return;
    }
    setSearchDraft(tag);
    setFilters((prev) => ({ ...prev, search: tag }));
  };

  const handleResetFilters = () => {
    setSearchDraft('');
    setLocationDraft('');
    setFilters(DEFAULT_FILTERS);
  };

  const handleToggleSave = (jobId) => {
    setSavedIds((prev) => {
      const exists = prev.includes(jobId);
      const next = exists ? prev.filter((id) => id !== jobId) : [...prev, jobId];
      showToast(exists ? 'Removed from saved jobs.' : 'Job saved to your bookmarks.');
      if (firebaseUserRef.current) {
        saveProfile({ savedJobIds: next }).catch(() => {});
      }
      return next;
    });
  };

  const handleApplyClick = (job) => {
    if (job?.externalApplyUrl) {
      window.open(job.externalApplyUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    if (requireSignedIn({ type: 'apply', job })) {
      setApplyModalJob(job);
    }
  };

  const handleOpenPostJob = () => {
    if (requireSignedIn({ type: 'post' })) {
      setPostJobOpen(true);
    }
  };

  const handleApplySubmit = async (payload) => {
    const res = await submitApplication(payload);
    setApplyModalJob(null);
    showToast(res.message || `Applied to ${res.application.company}!`);
    await Promise.all([loadJobs(filters), loadAuthedData()]);
  };

  const handleCreateJob = async (payload) => {
    const res = await createJob(payload);
    setPostJobOpen(false);
    setFilters(DEFAULT_FILTERS);
    setSearchDraft('');
    setLocationDraft('');
    setPreviousPath('/');
    navigate(`/jobs/${encodeURIComponent(res.job.id)}`);
    showToast(res.message || `Published "${res.job.title}"!`);
    await Promise.all([loadPublicMeta(), loadCompanyHub()]);
  };

  const handleDeleteJob = async (job) => {
    const confirmed = window.confirm(`Delete "${job.title}" at ${job.company}?`);
    if (!confirmed) return;
    try {
      await deleteJob(job.id);
      if (location.pathname === `/jobs/${encodeURIComponent(job.id)}`) {
        navigate('/');
      }
      showToast(`Deleted "${job.title}".`);
      await Promise.all([loadJobs(filters), loadPublicMeta(), loadCompanyHub()]);
    } catch (err) {
      showToast(err.message || 'Could not delete job.', 'error');
    }
  };

  const handleSaveProfile = async (payload) => {
    const res = await saveProfile(payload);
    setProfile(res.profile);
    showToast(res.message || 'Profile saved!');
    await Promise.all([loadPublicMeta(), loadCompanyHub()]);
  };

  const handleStatusChange = async (applicationId, newStatus) => {
    try {
      const res = await updateApplicationStatus(applicationId, newStatus);
      showToast(res.message || `Status updated to ${newStatus}`);
      await Promise.all([loadCompanyHub(), loadAuthedData()]);
    } catch (err) {
      showToast(err.message || 'Could not update status.', 'error');
    }
  };

  const handleSelectCompany = (companyName) => {
    navigate('/');
    setFilters({ ...DEFAULT_FILTERS, company: companyName });
    setSearchDraft('');
    setLocationDraft('');
  };

  const canDeleteJob = (job) => Boolean(authUser && job.ownerUid && job.ownerUid === authUser.uid);

  if (location.pathname === '/admin') {
    return (
      <AdminPanel
        authUser={authUser}
        showToast={showToast}
        onExitAdmin={() => navigate('/')}
      />
    );
  }

  const renderJobsFeed = (savedOnly = false) => (
    <>
      {!savedOnly && (
        <HeroSearch
          searchInput={searchDraft}
          locationInput={locationDraft}
          filters={filters}
          onSearchChange={setSearchDraft}
          onLocationChange={setLocationDraft}
          onFilterChange={(nextFilters) => setFilters(nextFilters)}
          onResetAll={handleResetFilters}
          activeFilterCount={activeFilterCount}
          onSubmit={handleHeroSearch}
          onQuickTag={handleQuickTag}
          totalJobs={totalJobsCount || jobs.length}
        />
      )}

      <div className="container portal-layout-full">
        <section className="jobs-column" aria-label="Job listings">
          <div className="feed-toolbar">
            <div className="feed-count">
              {savedOnly ? (
                <span className="saved-heading">
                  <Bookmark size={16} />
                  Saved Jobs ({displayedJobs.length})
                </span>
              ) : (
                <>
                  <strong>{displayedJobs.length}</strong>{' '}
                  {displayedJobs.length === 1 ? 'job' : 'jobs'} found
                  {activeFilterCount > 0 && (
                    <button
                      type="button"
                      className="inline-reset-btn"
                      onClick={handleResetFilters}
                    >
                      Clear all
                    </button>
                  )}
                </>
              )}
            </div>

            {displayedJobs.length > 0 && (
              <div className="feed-toolbar-right">
                <select
                  className="sort-select"
                  value={filters.sort}
                  aria-label="Sort jobs"
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, sort: e.target.value }))
                  }
                >
                  <option value="newest">Most recent</option>
                  <option value="salary_desc">Highest salary</option>
                  <option value="applicants_asc">Fewest applicants</option>
                </select>
              </div>
            )}
          </div>

          {loading ? (
            <div className="loading-state">
              <Loader2 size={26} className="spin" />
              <p>Loading job openings...</p>
            </div>
          ) : apiError ? (
            <div className="empty-state-card">
              <AlertCircle size={36} strokeWidth={1.6} />
              <h3>Unable to load jobs</h3>
              <p>{apiError}</p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => loadJobs(filters)}
              >
                Try Again
              </button>
            </div>
          ) : displayedJobs.length === 0 ? (
            <div className="empty-state-card">
              {savedOnly ? (
                <>
                  <Bookmark size={36} strokeWidth={1.5} />
                  <h3>No saved jobs yet</h3>
                  <p>Tap the bookmark icon on any listing to save it for later.</p>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => navigate('/')}
                  >
                    Explore Jobs
                  </button>
                </>
              ) : (
                <>
                  <SearchX size={36} strokeWidth={1.5} />
                  <h3>No matching jobs</h3>
                  <p>Try adjusting your search keywords or filters in the search bar.</p>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={handleResetFilters}
                  >
                    <RotateCcw size={14} />
                    Reset Filters
                  </button>
                </>
              )}
            </div>
          ) : (
            <div className="jobs-grid-clean">
              {displayedJobs.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  isSaved={savedIds.includes(job.id)}
                  isApplied={appliedJobIds.has(job.id)}
                  onOpen={handleOpenJobDetails}
                  onToggleSave={handleToggleSave}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );

  return (
    <div className="app-shell">
      <Navbar
        savedCount={savedIds.length}
        appliedCount={applications.length}
        apiOnline={apiOnline}
        authUser={authUser}
        profile={profile}
        onOpenAuth={() => setAuthModalOpen(true)}
        onSignOut={handleSignOut}
        onOpenPostJob={handleOpenPostJob}
      />

      {!apiOnline && (
        <div className="offline-banner">
          <div className="container offline-banner-inner">
            <WifiOff size={16} />
            <span>
              Unable to reach the backend API. Check that your Node.js server is running and{' '}
              <code>VITE_API_URL</code> is configured correctly.
            </span>
          </div>
        </div>
      )}

      <main className="main-content">
        <Routes>
          <Route path="/" element={renderJobsFeed(false)} />
          <Route path="/saved" element={renderJobsFeed(true)} />
          <Route
            path="/jobs/:id"
            element={
              <JobDetailRouteWrapper
                jobs={jobs}
                savedIds={savedIds}
                appliedJobIds={appliedJobIds}
                canDeleteJob={canDeleteJob}
                onBack={handleBackFromDetails}
                onToggleSave={handleToggleSave}
                onApplyClick={handleApplyClick}
                onDeleteJob={handleDeleteJob}
              />
            }
          />
          <Route
            path="/companies"
            element={
              <CompaniesView
                companies={companies}
                onSelectCompany={handleSelectCompany}
              />
            }
          />
          <Route
            path="/applied"
            element={
              <AppliedView
                applications={applications}
                authUser={authUser}
                onSignInClick={() => setAuthModalOpen(true)}
                onBrowseJobs={() => navigate('/')}
              />
            }
          />
          <Route
            path="/profile"
            element={
              authUser ? (
                <ProfileView
                  profile={profile}
                  authUser={authUser}
                  onSaveProfile={handleSaveProfile}
                  onOpenCompanyHub={() => navigate('/company-hub')}
                  onSignOut={handleSignOut}
                />
              ) : (
                renderJobsFeed(false)
              )
            }
          />
          <Route
            path="/company-hub"
            element={
              authUser ? (
                <CompanyDashboardView
                  dashboard={companyDashboard}
                  loading={dashboardLoading}
                  onStatusChange={handleStatusChange}
                  onOpenPostJob={handleOpenPostJob}
                  onOpenProfile={() => navigate('/profile')}
                  onViewJob={handleOpenJobDetails}
                  onDeleteJob={handleDeleteJob}
                />
              ) : (
                renderJobsFeed(false)
              )
            }
          />
          <Route path="*" element={renderJobsFeed(false)} />
        </Routes>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div>
            <strong>NextRole</strong> — Career Portal connecting job seekers directly with enrolled employers.
          </div>
          <div className="footer-right">
            Powered by <strong>React, Node.js &amp; Firebase</strong>
          </div>
        </div>
      </footer>

      {authModalOpen && (
        <AuthModal
          onClose={() => {
            setAuthModalOpen(false);
            setPendingAction(null);
          }}
          onAuthSuccess={(message) => showToast(message)}
        />
      )}

      {applyModalJob && (
        <ApplyModal
          job={applyModalJob}
          profile={profile}
          onClose={() => setApplyModalJob(null)}
          onSubmit={handleApplySubmit}
        />
      )}

      {postJobOpen && (
        <PostJobModal
          profile={profile}
          onClose={() => setPostJobOpen(false)}
          onCreate={handleCreateJob}
          onOpenProfile={() => navigate('/profile')}
        />
      )}

      {toast && (
        <div className={`toast toast-${toast.type}`} role="status">
          {toast.type === 'error' ? <AlertCircle size={17} /> : <CheckCircle2 size={17} />}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
