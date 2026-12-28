import React, { useState } from 'react';
import { X, Plus, Loader2 } from 'lucide-react';

/**
 * Recruiter "Post a Job" Modal
 * Automatically pre-fills company name & industry if user is enrolled as a company.
 */
export default function PostJobModal({ profile, onClose, onCreate }) {
  const [form, setForm] = useState({
    title: '',
    company: profile?.role === 'company' ? profile.companyName || '' : '',
    location: profile?.role === 'company' ? profile.companyLocation || '' : '',
    workMode: 'Hybrid',
    jobType: 'Full-time',
    experienceLevel: '1-3 yrs',
    salaryMinLPA: '8',
    salaryMaxLPA: '14',
    industry: profile?.role === 'company' ? profile.companyIndustry || 'Technology' : 'Technology',
    companySize: profile?.role === 'company' ? profile.companySize || 'Growing Team' : 'Growing Team',
    skills: 'React.js, Node.js, Firebase',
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
    setSubmitting(true);

    try {
      await onCreate({
        title: form.title,
        company: form.company,
        location: form.location,
        workMode: form.workMode,
        jobType: form.jobType,
        experienceLevel: form.experienceLevel,
        salaryMinLPA: Number(form.salaryMinLPA) || 0,
        salaryMaxLPA: Number(form.salaryMaxLPA) || 0,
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
            <h2 id="post-job-title">Post a New Job</h2>
            <p className="modal-subtitle">
              All candidate applications will be delivered straight to your Company Hub.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="modal-form">
          {error && <div className="form-error">{error}</div>}

          <div className="form-grid-2">
            <label className="form-field">
              <span>Job Title *</span>
              <input
                type="text"
                name="title"
                required
                placeholder="e.g. Junior React Developer"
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
                placeholder="e.g. Acme Tech"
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
                placeholder="Bengaluru / Remote"
                value={form.location}
                onChange={handleChange}
              />
            </label>

            <label className="form-field">
              <span>Work Mode</span>
              <select name="workMode" value={form.workMode} onChange={handleChange}>
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="On-site">On-site</option>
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
              <span>Industry</span>
              <input
                type="text"
                name="industry"
                placeholder="Fintech, SaaS, E-commerce..."
                value={form.industry}
                onChange={handleChange}
              />
            </label>

            <label className="form-field">
              <span>Skills (comma separated)</span>
              <input
                type="text"
                name="skills"
                placeholder="React.js, Node.js, Firebase"
                value={form.skills}
                onChange={handleChange}
              />
            </label>
          </div>

          <label className="form-field">
            <span>Role Summary *</span>
            <textarea
              name="summary"
              required
              rows={3}
              placeholder="Briefly describe what the candidate will work on..."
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
                placeholder={'Build responsive React screens\nConnect Node.js APIs'}
                value={form.responsibilitiesText}
                onChange={handleChange}
              />
            </label>

            <label className="form-field">
              <span>Requirements (one per line)</span>
              <textarea
                name="requirementsText"
                rows={3}
                placeholder={'Good basics of HTML, CSS, JS\nFamiliarity with Git'}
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
              <span>{submitting ? 'Publishing...' : 'Publish Job'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
