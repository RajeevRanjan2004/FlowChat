import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { userApi } from '../api';
import Avatar from './Avatar';
import { IconButton } from './Icons';

export default function ProfilePanel({ onClose, onOpenPrivacy }) {
  const { user, token, updateUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [about, setAbout] = useState(user?.about || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [avatarFile, setAvatarFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const handleSave = async () => {
    setSaving(true);
    setMsg('');
    try {
      const fd = new FormData();
      fd.append('name', name);
      fd.append('about', about);
      fd.append('phone', phone);
      if (avatarFile) fd.append('avatar', avatarFile);
      const data = await userApi.updateProfile(token, fd);
      updateUser(data.user);
      setAvatarFile(null);
      setMsg('Profile updated!');
    } catch (err) {
      setMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="panel-overlay" onClick={onClose}>
      <div className="side-panel" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <IconButton icon="back" title="Back" onClick={onClose} />
          <h3>Profile</h3>
        </div>
        <div className="panel-body">
          <div className="profile-avatar-edit">
            <Avatar src={avatarFile ? URL.createObjectURL(avatarFile) : user?.avatar} name={user?.name} size={96} />
            <label className="btn-secondary">
              Change photo
              <input type="file" accept="image/*" hidden onChange={(e) => setAvatarFile(e.target.files[0])} />
            </label>
          </div>
          <label>Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} />
          <label>About</label>
          <input value={about} onChange={(e) => setAbout(e.target.value)} />
          <label>Phone</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} />
          {msg && <p className="success-msg">{msg}</p>}
          <button className="btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
          <button className="btn-secondary" onClick={onOpenPrivacy}>Privacy Settings</button>
        </div>
      </div>
    </div>
  );
}
