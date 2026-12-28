import React, { useState } from 'react';
import { X, Send, Loader2, ShieldCheck } from 'lucide-react';

/**
 * Easy Apply Modal
 * Pre-fills directly from the signed-in user's profile and delivers the full
 * candidate profile straight into the enrolled company's Applicants Inbox.
 */
export default function ApplyModal({ job, profile, onClose, onSubmit }) {
  const [form, setForm] = useState({
    fullName: profile?.fullName || '',
    email: profile?.email || '',
    phone: profile?.phone || '',
    headline: profile?.headline || '',
    candidateLocation: profile?.location || '',
    experience:
      profile?.experienceLevel ||
      (job?.experienceLevel === 'Fresher' ? 'Fresher' : '1-3 yrs'),
    skills: Array.isArray(profile?.skills) ? profile.skills.join(', ') : '',
    resumeUrl: profile?.resumeUrl || '',
    linkedinUrl: profile?.linkedinUrl || '',
    githubUrl: profile?.githubUrl || '',
    bio: profile?.bio || '',
    coverNote: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!job) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onSubmit({
        jobId: job.id,
        ...form,
        skills: form.skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
    } catch (err) {
      setError(err.message || 'Could not submit your application.');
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
        aria-labelledby="apply-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2 id="apply-modal-title">Apply to {job.company}</h2>
            <p className="modal-subtitle">
              {job.title} · {job.location}
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="modal-form">
          <div className="info-banner compact">
            <ShieldCheck size={16} />
            <span>
              Your profile details below are sent directly to <strong>{job.company}</strong>&apos;s
              Recruiting Hub.
            </span>
          </div>

          {error && <div className="form-error">{error}</div>}

          <div className="form-grid-2">
            <label className="form-field">
              <span>Full Name *</span>
              <input
                type="text"
                name="fullName"
                required
                placeholder="e.g. Sujal Sharma"
                value={form.fullName}
                onChange={handleChange}
              />
            </label>

            <label className="form-field">
              <span>Email Address *</span>
              <input
                type="email"
                name="email"
                required
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
              />
            </label>
          </div>

          <div className="form-grid-3">
            <label className="form-field">
              <span>Phone Number</span>
              <input
                type="tel"
                name="phone"
                placeholder="+91 98765 43210"
                value={form.phone}
                onChange={handleChange}
              />
            </label>

            <label className="form-field">
              <span>Location</span>
              <input
                type="text"
                name="candidateLocation"
                placeholder="Bengaluru, India"
                value={form.candidateLocation}
                onChange={handleChange}
              />
            </label>

            <label className="form-field">
              <span>Experience</span>
              <input
                type="text"
                name="experience"
                placeholder="Fresher / 2 yrs"
                value={form.experience}
                onChange={handleChange}
              />
            </label>
          </div>

          <div className="form-grid-2">
            <label className="form-field">
              <span>Headline</span>
              <input
                type="text"
                name="headline"
                placeholder="e.g. React & Node.js Developer"
                value={form.headline}
                onChange={handleChange}
              />
            </label>

            <label className="form-field">
              <span>Key Skills (comma separated)</span>
              <input
                type="text"
                name="skills"
                placeholder="React.js, Node.js, Firebase"
                value={form.skills}
                onChange={handleChange}
              />
            </label>
          </div>

          <div className="form-grid-3">
            <label className="form-field">
              <span>Resume URL</span>
              <input
                type="url"
                name="resumeUrl"
                placeholder="https://drive.google.com/..."
                value={form.resumeUrl}
                onChange={handleChange}
              />
            </label>
            <label className="form-field">
              <span>LinkedIn URL</span>
              <input
                type="url"
                name="linkedinUrl"
                placeholder="https://linkedin.com/in/..."
                value={form.linkedinUrl}
                onChange={handleChange}
              />
            </label>
            <label className="form-field">
              <span>GitHub URL</span>
              <input
                type="url"
                name="githubUrl"
                placeholder="https://github.com/..."
                value={form.githubUrl}
                onChange={handleChange}
              />
            </label>
          </div>

          <label className="form-field">
            <span>Short Note to Recruiter</span>
            <textarea
              name="coverNote"
              rows={3}
              placeholder="Share why you're excited about this role..."
              value={form.coverNote}
              onChange={handleChange}
            />
          </label>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? <Loader2 size={15} className="spin" /> : <Send size={15} />}
              <span>{submitting ? 'Sending...' : 'Send Application'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
