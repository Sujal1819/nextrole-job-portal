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

export default function JobCard({ job, isSaved, isApplied, onOpen, onToggleSave }) {
  const handleSaveClick = (e) => {
    e.stopPropagation();
    onToggleSave(job.id);
  };

  const isExternal = Boolean(job.externalApplyUrl);
  const salaryText =
    job.salaryDisplay || formatSalary(job.salaryMinLPA, job.salaryMaxLPA).replace('₹', '');

  return (
    <article className="job-card" onClick={() => onOpen(job)}>
      <div className="job-card-top">
        <CompanyLogo
          name={job.company}
          initials={job.companyInitials}
          logoUrl={job.companyLogoUrl}
          accentColor={job.accentColor}
        />

        <div className="job-card-heading">
          <h3 className="job-card-title">
            <a
              href={`/jobs/${encodeURIComponent(job.id)}`}
              className="job-card-title-link"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onOpen(job);
              }}
            >
              {job.title}
            </a>
          </h3>
          <div className="job-card-company">
            <span className="company-name-wrap-text">{job.company}</span>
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
            <span className="badge badge-hiring">
              <Zap size={11} />
              Hiring • Live Feed
            </span>
          ) : (
            <span className="badge badge-hiring">
              <Zap size={11} />
              Hiring • Direct Apply
            </span>
          )}
          <span className="badge badge-type">{job.jobType}</span>
        </div>

        <div className="job-card-cta-right">
          <span className="posted-time">
            <Clock size={12} />
            {formatRelativeTime(job.postedAt)}
          </span>
          <span className="view-details-cue">
            {isExternal ? (
              <>
                Apply <ExternalLink size={12} />
              </>
            ) : (
              <>
                Details <ArrowRight size={13} />
              </>
            )}
          </span>
        </div>
      </div>
    </article>
  );
}
