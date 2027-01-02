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
  ExternalLink,
} from 'lucide-react';
import { formatRelativeTime, formatSalary } from '../utils/formatters';
import CompanyLogo from './CompanyLogo';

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

  const isExternal = Boolean(job.externalApplyUrl);
  const salaryLabel = job.salaryDisplay || formatSalary(job.salaryMinLPA, job.salaryMaxLPA);

  return (
    <section className="container page-section job-detail-page">
      <button type="button" className="back-link-btn" onClick={onBack}>
        <ArrowLeft size={16} />
        <span>Back to all jobs</span>
      </button>

      <div className="detail-page-grid">
        <article className="detail-page-main">
          <div className="detail-header">
            <div className="detail-brand-row">
              <CompanyLogo
                name={job.company}
                initials={job.companyInitials}
                logoUrl={job.companyLogoUrl}
                accentColor={job.accentColor}
                size="lg"
              />
              <div>
                <h1 className="detail-page-title">{job.title}</h1>
                <div className="detail-company-line">
                  <span className="detail-company-name">{job.company}</span>
                  {job.verified && (
                    <BadgeCheck
                      size={16}
                      className="verified-icon"
                      title="Verified by NextRole Admin"
                    />
                  )}
                  <span className="dot-sep">•</span>
                  <span>{job.industry || 'General'}</span>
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
                  <strong>{salaryLabel}</strong>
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
              {!isExternal && (
                <span>
                  <Users size={13} /> {job.applicants || 0} applicants
                </span>
              )}
              {job.companySize && (
                <span>
                  <Building2 size={13} /> {job.companySize}
                </span>
              )}
              {isExternal && (
                <span>
                  <ExternalLink size={13} /> {job.sourceLabel || 'Live External Feed'}
                </span>
              )}
            </div>
          </div>

          <div className="detail-body">
            <div className="detail-section">
              <h3>About the role</h3>
              <p style={{ whiteSpace: 'pre-line' }}>{job.summary}</p>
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
        <aside className="detail-page-sidebar">
          <div className="apply-sidebar-card">
            <h3>{isExternal ? 'Apply on Official Site' : 'Interested in this role?'}</h3>
            <p>
              {isExternal ? (
                <>
                  This is a real-time listing from{' '}
                  <strong>{job.sourceLabel || job.source || 'an external job board'}</strong>.
                  Click below to apply directly on <strong>{job.company}</strong>&apos;s official
                  application page.
                </>
              ) : (
                <>
                  Apply directly with your NextRole profile. Your contact details, skills, and
                  resume link are delivered straight to <strong>{job.company}</strong>&apos;s
                  Recruiting Hub.
                </>
              )}
            </p>

            {isExternal ? (
              <a
                href={job.externalApplyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary btn-block"
                style={{ textDecoration: 'none' }}
              >
                <ExternalLink size={15} />
                <span>Apply on Company Site</span>
              </a>
            ) : isApplied ? (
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
              <span>{job.industry || 'General'}</span>
              {job.companySize && <span>{job.companySize}</span>}
              <span>{job.location}</span>
            </div>
          </div>
        </aside>
      </div>

      <div className="mobile-sticky-apply-bar">
        <button
          type="button"
          className={`icon-btn bookmark-btn ${isSaved ? 'saved' : ''}`}
          onClick={() => onToggleSave(job.id)}
          aria-label={isSaved ? 'Remove bookmark' : 'Save job'}
        >
          <Bookmark size={20} fill={isSaved ? 'currentColor' : 'none'} />
        </button>

        {isExternal ? (
          <a
            href={job.externalApplyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary mobile-sticky-apply-cta"
            style={{ textDecoration: 'none' }}
          >
            <ExternalLink size={15} />
            <span>Apply on Company Site</span>
          </a>
        ) : isApplied ? (
          <button type="button" className="btn btn-applied mobile-sticky-apply-cta" disabled>
            <CheckCircle2 size={16} />
            <span>Application Submitted</span>
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary mobile-sticky-apply-cta"
            onClick={() => onApplyClick(job)}
          >
            <Send size={15} />
            <span>Easy Apply</span>
          </button>
        )}
      </div>
    </section>
  );
}
