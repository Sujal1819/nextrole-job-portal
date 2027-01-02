import React from 'react';
import {
  Search,
  MapPin,
  Briefcase,
  Sparkles,
  X,
  RotateCcw,
  Laptop,
  Clock,
  IndianRupee,
  Layers,
} from 'lucide-react';

const TRENDING_TAGS = [
  'Sangli',
  'Kolhapur',
  'Pune',
  'Bengaluru',
  'Sales',
  'Accountant',
  'Remote',
  'Fresher',
];

const CATEGORIES = [
  'All',
  'Technology',
  'Sales & Marketing',
  'Finance & Accounting',
  'Operations & HR',
  'Engineering & Manufacturing',
];

export default function HeroSearch({
  searchInput,
  locationInput,
  filters,
  onSearchChange,
  onLocationChange,
  onFilterChange,
  onResetAll,
  activeFilterCount,
  onSubmit,
  onQuickTag,
  totalJobs,
}) {
  const handleFormSubmit = (e) => {
    e.preventDefault();
    onSubmit();
  };

  const handleSelect = (key, value) => {
    onFilterChange({ ...filters, [key]: value });
  };

  return (
    <section className="hero">
      <div className="container">
        <div className="hero-heading">
          <h1>
            Discover your next <span className="gradient-text">dream role</span>
          </h1>
          <p>
            Explore IT, Sales, Finance, Operations &amp; Engineering jobs across Sangli, Kolhapur, Satara, Pune, Mumbai &amp; Bengaluru.
          </p>
        </div>

        <form className="search-shell" onSubmit={handleFormSubmit} role="search">
          <div className="search-bar">
            <div className="search-field">
              <Search size={18} className="search-icon" />
              <input
                type="text"
                placeholder="Role, skill, department, or company..."
                value={searchInput}
                onChange={(e) => onSearchChange(e.target.value)}
                aria-label="Search job title, skills, or company"
              />
              {searchInput && (
                <button
                  type="button"
                  className="clear-input-btn"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search text"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="search-divider" aria-hidden="true" />

            <div className="search-field">
              <MapPin size={18} className="search-icon" />
              <input
                type="text"
                placeholder="Sangli, Pune, Bengaluru, Remote..."
                value={locationInput}
                onChange={(e) => onLocationChange(e.target.value)}
                aria-label="Location"
              />
              {locationInput && (
                <button
                  type="button"
                  className="clear-input-btn"
                  onClick={() => onLocationChange('')}
                  aria-label="Clear location"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <button type="submit" className="btn btn-primary search-submit">
              <Search size={16} />
              <span>Search Jobs</span>
            </button>
          </div>

          <div className="search-filters-row">
            <label className="inline-filter-pill">
              <Layers size={14} />
              <select
                value={filters.industry || 'All'}
                onChange={(e) => handleSelect('industry', e.target.value)}
                aria-label="Category filter"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'All' ? 'All categories' : cat}
                  </option>
                ))}
              </select>
            </label>

            <label className="inline-filter-pill">
              <Laptop size={14} />
              <select
                value={filters.workMode}
                onChange={(e) => handleSelect('workMode', e.target.value)}
                aria-label="Work mode filter"
              >
                <option value="All">All work modes</option>
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="On-site">On-site</option>
              </select>
            </label>

            <label className="inline-filter-pill">
              <Clock size={14} />
              <select
                value={filters.jobType}
                onChange={(e) => handleSelect('jobType', e.target.value)}
                aria-label="Job type filter"
              >
                <option value="All">All job types</option>
                <option value="Full-time">Full-time</option>
                <option value="Internship">Internship</option>
                <option value="Contract">Contract</option>
              </select>
            </label>

            <label className="inline-filter-pill">
              <Briefcase size={14} />
              <select
                value={filters.experience}
                onChange={(e) => handleSelect('experience', e.target.value)}
                aria-label="Experience level filter"
              >
                <option value="All">Any experience</option>
                <option value="Fresher">Fresher (0-1 yr)</option>
                <option value="1-3 yrs">1-3 years</option>
                <option value="2-5 yrs">2-5 years</option>
                <option value="3-5 yrs">3-5 years</option>
                <option value="5+ yrs">5+ years</option>
              </select>
            </label>

            <label className="inline-filter-pill">
              <IndianRupee size={14} />
              <select
                value={Number(filters.salaryMin) || 0}
                onChange={(e) => handleSelect('salaryMin', Number(e.target.value))}
                aria-label="Minimum salary filter"
              >
                <option value={0}>Any salary</option>
                <option value={3}>₹3+ LPA</option>
                <option value={6}>₹6+ LPA</option>
                <option value={12}>₹12+ LPA</option>
                <option value={20}>₹20+ LPA</option>
              </select>
            </label>

            {filters.company && (
              <button
                type="button"
                className="active-company-chip"
                onClick={() => handleSelect('company', '')}
              >
                <span>{filters.company}</span>
                <X size={13} />
              </button>
            )}

            {activeFilterCount > 0 && (
              <button type="button" className="text-btn reset-filters-inline" onClick={onResetAll}>
                <RotateCcw size={13} />
                <span>Reset ({activeFilterCount})</span>
              </button>
            )}
          </div>
        </form>

        <div className="trending-row">
          <span className="trending-label">
            <Sparkles size={13} />
            Quick filters:
          </span>
          <div className="trending-chips">
            {TRENDING_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                className="chip"
                onClick={() => onQuickTag(tag)}
              >
                {tag}
              </button>
            ))}
          </div>
          {typeof totalJobs === 'number' && (
            <span className="hero-stat">
              <strong>{totalJobs}</strong> active openings
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
