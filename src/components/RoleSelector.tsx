import React from 'react';
import { User, Shield, UserCheck } from 'lucide-react';

export interface UserProfile {
  role: 'admin' | 'sales_rep';
  name: string;
  email: string;
}

export const AVAILABLE_PROFILES: UserProfile[] = [
  { role: 'admin', name: 'System Administrator', email: 'admin@company.com' },
  { role: 'sales_rep', name: 'Alice Smith (Rep)', email: 'alice@company.com' },
  { role: 'sales_rep', name: 'Bob Jones (Rep)', email: 'bob@company.com' },
  { role: 'sales_rep', name: 'Charlie Brown (Rep)', email: 'charlie@company.com' },
  { role: 'sales_rep', name: 'Diana Prince (Rep)', email: 'diana@company.com' },
  { role: 'sales_rep', name: 'Ethan Hunt (Rep)', email: 'ethan@company.com' },
];

interface RoleSelectorProps {
  currentProfile: UserProfile;
  onProfileChange: (profile: UserProfile) => void;
}

export default function RoleSelector({ currentProfile, onProfileChange }: RoleSelectorProps) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(255, 255, 255, 0.03)', border: '1px solid var(--border-color)', padding: '0.5rem 1rem', borderRadius: '10px' }}>
        {currentProfile.role === 'admin' ? (
          <Shield size={16} style={{ color: 'var(--color-primary)' }} />
        ) : (
          <UserCheck size={16} style={{ color: 'var(--color-secondary)' }} />
        )}
        <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', lineHeight: '1.2' }}>
            {currentProfile.name}
          </span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {currentProfile.email}
          </span>
        </div>
      </div>

      <select
        value={currentProfile.email}
        onChange={(e) => {
          const selected = AVAILABLE_PROFILES.find((p) => p.email === e.target.value);
          if (selected) onProfileChange(selected);
        }}
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
          color: 'var(--text-primary)',
          padding: '0.5rem 1rem',
          borderRadius: '10px',
          fontFamily: 'var(--font-sans)',
          fontSize: '0.85rem',
          cursor: 'pointer',
          outline: 'none',
          transition: 'var(--transition-smooth)'
        }}
        onFocus={(e) => e.target.style.borderColor = 'var(--color-primary)'}
        onBlur={(e) => e.target.style.borderColor = 'var(--border-color)'}
      >
        {AVAILABLE_PROFILES.map((p) => (
          <option key={p.email} value={p.email}>
            Login: {p.role === 'admin' ? 'Admin' : p.name.split(' ')[0]}
          </option>
        ))}
      </select>
    </div>
  );
}
