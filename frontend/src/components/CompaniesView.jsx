import React from 'react';
import { BadgeCheck, MapPin, Users, ArrowRight, Zap } from 'lucide-react';

/**
 * Top Hiring & Enrolled Companies Directory View
 */
export default function CompaniesView({ companies, onSelectCompany }) {
  return (
    <section className="container page-section">
      <div className="section-header">
        <div>
          <h2>Top &amp; Enrolled Companies</h2>
          <p>Enrolled employers receive candidate profiles directly in their Recruiting Hub.</p>
        </div>
      </div>

      <div className="companies-grid">
        {companies.map((company) => (
          <button
            key={company.name}
            type="button"
            className="company-card"
            onClick={() => onSelectCompany(company.name)}
          >
            <div className="company-card-head">
              <div
                className="company-avatar lg"
                style={{ backgroundColor: company.accentColor || '#0A66C2' }}
              >
                {company.initials}
              </div>
              <div className="company-head-badges">
                {company.enrolled && <span className="badge badge-enrolled">Enrolled</span>}
                {company.activelyHiring && (
                  <span className="badge badge-hiring">
                    <Zap size={11} />
                    Hiring
                  </span>
                )}
              </div>
            </div>

            <div className="company-card-name">
              <span>{company.name}</span>
              {company.verified && <BadgeCheck size={15} className="verified-icon" />}
            </div>

            <p className="company-card-industry">{company.industry || 'Technology'}</p>

            <div className="company-card-meta">
              <span>
                <Users size={13} />
                {company.companySize || 'Growing team'}
              </span>
              <span>
                <MapPin size={13} />
                {company.locations?.[0] || 'Multiple cities'}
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
