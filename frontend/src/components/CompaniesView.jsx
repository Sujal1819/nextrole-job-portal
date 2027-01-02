import React, { useState, useMemo } from 'react';
import { BadgeCheck, MapPin, Users, ArrowRight, Zap, Search, X } from 'lucide-react';
import CompanyLogo from './CompanyLogo';

export default function CompaniesView({ companies, onSelectCompany }) {
  const [query, setQuery] = useState('');
  const [selectedIndustry, setSelectedIndustry] = useState('All');

  const industries = useMemo(() => {
    const set = new Set(['All']);
    companies.forEach((c) => {
      if (c.industry) set.add(c.industry);
    });
    return Array.from(set);
  }, [companies]);

  const filteredCompanies = useMemo(() => {
    const q = query.trim().toLowerCase();
    return companies.filter((c) => {
      if (selectedIndustry !== 'All' && c.industry !== selectedIndustry) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.industry || '').toLowerCase().includes(q) ||
        (c.locations || []).some((loc) => loc.toLowerCase().includes(q))
      );
    });
  }, [companies, query, selectedIndustry]);

  return (
    <section className="container page-section">
      <div className="section-header">
        <div>
          <h2>Active &amp; Enrolled Companies</h2>
          <p>
            Companies marked <strong>Enrolled</strong> receive applications inside NextRole; live
            feed employers open their official application site.
          </p>
        </div>
      </div>

      <div className="companies-toolbar">
        <div className="companies-search-box">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            placeholder="Search company name, city (Sangli, Pune, Bengaluru)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search companies"
          />
          {query && (
            <button
              type="button"
              className="clear-input-btn"
              onClick={() => setQuery('')}
              aria-label="Clear company search"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="pill-options">
          {industries.map((ind) => (
            <button
              key={ind}
              type="button"
              className={`pill-option ${selectedIndustry === ind ? 'active' : ''}`}
              onClick={() => setSelectedIndustry(ind)}
            >
              {ind}
            </button>
          ))}
        </div>
      </div>

      <div className="companies-grid">
        {filteredCompanies.map((company) => (
          <button
            key={company.name}
            type="button"
            className="company-card"
            onClick={() => onSelectCompany(company.name)}
          >
            <div className="company-card-head">
              <CompanyLogo
                name={company.name}
                initials={company.initials}
                logoUrl={company.logoUrl}
                accentColor={company.accentColor}
                size="lg"
              />
              <div className="company-head-badges">
                {company.enrolled && <span className="badge badge-enrolled">Enrolled</span>}
                {(company.activelyHiring || company.openRoles > 0) && (
                  <span className="badge badge-hiring">
                    <Zap size={11} />
                    Hiring
                  </span>
                )}
              </div>
            </div>

            <div className="company-card-name">
              <span className="company-name-wrap-text">{company.name}</span>
              {company.verified && (
                <BadgeCheck size={15} className="verified-icon" title="Verified company" />
              )}
            </div>

            <p className="company-card-industry">{company.industry || 'General'}</p>

            <div className="company-card-meta">
              {company.companySize && (
                <span>
                  <Users size={13} />
                  {company.companySize}
                </span>
              )}
              <span>
                <MapPin size={13} />
                {company.locations?.[0] || 'Multiple locations'}
              </span>
            </div>

            <div className="company-card-footer">
              <span className="open-roles-count">
                {company.openRoles} open {company.openRoles === 1 ? 'role' : 'roles'}
              </span>
              <span className="view-roles-link">
                View jobs <ArrowRight size={14} />
              </span>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}