import React from 'react';
import {
  ArrowLeft,
  MapPin,
  Briefcase,
  Clock,
  Users,
  Bookmark,
  BadgeCheck,
  CheckCircle2,
  Send,
  Building2,
  Sparkles,
  Trash2,
  IndianRupee,
} from 'lucide-react';
import { formatRelativeTime, formatSalary } from '../utils/formatters';

/**
 * Dedicated full-page Job Details view.
 * Shown ONLY after a user clicks a job card from the listings feed.
 */
export default function JobDetailPage({
  job,
  isSaved,
  isApplied,
  canDelete,
  onBack,
  onToggleSave,
  onApplyClick,
  onDeleteJob,
}) {
  if (!job) return null;

  return (
    <section className="container page-section job-detail-page">
      <button type="button" className="back-link-btn" onClick={onBack}>
        <ArrowLeft size={16} />
        <span>Back to all jobs</span>
      </button>

      <div className="detail-page-grid">
        {/* Main Job Content */}
        <article className="detail-page-main">
          <div className="detail-header">
            <div className="detail-brand-row">
              <div
                className="company-avatar lg"
                style={{ backgroundColor: job.accentColor || '#0A66C2' }}
              >
                {job.companyInitials || job.company?.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <h1 className="detail-page-title">{job.title}</h1>
                <div className="detail-company-line">
                  <span className="detail-company-name">{job.company}</span>
                  {job.verified && (
                    <BadgeCheck size={16} className="verified-icon" title="Verified employer" />
                  )}
                  <span className="dot-sep">•</span>
                  <span>{job.industry || 'Technology'}</span>
                </div>
              </div>
            </div>

            <div className="detail-meta-grid">
              <div className="detail-meta-box">
                <MapPin size={15} />
                <div>
                  <span className="meta-label">Location</span>
                  <strong>{job.location}</strong>
                </div>
              </div>
              <div className="detail-meta-box">
                <IndianRupee size={15} />
                <div>
                  <span className="meta-label">Salary</span>
                  <strong>{formatSalary(job.salaryMinLPA, job.salaryMaxLPA)}</strong>
                </div>
              </div>
              <div className="detail-meta-box">
                <Briefcase size={15} />
                <div>
                  <span className="meta-label">Experience</span>
                  <strong>{job.experienceLevel}</strong>
                </div>
              </div>
              <div className="detail-meta-box">
                <Building2 size={15} />
                <div>
                  <span className="meta-label">Mode / Type</span>
                  <strong>
                    {job.workMode} · {job.jobType}
                  </strong>
                </div>
              </div>
            </div>

            <div className="detail-stats-line">
              <span>
                <Clock size={13} /> Posted {formatRelativeTime(job.postedAt)}
              </span>
              <span>
                <Users size={13} /> {job.applicants || 0} applicants
              </span>
              {job.companySize && <span>{job.companySize}</span>}
            </div>
          </div>

          <div className="detail-body">
            <div className="detail-section">
              <h3>About the role</h3>
              <p>{job.summary}</p>
            </div>

            {Array.isArray(job.skills) && job.skills.length > 0 && (
              <div className="detail-section">
                <h3>Key skills</h3>
                <div className="skill-tags">
                  {job.skills.map((skill) => (
                    <span key={skill} className="skill-tag skill-tag-lg">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {Array.isArray(job.responsibilities) && job.responsibilities.length > 0 && (
              <div className="detail-section">
                <h3>What you&apos;ll do</h3>
                <ul className="detail-list">
                  {job.responsibilities.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {Array.isArray(job.requirements) && job.requirements.length > 0 && (
              <div className="detail-section">
                <h3>Requirements</h3>
                <ul className="detail-list">
                  {job.requirements.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {Array.isArray(job.benefits) && job.benefits.length > 0 && (
              <div className="detail-section">
                <h3>
                  <Sparkles size={15} className="inline-icon" /> Perks &amp; benefits
                </h3>
                <div className="benefits-grid">
                  {job.benefits.map((benefit, idx) => (
                    <span key={idx} className="benefit-chip">
                      {benefit}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </article>

        {/* Right Sticky Action Card */}
        <aside className="detail-page-sidebar">
          <div className="apply-sidebar-card">
            <h3>Interested in this role?</h3>
            <p>
              Apply directly with your NextRole profile. Your contact details, skills, and resume
              link are delivered straight to <strong>{job.company}</strong>.
            </p>

            {isApplied ? (
              <button type="button" className="btn btn-applied btn-block" disabled>
                <CheckCircle2 size={16} />
                <span>Application Submitted</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary btn-block"
                onClick={() => onApplyClick(job)}
              >
                <Send size={15} />
                <span>Easy Apply</span>
              </button>
            )}

            <button
              type="button"
              className={`btn btn-secondary btn-block ${isSaved ? 'saved-outline' : ''}`}
              onClick={() => onToggleSave(job.id)}
            >
              <Bookmark size={15} fill={isSaved ? 'currentColor' : 'none'} />
              <span>{isSaved ? 'Saved to Bookmarks' : 'Save Job'}</span>
            </button>

            {canDelete && (
              <button
                type="button"
                className="btn btn-ghost-danger btn-block"
                onClick={() => onDeleteJob(job)}
              >
                <Trash2 size={15} />
                <span>Delete Job Listing</span>
              </button>
            )}

            <div className="sidebar-divider" />
            <div className="sidebar-company-mini">
              <strong>About {job.company}</strong>
              <span>{job.industry || 'Technology'}</span>
              {job.companySize && <span>{job.companySize}</span>}
              <span>{job.location}</span>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
