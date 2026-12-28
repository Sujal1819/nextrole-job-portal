import React, { useState } from 'react';
import {
  Building2,
  Users,
  Briefcase,
  Download,
  Mail,
  Phone,
  MapPin,
  ExternalLink,
  Plus,
  Trash2,
  Clock,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { formatRelativeTime, formatSalary } from '../utils/formatters';

const STATUS_OPTIONS = ['Submitted', 'Shortlisted', 'Interview', 'Hired', 'Rejected'];

/**
 * Enrolled Company Hub — Direct Applicants Data Delivery
 * Enrolled companies see every candidate's full profile data immediately,
 * update hiring status live, delete/manage their jobs, and export CSV.
 */
export default function CompanyDashboardView({
  dashboard,
  loading,
  onStatusChange,
  onOpenPostJob,
  onOpenProfile,
  onViewJob,
  onDeleteJob,
}) {
  const [subTab, setSubTab] = useState('applicants'); // 'applicants' | 'jobs'

  const handleExportCsv = () => {
    const apps = dashboard?.applications || [];
    if (!apps.length) return;

    const headers = [
      'Applicant Name',
      'Email',
      'Phone',
      'Job Title',
      'Status',
      'Headline',
      'Location',
      'Experience',
      'Skills',
      'Resume URL',
      'LinkedIn',
      'GitHub',
      'Cover Note',
      'Applied At',
    ];

    const escapeCsv = (val) => `"${String(val || '').replace(/"/g, '""')}"`;

    const rows = apps.map((a) => [
      a.fullName,
      a.email,
      a.phone,
      a.jobTitle,
      a.status,
      a.headline,
      a.candidateLocation,
      a.experience,
      Array.isArray(a.skills) ? a.skills.join('; ') : '',
      a.resumeUrl,
      a.linkedinUrl,
      a.githubUrl,
      a.coverNote,
      a.appliedAt,
    ]);

    const csv = [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join(
      '\n'
    );

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `${(dashboard?.profile?.companyName || 'company').toLowerCase().replace(/\s+/g, '-')}-applicants.csv`
    );
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <section className="container page-section">
        <div className="loading-state">
          <p>Loading your Company Hub...</p>
        </div>
      </section>
    );
  }

  if (!dashboard?.isEnrolled) {
    return (
      <section className="container page-section">
        <div className="empty-state-card enroll-cta">
          <Building2 size={44} strokeWidth={1.5} />
          <h2>Enroll Your Company to Receive Applicants Directly</h2>
          <p>
            Switch your profile role to <strong>Enroll Company / Recruiter</strong> and enter your
            company name. Every candidate who applies will appear right here with their full
            profile, contact details, resume link, and skills.
          </p>
          <button type="button" className="btn btn-primary" onClick={onOpenProfile}>
            <span>Set Up Company Profile</span>
            <ArrowRight size={15} />
          </button>
        </div>
      </section>
    );
  }

  const { profile, jobs = [], applications = [], stats = {} } = dashboard;

  return (
    <section className="container page-section">
      <div className="company-hub-header">
        <div>
          <span className="enrolled-pill">
            <CheckCircle2 size={13} /> Enrolled Employer
          </span>
          <h2>{profile.companyName} — Recruiting Hub</h2>
          <p>
            Applicant profiles submitted to your jobs arrive here automatically and in real time.
          </p>
        </div>
        <div className="hub-header-actions">
          {applications.length > 0 && (
            <button type="button" className="btn btn-secondary" onClick={handleExportCsv}>
              <Download size={15} />
              <span>Export CSV</span>
            </button>
          )}
          <button type="button" className="btn btn-primary" onClick={onOpenPostJob}>
            <Plus size={15} />
            <span>Post a Job</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <span>Active Jobs</span>
          <strong>{stats.totalJobs || 0}</strong>
        </div>
        <div className="kpi-card">
          <span>Direct Applicants</span>
          <strong>{stats.totalApplicants || 0}</strong>
        </div>
        <div className="kpi-card">
          <span>Shortlisted</span>
          <strong>{stats.shortlisted || 0}</strong>
        </div>
        <div className="kpi-card">
          <span>Interviews</span>
          <strong>{stats.interviews || 0}</strong>
        </div>
        <div className="kpi-card kpi-highlight">
          <span>Hired</span>
          <strong>{stats.hired || 0}</strong>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="hub-tabs">
        <button
          type="button"
          className={`hub-tab ${subTab === 'applicants' ? 'active' : ''}`}
          onClick={() => setSubTab('applicants')}
        >
          <Users size={15} />
          <span>Applicants Inbox ({applications.length})</span>
        </button>
        <button
          type="button"
          className={`hub-tab ${subTab === 'jobs' ? 'active' : ''}`}
          onClick={() => setSubTab('jobs')}
        >
          <Briefcase size={15} />
          <span>Posted Jobs ({jobs.length})</span>
        </button>
      </div>

      {/* Applicants Inbox */}
      {subTab === 'applicants' && (
        <>
          {applications.length === 0 ? (
            <div className="empty-state-card">
              <Users size={38} strokeWidth={1.5} />
              <h3>No applicants yet</h3>
              <p>
                Post a job under <strong>{profile.companyName}</strong> — when candidates apply,
                their complete profile data will show up right here!
              </p>
              <button type="button" className="btn btn-primary" onClick={onOpenPostJob}>
                <Plus size={15} />
                Post Your First Job
              </button>
            </div>
          ) : (
            <div className="applicant-list">
              {applications.map((app) => (
                <article key={app.id} className="applicant-card">
                  <div className="applicant-top">
                    <div className="applicant-identity">
                      <div className="applicant-avatar">
                        {(app.fullName || 'C').slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <h3>{app.fullName}</h3>
                        <p className="applicant-headline">
                          {app.headline || `${app.experience || 'Candidate'} · Applied for `}
                          <strong>{app.jobTitle}</strong>
                        </p>
                      </div>
                    </div>

                    <div className="applicant-controls">
                      <select
                        className={`status-select status-${(app.status || 'Submitted').toLowerCase()}`}
                        value={app.status || 'Submitted'}
                        onChange={(e) => onStatusChange(app.id, e.target.value)}
                        aria-label={`Hiring status for ${app.fullName}`}
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                      <span className="posted-time">
                        <Clock size={12} /> {formatRelativeTime(app.appliedAt)}
                      </span>
                    </div>
                  </div>

                  {/* Direct contact & profile details */}
                  <div className="applicant-contact-row">
                    {app.email && (
                      <a href={`mailto:${app.email}`} className="contact-chip">
                        <Mail size={13} /> {app.email}
                      </a>
                    )}
                    {app.phone && (
                      <a href={`tel:${app.phone}`} className="contact-chip">
                        <Phone size={13} /> {app.phone}
                      </a>
                    )}
                    {app.candidateLocation && (
                      <span className="contact-chip static">
                        <MapPin size={13} /> {app.candidateLocation}
                      </span>
                    )}
                    {app.experience && (
                      <span className="contact-chip static">
                        <Briefcase size={13} /> {app.experience}
                      </span>
                    )}
                  </div>

                  {Array.isArray(app.skills) && app.skills.length > 0 && (
                    <div className="skill-tags">
                      {app.skills.map((skill) => (
                        <span key={skill} className="skill-tag">
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}

                  {(app.bio || app.coverNote) && (
                    <div className="applicant-notes">
                      {app.coverNote && (
                        <p>
                          <strong>Cover Note:</strong> {app.coverNote}
                        </p>
                      )}
                      {app.bio && (
                        <p>
                          <strong>Bio:</strong> {app.bio}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="applicant-links">
                    {app.resumeUrl && (
                      <a
                        href={app.resumeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary btn-sm"
                      >
                        Resume <ExternalLink size={13} />
                      </a>
                    )}
                    {app.linkedinUrl && (
                      <a
                        href={app.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary btn-sm"
                      >
                        LinkedIn <ExternalLink size={13} />
                      </a>
                    )}
                    {app.githubUrl && (
                      <a
                        href={app.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary btn-sm"
                      >
                        GitHub <ExternalLink size={13} />
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {/* Posted Jobs Management */}
      {subTab === 'jobs' && (
        <>
          {jobs.length === 0 ? (
            <div className="empty-state-card">
              <Briefcase size={38} strokeWidth={1.5} />
              <h3>No jobs posted yet</h3>
              <p>Create your first opening for {profile.companyName}.</p>
              <button type="button" className="btn btn-primary" onClick={onOpenPostJob}>
                <Plus size={15} />
                Post a Job
              </button>
            </div>
          ) : (
            <div className="applied-list">
              {jobs.map((job) => (
                <div key={job.id} className="applied-card">
                  <div
                    className="company-avatar"
                    style={{ backgroundColor: job.accentColor || '#0A66C2' }}
                  >
                    {job.companyInitials}
                  </div>
                  <div className="applied-info">
                    <h3>{job.title}</h3>
                    <p className="applied-company">
                      {job.location} · {job.workMode} · {formatSalary(job.salaryMinLPA, job.salaryMaxLPA)}
                    </p>
                    <p className="applied-applicant-meta">
                      <span>{job.applicants || 0} applicants</span>
                      <span>•</span>
                      <span>Posted {formatRelativeTime(job.postedAt)}</span>
                    </p>
                  </div>
                  <div className="hub-job-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onViewJob(job)}
                    >
                      View
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost-danger btn-sm"
                      onClick={() => onDeleteJob(job)}
                      aria-label={`Delete ${job.title}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
