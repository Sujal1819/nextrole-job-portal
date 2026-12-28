/**
 * Small helper functions for formatting dates and salaries cleanly.
 */
export function formatRelativeTime(isoDate) {
  if (!isoDate) return 'Recently';
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return '1d ago';
  if (days < 30) return `${days}d ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

export function formatSalary(minLPA, maxLPA) {
  const min = Number(minLPA) || 0;
  const max = Number(maxLPA) || 0;
  if (!min && !max) return 'Not disclosed';
  if (min && max) return `₹${min}–${max} LPA`;
  if (min) return `₹${min}+ LPA`;
  return `Up to ₹${max} LPA`;
}
