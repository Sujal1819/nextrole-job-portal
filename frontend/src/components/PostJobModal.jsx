import React, { useState } from 'react';
import { X, Plus, Loader2, Building2 } from 'lucide-react';

export default function PostJobModal({ profile, onClose, onCreate, onOpenProfile }) {
  const isEnrolledCompany = profile?.role === 'company' && Boolean(profile?.companyName?.trim());

  const [form, setForm] = useState({
    title: '',
    company: isEnrolledCompany ? profile.companyName : '',
    location: isEnrolledCompany ? profile.companyLocation || '' : '',
    workMode: 'Hybrid',
    jobType: 'Full-time',
    experienceLevel: '1-3 yrs',
    salaryMinLPA: '4',
    salaryMaxLPA: '8',
    industry: isEnrolledCompany ? profile.companyIndustry || 'Technology' : 'Technology',
    companySize: isEnrolledCompany ? profile.companySize || 'Growing Team' : 'Growing Team',
    skills: '',
    summary: '',
    responsibilitiesText: '',
    requirementsText: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.title.trim().length < 4) {
      setError('Please enter a clear job title (at least 4 characters).');
      return;
    }
    if (form.company.trim().length < 2) {
      setError('Please enter your official company or organization name.');
      return;
    }
    if (form.summary.trim().length < 25) {
      setError('Please write a detailed role summary (at least 25 characters) so candidates understand the work.');
      return;
    }
    const minSal = Number(form.salaryMinLPA) || 0;
    const maxSal = Number(form.salaryMaxLPA) || 0;
    if (minSal > 0 && maxSal > 0 && minSal > maxSal) {
      setError('Minimum salary cannot be greater than maximum salary.');
      return;
    }

    setSubmitting(true);
    try {
      await onCreate({
        title: form.title,
        company: form.company,
        location: form.location,
        workMode: form.workMode,
        jobType: form.jobType,
        experienceLevel: form.experienceLevel,
        salaryMinLPA: minSal,
        salaryMaxLPA: maxSal,
        industry: form.industry,
        companySize: form.companySize,
        skills: form.skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        summary: form.summary,
        responsibilities: form.responsibilitiesText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean),
        requirements: form.requirementsText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean),
      });
    } catch (err) {
      setError(err.message || 'Could not publish job listing.');
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-card modal-lg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="post-job-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2 id="post-job-title">Post a New Job Opening</h2>
            <p className="modal-subtitle">
              Hiring for your business or team? Candidate applications arrive directly in your Company Hub.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="modal-form">
          {!isEnrolledCompany && (
            <div className="info-banner">
              <Building2 size={16} />
              <div>
                <strong>Employer Tip:</strong> Enroll your organization in{' '}
                {onOpenProfile ? (
                  <button
                    type="button"
                    className="inline-reset-btn"
                    onClick={() => {
                      onClose();
                      onOpenProfile();
                    }}
                  >
                    My Profile → Company Account
                  </button>
                ) : (
                  <span>My Profile → Company Account</span>
                )}{' '}
                to get an <strong>Enrolled</strong> badge and auto-fill company details.
              </div>
            </div>
          )}

          {error && <div className="form-error">{error}</div>}

          <div className="form-grid-2">
            <label className="form-field">
              <span>Job Title *</span>
              <input
                type="text"
                name="title"
                required
                placeholder="e.g. Sales Executive / React Developer"
                value={form.title}
                onChange={handleChange}
              />
            </label>

            <label className="form-field">
              <span>Company Name *</span>
              <input
                type="text"
                name="company"
                required
                placeholder="e.g. Insys Software Solutions"
                value={form.company}
                onChange={handleChange}
              />
            </label>
          </div>

          <div className="form-grid-3">
            <label className="form-field">
              <span>Location *</span>
              <input
                type="text"
                name="location"
                required
                placeholder="Sangli / Pune / Remote"
                value={form.location}
                onChange={handleChange}
              />
            </label>

            <label className="form-field">
              <span>Work Mode</span>
              <select name="workMode" value={form.workMode} onChange={handleChange}>
                <option value="On-site">On-site</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Remote">Remote</option>
              </select>
            </label>

            <label className="form-field">
              <span>Job Type</span>
              <select name="jobType" value={form.jobType} onChange={handleChange}>
                <option value="Full-time">Full-time</option>
                <option value="Internship">Internship</option>
                <option value="Contract">Contract</option>
              </select>
            </label>
          </div>

          <div className="form-grid-3">
            <label className="form-field">
              <span>Experience Level</span>
              <select
                name="experienceLevel"
                value={form.experienceLevel}
                onChange={handleChange}
              >
                <option value="Fresher">Fresher</option>
                <option value="1-3 yrs">1-3 yrs</option>
                <option value="2-5 yrs">2-5 yrs</option>
                <option value="3-5 yrs">3-5 yrs</option>
                <option value="5+ yrs">5+ yrs</option>
              </select>
            </label>

            <label className="form-field">
              <span>Min Salary (LPA)</span>
              <input
                type="number"
                name="salaryMinLPA"
                min="0"
                value={form.salaryMinLPA}
                onChange={handleChange}
              />
            </label>

            <label className="form-field">
              <span>Max Salary (LPA)</span>
              <input
                type="number"
                name="salaryMaxLPA"
                min="0"
                value={form.salaryMaxLPA}
                onChange={handleChange}
              />
            </label>
          </div>

          <div className="form-grid-2">
            <label className="form-field">
              <span>Department / Category</span>
              <select name="industry" value={form.industry} onChange={handleChange}>
                <option value="Technology">Technology</option>
                <option value="Sales & Marketing">Sales &amp; Marketing</option>
                <option value="Finance & Accounting">Finance &amp; Accounting</option>
                <option value="Operations & HR">Operations &amp; HR</option>
                <option value="Engineering & Manufacturing">Engineering &amp; Manufacturing</option>
              </select>
            </label>

            <label className="form-field">
              <span>Key Skills (comma separated)</span>
              <input
                type="text"
                name="skills"
                placeholder="Communication, Excel, React.js..."
                value={form.skills}
                onChange={handleChange}
              />
            </label>
          </div>

          <label className="form-field">
            <span>Role Summary * (minimum 25 characters)</span>
            <textarea
              name="summary"
              required
              rows={3}
              placeholder="Describe daily responsibilities, team, and ideal candidate..."
              value={form.summary}
              onChange={handleChange}
            />
          </label>

          <div className="form-grid-2">
            <label className="form-field">
              <span>Responsibilities (one per line)</span>
              <textarea
                name="responsibilitiesText"
                rows={3}
                placeholder={'Manage client follow-ups\nCoordinate with operations team'}
                value={form.responsibilitiesText}
                onChange={handleChange}
              />
            </label>

            <label className="form-field">
              <span>Requirements (one per line)</span>
              <textarea
                name="requirementsText"
                rows={3}
                placeholder={'Graduate in any stream\nGood communication skills'}
                value={form.requirementsText}
                onChange={handleChange}
              />
            </label>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? <Loader2 size={15} className="spin" /> : <Plus size={15} />}
              <span>{submitting ? 'Publishing...' : 'Submit Job'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
