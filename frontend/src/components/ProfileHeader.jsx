import { useState } from 'react';
import './ProfileHeader.css';

export default function ProfileHeader({ user, stats = [], actions, shareUrl, isOwner = false }) {
  const [copied, setCopied] = useState(false);
  const initial = user.name?.charAt(0).toUpperCase() || 'N';

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <header className="ph">
      <div className="ph__cover" aria-hidden="true" />
      <div className="ph__body">
        <div className="ph__avatar">
          {user.avatarUrl ? <img src={user.avatarUrl} alt="" /> : initial}
        </div>
        <div className="ph__main">
          <h1>{user.name || 'Nourish member'}</h1>
          {user.bio
            ? <p className="ph__bio">{user.bio}</p>
            : isOwner && <p className="ph__bio ph__bio--empty">Add a short bio so people know what you love to cook.</p>}
          <ul className="ph__stats">
            {stats.map((stat) => (
              <li key={stat.label}><strong>{stat.value}</strong> {stat.label}</li>
            ))}
          </ul>
        </div>
        <div className="ph__actions">
          {actions}
          {shareUrl && (
            <button className="ph-btn" type="button" onClick={copyLink} aria-live="polite">
              {copied ? 'Link copied ✓' : 'Share profile'}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}