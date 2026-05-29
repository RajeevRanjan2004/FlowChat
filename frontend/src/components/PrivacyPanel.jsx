import { useState } from 'react';
import { IconButton } from './Icons';
import { useAuth } from '../context/AuthContext';
import { userApi } from '../api';

const OPTIONS = ['everyone', 'contacts', 'nobody'];

export default function PrivacyPanel({ onClose }) {
  const { user, token, updateUser } = useAuth();
  const [privacy, setPrivacy] = useState(user?.privacy || {});
  const [saving, setSaving] = useState(false);

  const handleChange = (key, value) => {
    setPrivacy((p) => ({ ...p, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const data = await userApi.updatePrivacy(token, privacy);
      updateUser(data.user);
      onClose();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="panel-overlay" onClick={onClose}>
      <div className="side-panel" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <IconButton icon="back" title="Back" onClick={onClose} />
          <h3>Privacy</h3>
        </div>
        <div className="panel-body">
          <div className="privacy-item">
            <span>Last seen</span>
            <select value={privacy.lastSeen || 'everyone'} onChange={(e) => handleChange('lastSeen', e.target.value)}>
              {OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
          <div className="privacy-item">
            <span>Profile photo</span>
            <select value={privacy.profilePhoto || 'everyone'} onChange={(e) => handleChange('profilePhoto', e.target.value)}>
              {OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
          <div className="privacy-item">
            <span>About</span>
            <select value={privacy.about || 'everyone'} onChange={(e) => handleChange('about', e.target.value)}>
              {OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
          <div className="privacy-item">
            <span>Read receipts</span>
            <label className="toggle">
              <input
                type="checkbox"
                checked={privacy.readReceipts !== false}
                onChange={(e) => handleChange('readReceipts', e.target.checked)}
              />
              <span />
            </label>
          </div>
          <button className="btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save Privacy'}
          </button>
        </div>
      </div>
    </div>
  );
}
