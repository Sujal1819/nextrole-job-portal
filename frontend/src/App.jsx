import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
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
  workMode: 'All',
  jobType: 'All',
  experience: 'All',
  salaryMin: 0,
  company: '',
  sort: 'newest',
};

const SAVED_STORAGE_KEY = 'nextrole_saved_job_ids';

export default function App() {
  const [activeTab, setActiveTab] = useState('jobs');
  const [previousTab, setPreviousTab] = useState('jobs');

    const [isAdminRoute, setIsAdminRoute] = useState(
    () => window.location.hash === '#admin'
  );

  useEffect(() => {
    const onHashChange = () => setIsAdminRoute(window.location.hash === '#admin');
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const [apiOnline, setApiOnline] = useState(true);
  const [apiError, setApiError] = useState('');

  // Firebase Auth & user profile
  const [authUser, setAuthUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const firebaseUserRef = useRef(null);

  // Data from the Express API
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

  const [activeDetailJob, setActiveDetailJob] = useState(null);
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
      if (isFirebaseAuthConfigured && firebaseUserRef.current) {
        return firebaseUserRef.current.getIdToken();
      }
      return null;
    });
  }, []);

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
      setProfile(profileRes.profile || null);
      setApplications(appsRes.applications || []);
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
        activeFilters.workMode === 'All' &&
        activeFilters.jobType === 'All' &&
        activeFilters.experience === 'All' &&
        !activeFilters.salaryMin;
      if (isUnfiltered) setTotalJobsCount(list.length);

      setActiveDetailJob((prev) => {
        if (!prev) return null;
        return list.find((j) => j.id === prev.id) || prev;
      });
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
    if (activeTab === 'company-hub' && authUser) {
      loadCompanyHub();
    }
  }, [activeTab, authUser, loadCompanyHub]);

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

  const displayedJobs = useMemo(() => {
    if (activeTab === 'saved') {
      return jobs.filter((job) => savedIds.includes(job.id));
    }
    return jobs;
  }, [activeTab, jobs, savedIds]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.search) count += 1;
    if (filters.location) count += 1;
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
    if (activeTab === 'profile' || activeTab === 'company-hub') {
      setActiveTab('jobs');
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
    setPreviousTab(activeTab === 'job-detail' ? 'jobs' : activeTab);
    setActiveDetailJob(job);
    setActiveTab('job-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackFromDetails = () => {
    setActiveDetailJob(null);
    setActiveTab(previousTab || 'jobs');
  };

  const handleHeroSearch = () => {
    setActiveTab('jobs');
    setActiveDetailJob(null);
    setFilters((prev) => ({
      ...prev,
      search: searchDraft.trim(),
      location: locationDraft.trim(),
    }));
  };

  const handleQuickTag = (tag) => {
    setActiveTab('jobs');
    setActiveDetailJob(null);
    if (tag === 'Remote') {
      setFilters((prev) => ({ ...prev, workMode: 'Remote' }));
      return;
    }
    if (tag === 'Fresher') {
      setFilters((prev) => ({ ...prev, experience: 'Fresher' }));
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
      showToast(exists ? 'Removed from saved jobs.' : 'Job saved to your bookmarks.');
      return exists ? prev.filter((id) => id !== jobId) : [...prev, jobId];
    });
  };

  const handleApplyClick = (job) => {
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
    setActiveDetailJob(res.job);
    setPreviousTab('jobs');
    setActiveTab('job-detail');
    showToast(`Published "${res.job.title}"!`);
    await Promise.all([loadPublicMeta(), loadCompanyHub()]);
  };

  const handleDeleteJob = async (job) => {
    const confirmed = window.confirm(`Delete "${job.title}" at ${job.company}?`);
    if (!confirmed) return;
    try {
      await deleteJob(job.id);
      if (activeDetailJob?.id === job.id) {
        setActiveDetailJob(null);
        setActiveTab('jobs');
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
    setActiveTab('jobs');
    setActiveDetailJob(null);
    setFilters({ ...DEFAULT_FILTERS, company: companyName });
    setSearchDraft('');
    setLocationDraft('');
  };

  const canDeleteJob = (job) => Boolean(authUser && job.ownerUid && job.ownerUid === authUser.uid);

    if (isAdminRoute) {
    return (
      <AdminPanel
        authUser={authUser}
        showToast={showToast}
        onExitAdmin={() => {
          window.location.hash = '';
          setIsAdminRoute(false);
        }}
      />
    );
  }

  return (
    <div className="app-shell">
      <Navbar
        activeTab={activeTab === 'job-detail' ? previousTab : activeTab}
        onTabChange={(tab) => {
          setActiveDetailJob(null);
          setActiveTab(tab);
        }}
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
        {activeTab === 'jobs' && (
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

        {activeTab === 'job-detail' && activeDetailJob && (
          <JobDetailPage
            job={activeDetailJob}
            isSaved={savedIds.includes(activeDetailJob.id)}
            isApplied={appliedJobIds.has(activeDetailJob.id)}
            canDelete={canDeleteJob(activeDetailJob)}
            onBack={handleBackFromDetails}
            onToggleSave={handleToggleSave}
            onApplyClick={handleApplyClick}
            onDeleteJob={handleDeleteJob}
          />
        )}

        {activeTab === 'companies' && (
          <CompaniesView
            companies={companies}
            onSelectCompany={handleSelectCompany}
          />
        )}

        {activeTab === 'applied' && (
          <AppliedView
            applications={applications}
            authUser={authUser}
            onSignInClick={() => setAuthModalOpen(true)}
            onBrowseJobs={() => setActiveTab('jobs')}
          />
        )}

        {activeTab === 'profile' && authUser && (
          <ProfileView
            profile={profile}
            authUser={authUser}
            onSaveProfile={handleSaveProfile}
            onOpenCompanyHub={() => setActiveTab('company-hub')}
            onSignOut={handleSignOut}
          />
        )}

        {activeTab === 'company-hub' && authUser && (
          <CompanyDashboardView
            dashboard={companyDashboard}
            loading={dashboardLoading}
            onStatusChange={handleStatusChange}
            onOpenPostJob={handleOpenPostJob}
            onOpenProfile={() => setActiveTab('profile')}
            onViewJob={handleOpenJobDetails}
            onDeleteJob={handleDeleteJob}
          />
        )}

        {(activeTab === 'jobs' || activeTab === 'saved') && (
          <div className="container portal-layout-full">
            <section className="jobs-column" aria-label="Job listings">
              <div className="feed-toolbar">
                <div className="feed-count">
                  {activeTab === 'saved' ? (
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
                  {activeTab === 'saved' ? (
                    <>
                      <Bookmark size={36} strokeWidth={1.5} />
                      <h3>No saved jobs yet</h3>
                      <p>Tap the bookmark icon on any listing to save it for later.</p>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => setActiveTab('jobs')}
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
        )}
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
