/**
 * API Client — One central place where React talks to Node.js.
 * Automatically attaches the Firebase ID token when a user is signed in.
 */
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

let authTokenProvider = async () => null;

export function setAuthTokenProvider(provider) {
  authTokenProvider = provider;
}

async function request(path, options = {}) {
  const token = await authTokenProvider();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

export function fetchHealth() {
  return request('/api/health');
}

export function fetchJobs(filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== '' && value !== null && value !== undefined && value !== 'All' && value !== 0) {
      params.set(key, String(value));
    }
  });
  const queryString = params.toString();
  return request(`/api/jobs${queryString ? `?${queryString}` : ''}`);
}

export function createJob(jobPayload) {
  return request('/api/jobs', {
    method: 'POST',
    body: JSON.stringify(jobPayload),
  });
}

export function deleteJob(jobId) {
  return request(`/api/jobs/${encodeURIComponent(jobId)}`, {
    method: 'DELETE',
  });
}

export function fetchProfile() {
  return request('/api/profile');
}

export function saveProfile(profilePayload) {
  return request('/api/profile', {
    method: 'PUT',
    body: JSON.stringify(profilePayload),
  });
}

export function fetchApplications() {
  return request('/api/applications');
}

export function submitApplication(applicationPayload) {
  return request('/api/applications', {
    method: 'POST',
    body: JSON.stringify(applicationPayload),
  });
}

export function updateApplicationStatus(applicationId, status) {
  return request(`/api/applications/${encodeURIComponent(applicationId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export function fetchCompanyDashboard() {
  return request('/api/company/dashboard');
}

export function fetchCompanies() {
  return request('/api/companies');
}

// Admin APIs (verified email matching ADMIN_EMAILS)
export function fetchAdminOverview() {
  return request('/api/admin/overview');
}

export function adminApproveJob(jobId, status) {
  return request(`/api/admin/jobs/${encodeURIComponent(jobId)}/approve`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export function adminVerifyJob(jobId, verified) {
  return request(`/api/admin/jobs/${encodeURIComponent(jobId)}/verify`, {
    method: 'PATCH',
    body: JSON.stringify({ verified }),
  });
}

export function adminSyncLiveJobs() {
  return request('/api/admin/sync', { method: 'POST' });
}

export function adminPurgeDemoJobs() {
  return request('/api/admin/purge-demo', { method: 'POST' });
}

export function adminUpdateUserRole(uid, role) {
  return request(`/api/admin/users/${encodeURIComponent(uid)}/role`, {
    method: 'PATCH',
    body: JSON.stringify({ role }),
  });
}

export function adminVerifyCompany(uid, companyVerified) {
  return request(`/api/admin/users/${encodeURIComponent(uid)}/verify`, {
    method: 'PATCH',
    body: JSON.stringify({ companyVerified }),
  });
}

export function adminDeleteRecord(collection, id) {
  return request(`/api/admin/${encodeURIComponent(collection)}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
