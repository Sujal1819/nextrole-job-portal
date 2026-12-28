import React from 'react';
import { CheckCircle2, MapPin, Clock, ExternalLink, Briefcase, LogIn } from 'lucide-react';
import { formatRelativeTime } from '../utils/formatters';

/**
 * Applied Jobs Tracker View — Shows live status updates from enrolled companies.
 */
export default function AppliedView({
  applications,
  authUser,
  onSignInClick,
  onBrowseJobs,
}) {
  if (!authUser) {
    return (
      <section className="container page-section">
        <div className="empty-state-card">
          <LogIn size={40} strokeWidth={1.5} />
          <h3>Sign in to view your applications</h3>
          <p>Sign in with Google or Phone OTP to track every application and live recruiter updates.</p>
          <button type="button" className="btn btn-primary" onClick={onSignInClick}>
            Sign In
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="container page-section">
      <div className="section-header">
        <div>
          <h2>Your Applications</h2>
          <p>Live status updates whenever an enrolled company reviews your profile.</p>
        </div>
      </div>

      {applications.length === 0 ? (
        <div className="empty-state-card">
          <Briefcase size={40} strokeWidth={1.5} />
          <h3>No applications yet</h3>
          <p>Open any job listing and click Easy Apply to send your profile directly to the company.</p>
          <button type="button" className="btn btn-primary" onClick={onBrowseJobs}>
            Browse Open Jobs
          </button>
        </div>
      ) : (
        <div className="applied-list">
          {applications.map((app) => {
            const statusClass = `status-pill-live status-${(app.status || 'Submitted').toLowerCase()}`;
            return (
              <div key={app.id} className="applied-card">
                <div
                  className="company-avatar"
                  style={{ backgroundColor: app.accentColor || '#0A66C2' }}
                >
                  {app.companyInitials || app.company?.slice(0, 2).toUpperCase()}
                </div>
                <div className="applied-info">
                  <h3>{app.jobTitle}</h3>
                  <p className="applied-company">
                    {app.company} · <MapPin size={12} className="inline-icon" /> {app.location}
                  </p>
                  <div className="applied-applicant-meta">
                    <span>Sent as: {app.fullName}</span>
                    <span>•</span>
                    <span>{app.email || app.phone}</span>
                    {app.resumeUrl && (
                      <>
                        <span>•</span>
                        <a
                          href={app.resumeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="resume-link"
                        >
                          Resume <ExternalLink size={12} />
                        </a>
                      </>
                    )}
                  </div>
                </div>
                <div className="applied-status-col">
                  <span className={statusClass}>
                    <CheckCircle2 size={12} />
                    {app.status || 'Submitted'}
                  </span>
                  <span className="posted-time">
                    <Clock size={12} />
                    {formatRelativeTime(app.appliedAt)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
