import React from 'react';
import {
  MapPin,
  Briefcase,
  IndianRupee,
  Clock,
  Bookmark,
  BadgeCheck,
  CheckCircle2,
  Zap,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { formatRelativeTime, formatSalary } from '../utils/formatters';
import CompanyLogo from './CompanyLogo';

/**
 * Clean job summary card in the listings feed.
 * Uses real company logos when available and honest badges for external vs direct jobs.
 */
export default function JobCard({ job, isSaved, isApplied, onOpen, onToggleSave }) {
  const handleSaveClick = (e) => {
    e.stopPropagation();
    onToggleSave(job.id);
  };

  const isExternal = Boolean(job.externalApplyUrl);
  const salaryText =
    job.salaryDisplay || formatSalary(job.salaryMinLPA, job.salaryMaxLPA).replace('₹', '');

  return (
    <article
      className="job-card"
      onClick={() => onOpen(job)}
      tabIndex={0}
      role="button"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(job);
        }
      }}
    >
      <div className="job-card-top">
        <CompanyLogo
          name={job.company}
          initials={job.companyInitials}
          logoUrl={job.companyLogoUrl}
          accentColor={job.accentColor}
        />

        <div className="job-card-heading">
          <h3 className="job-card-title">{job.title}</h3>
          <div className="job-card-company">
            <span className="company-name-truncate">{job.company}</span>
            {job.verified && (
              <BadgeCheck size={14} className="verified-icon" title="Verified by NextRole Admin" />
            )}
            <span className="dot-sep">•</span>
            <span className="job-mode-tag">{job.workMode}</span>
          </div>
        </div>

        <button
          type="button"
          className={`icon-btn bookmark-btn ${isSaved ? 'saved' : ''}`}
          onClick={handleSaveClick}
          aria-label={isSaved ? 'Remove bookmark' : 'Save job'}
          title={isSaved ? 'Saved' : 'Save job'}
        >
          <Bookmark size={18} fill={isSaved ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="job-meta-row">
        <span className="meta-item">
          <MapPin size={13} />
          {job.location}
        </span>
        <span className="meta-item">
          <Briefcase size={13} />
          {job.experienceLevel}
        </span>
        <span className="meta-item salary-meta">
          {!job.salaryDisplay && <IndianRupee size={13} />}
          {salaryText}
        </span>
      </div>

      <div className="skill-tags">
        {(job.skills || []).slice(0, 4).map((skill) => (
          <span key={skill} className="skill-tag">
            {skill}
          </span>
        ))}
        {(job.skills || []).length > 4 && (
          <span className="skill-tag more-tag">+{job.skills.length - 4}</span>
        )}
      </div>

      <div className="job-card-footer">
        <div className="job-footer-badges">
          {isApplied ? (
            <span className="badge badge-applied">
              <CheckCircle2 size={12} />
              Applied
            </span>
          ) : isExternal ? (
            <span className="badge badge-enrolled">
              <ExternalLink size={11} />
              Live Feed
            </span>
          ) : job.activelyHiring ? (
            <span className="badge badge-hiring">
              <Zap size={11} />
              Direct Apply
            </span>
          ) : null}
          <span className="badge badge-type">{job.jobType}</span>
        </div>

        <div className="job-card-cta-right">
          <span className="posted-time">
            <Clock size={12} />
            {formatRelativeTime(job.postedAt)}
          </span>
          <span className="view-details-cue">
            View details <ArrowRight size={13} />
          </span>
        </div>
      </div>
    </article>
  );
}
