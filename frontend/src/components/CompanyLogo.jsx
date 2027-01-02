import React, { useState } from 'react';

/**
 * Displays a real company logo when available, falling back cleanly
 * to the company's colored monogram square if missing or broken.
 */
export default function CompanyLogo({ name, initials, logoUrl, accentColor, size = 'md' }) {
  const [failed, setFailed] = useState(false);
  const sizeClass = size === 'lg' ? 'company-avatar lg' : 'company-avatar';

  if (logoUrl && !failed) {
    return (
      <div className={`${sizeClass} company-logo-wrap`}>
        <img
          src={logoUrl}
          alt={`${name || 'Company'} logo`}
          loading="lazy"
          onError={() => setFailed(true)}
        />
      </div>
    );
  }

  return (
    <div
      className={sizeClass}
      style={{ backgroundColor: accentColor || '#0A66C2' }}
      aria-hidden="true"
    >
      {initials || String(name || 'CO').slice(0, 2).toUpperCase()}
    </div>
  );
}
