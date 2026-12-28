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
} from 'lucide-react';
import { formatRelativeTime, formatSalary } from '../utils/formatters';

/**
 * Clean job summary card in the listings feed.
 * Clicking anywhere on the card navigates into the dedicated Job Details page.
 */
export default function JobCard({ job, isSaved, isApplied, onOpen, onToggleSave }) {
  const handleSaveClick = (e) => {
    e.stopPropagation();
    onToggleSave(job.id);
  };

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
        <div
          className="company-avatar"
          style={{ backgroundColor: job.accentColor || '#0A66C2' }}
          aria-hidden="true"
        >
          {job.companyInitials || job.company?.slice(0, 2).toUpperCase()}
        </div>

        <div className="job-card-heading">
          <h3 className="job-card-title">{job.title}</h3>
          <div className="job-card-company">
            <span>{job.company}</span>
            {job.verified && (
              <BadgeCheck size={14} className="verified-icon" title="Verified employer" />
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
          <IndianRupee size={13} />
          {formatSalary(job.salaryMinLPA, job.salaryMaxLPA).replace('₹', '')}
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
          ) : job.activelyHiring ? (
            <span className="badge badge-hiring">
              <Zap size={11} />
              Actively hiring
            </span>
          ) : null}
          {job.featured && <span className="badge badge-featured">Featured</span>}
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
