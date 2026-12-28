import React, { useState, useEffect } from 'react';
import {
  User,
  Building2,
  Save,
  Loader2,
  CheckCircle2,
  ArrowRight,
  LogOut,
  ShieldCheck,
} from 'lucide-react';

/**
 * ProfileView — Dedicated editable profile for every signed-in user.
 * Supports two roles:
 *   - Job Seeker: details are auto-attached when clicking Easy Apply.
 *   - Company / Recruiter: enrolls the company so applicants arrive directly in Company Hub.
 */
export default function ProfileView({
  profile,
  authUser,
  onSaveProfile,
  onOpenCompanyHub,
  onSignOut,
}) {
  const [form, setForm] = useState({
    role: 'candidate',
    fullName: '',
    email: '',
    phone: '',
    headline: '',
    location: '',
    experienceLevel: 'Fresher',
    skills: '',
    bio: '',
    resumeUrl: '',
    linkedinUrl: '',
    githubUrl: '',
    companyName: '',
    companyIndustry: '',
    companySize: '',
    companyWebsite: '',
    companyLocation: '',
    companyDescription: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (profile) {
      setForm({
        role: profile.role || 'candidate',
        fullName: profile.fullName || '',
        email: profile.email || '',
        phone: profile.phone || '',
        headline: profile.headline || '',
        location: profile.location || '',
        experienceLevel: profile.experienceLevel || 'Fresher',
        skills: Array.isArray(profile.skills) ? profile.skills.join(', ') : '',
        bio: profile.bio || '',
        resumeUrl: profile.resumeUrl || '',
        linkedinUrl: profile.linkedinUrl || '',
        githubUrl: profile.githubUrl || '',
        companyName: profile.companyName || '',
        companyIndustry: profile.companyIndustry || '',
        companySize: profile.companySize || '',
        companyWebsite: profile.companyWebsite || '',
        companyLocation: profile.companyLocation || '',
        companyDescription: profile.companyDescription || '',
      });
    }
  }, [profile]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSaveProfile({
        ...form,
        skills: form.skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
    } catch (err) {
      setError(err.message || 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  // Simple profile completeness percentage
  const fieldsToCheck =
    form.role === 'company'
      ? [form.fullName, form.email, form.phone, form.companyName, form.companyIndustry, form.companyLocation]
      : [form.fullName, form.email, form.phone, form.headline, form.skills, form.resumeUrl];
  const filledCount = fieldsToCheck.filter((v) => String(v || '').trim()).length;
  const completeness = Math.round((filledCount / fieldsToCheck.length) * 100);

  const initials = (form.fullName || form.companyName || authUser?.phoneNumber || 'U')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <section className="container page-section">
      <div className="profile-layout">
        {/* Summary Sidebar */}
        <aside className="profile-summary-card">
          <div className="profile-avatar-lg">
            {profile?.photoURL ? (
              <img src={profile.photoURL} alt={form.fullName || 'Profile'} />
            ) : (
              <span>{initials}</span>
            )}
          </div>
          <h3>{form.fullName || 'Complete your profile'}</h3>
          <p className="profile-role-badge">
            {form.role === 'company' ? (
              <>
                <Building2 size={13} /> Enrolled Company Account
              </>
            ) : (
              <>
                <User size={13} /> Job Seeker Profile
              </>
            )}
          </p>

          <div className="profile-verified-line">
            <ShieldCheck size={14} />
            <span>
              Signed in via{' '}
              <strong>
                {authUser?.provider?.includes('phone')
                  ? 'Phone OTP'
                  : authUser?.provider?.includes('google')
                    ? 'Google'
                    : 'Firebase'}
              </strong>
            </span>
          </div>

          <div className="completion-block">
            <div className="completion-top">
              <span>Profile completeness</span>
              <strong>{completeness}%</strong>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${completeness}%` }} />
            </div>
          </div>

          {form.role === 'company' && profile?.companyName && (
            <button
              type="button"
              className="btn btn-primary btn-block"
              onClick={onOpenCompanyHub}
            >
              <span>Open Company Hub</span>
              <ArrowRight size={15} />
            </button>
          )}

          <button type="button" className="btn btn-secondary btn-block" onClick={onSignOut}>
            <LogOut size={15} />
            <span>Sign Out</span>
          </button>
        </aside>

        {/* Editable Profile Form */}
        <form className="profile-form-card" onSubmit={handleSubmit}>
          <div className="profile-form-head">
            <div>
              <h2>Your Profile</h2>
              <p>
                Keep your info up to date—when you apply, your full profile goes straight to the
                company.
              </p>
            </div>
          </div>

          {error && <div className="form-error">{error}</div>}

          {/* Role Toggle */}
          <div className="role-selector">
            <button
              type="button"
              className={`role-card ${form.role === 'candidate' ? 'active' : ''}`}
              onClick={() => setForm((prev) => ({ ...prev, role: 'candidate' }))}
            >
              <User size={20} />
              <div>
                <strong>Job Seeker</strong>
                <span>Apply to roles &amp; share profile with companies</span>
              </div>
              {form.role === 'candidate' && <CheckCircle2 size={18} className="role-check" />}
            </button>

            <button
              type="button"
              className={`role-card ${form.role === 'company' ? 'active' : ''}`}
              onClick={() => setForm((prev) => ({ ...prev, role: 'company' }))}
            >
              <Building2 size={20} />
              <div>
                <strong>Enroll Company / Recruiter</strong>
                <span>Post jobs &amp; receive applicant data directly</span>
              </div>
              {form.role === 'company' && <CheckCircle2 size={18} className="role-check" />}
            </button>
          </div>

          {/* Common Personal / Contact Info */}
          <div className="profile-section-divider">Contact Details</div>
          <div className="form-grid-3">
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
              <span>Email Address</span>
              <input
                type="email"
                name="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
              />
            </label>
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
          </div>

          {/* Candidate Fields */}
          {form.role === 'candidate' && (
            <>
              <div className="profile-section-divider">Career &amp; Resume Details</div>
              <div className="form-grid-2">
                <label className="form-field">
                  <span>Professional Headline</span>
                  <input
                    type="text"
                    name="headline"
                    placeholder="e.g. Aspiring Full-Stack Developer (React + Node)"
                    value={form.headline}
                    onChange={handleChange}
                  />
                </label>
                <label className="form-field">
                  <span>Current Location</span>
                  <input
                    type="text"
                    name="location"
                    placeholder="e.g. Bengaluru, India"
                    value={form.location}
                    onChange={handleChange}
                  />
                </label>
              </div>

              <div className="form-grid-2">
                <label className="form-field">
                  <span>Experience Level</span>
                  <select
                    name="experienceLevel"
                    value={form.experienceLevel}
                    onChange={handleChange}
                  >
                    <option value="Fresher">Fresher (0-1 yr)</option>
                    <option value="1-3 yrs">1-3 years</option>
                    <option value="2-5 yrs">2-5 years</option>
                    <option value="3-5 yrs">3-5 years</option>
                    <option value="5+ yrs">5+ years</option>
                  </select>
                </label>
                <label className="form-field">
                  <span>Skills (comma separated)</span>
                  <input
                    type="text"
                    name="skills"
                    placeholder="HTML, CSS, JavaScript, React.js, Node.js, Firebase"
                    value={form.skills}
                    onChange={handleChange}
                  />
                </label>
              </div>

              <label className="form-field">
                <span>Short Bio / About You</span>
                <textarea
                  name="bio"
                  rows={3}
                  placeholder="Tell recruiters about your projects, goals, and strengths..."
                  value={form.bio}
                  onChange={handleChange}
                />
              </label>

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
                  <span>GitHub / Portfolio URL</span>
                  <input
                    type="url"
                    name="githubUrl"
                    placeholder="https://github.com/..."
                    value={form.githubUrl}
                    onChange={handleChange}
                  />
                </label>
              </div>
            </>
          )}

          {/* Company Enrollment Fields */}
          {form.role === 'company' && (
            <>
              <div className="profile-section-divider">Company Enrollment Details</div>
              <div className="form-grid-2">
                <label className="form-field">
                  <span>Company Name *</span>
                  <input
                    type="text"
                    name="companyName"
                    required
                    placeholder="e.g. Acme Labs"
                    value={form.companyName}
                    onChange={handleChange}
                  />
                </label>
                <label className="form-field">
                  <span>Industry</span>
                  <input
                    type="text"
                    name="companyIndustry"
                    placeholder="e.g. Fintech, SaaS, E-commerce"
                    value={form.companyIndustry}
                    onChange={handleChange}
                  />
                </label>
              </div>

              <div className="form-grid-3">
                <label className="form-field">
                  <span>Company Size</span>
                  <input
                    type="text"
                    name="companySize"
                    placeholder="e.g. 50 - 200 employees"
                    value={form.companySize}
                    onChange={handleChange}
                  />
                </label>
                <label className="form-field">
                  <span>HQ Location</span>
                  <input
                    type="text"
                    name="companyLocation"
                    placeholder="e.g. Bengaluru, India"
                    value={form.companyLocation}
                    onChange={handleChange}
                  />
                </label>
                <label className="form-field">
                  <span>Company Website</span>
                  <input
                    type="url"
                    name="companyWebsite"
                    placeholder="https://yourcompany.com"
                    value={form.companyWebsite}
                    onChange={handleChange}
                  />
                </label>
              </div>

              <label className="form-field">
                <span>About Your Company</span>
                <textarea
                  name="companyDescription"
                  rows={3}
                  placeholder="Describe your mission, team culture, and what you're hiring for..."
                  value={form.companyDescription}
                  onChange={handleChange}
                />
              </label>
            </>
          )}

          <div className="profile-form-footer">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <Loader2 size={15} className="spin" /> : <Save size={15} />}
              <span>
                {saving
                  ? 'Saving...'
                  : form.role === 'company'
                    ? 'Save & Enroll Company'
                    : 'Save Profile'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
