import { Icon } from './Icons';
import { useTheme } from '../context/ThemeContext';

function MenuRow({ icon, label, onClick, danger }) {
  return (
    <button type="button" className={danger ? 'danger' : ''} onClick={onClick}>
      <Icon name={icon} size={18} />
      <span>{label}</span>
    </button>
  );
}

export default function SettingsMenu({ onClose, onProfile, onPrivacy, onLogout }) {
  const { darkMode, toggleDarkMode } = useTheme();

  return (
    <div className="dropdown-menu wa-menu settings-menu" onMouseLeave={onClose}>
      <MenuRow icon="user" label="Profile" onClick={() => { onProfile(); onClose(); }} />
      <MenuRow icon="settings" label="Privacy" onClick={() => { onPrivacy(); onClose(); }} />
      <MenuRow
        icon={darkMode ? 'sun' : 'moon'}
        label={darkMode ? 'Light mode' : 'Dark mode'}
        onClick={() => { toggleDarkMode(); onClose(); }}
      />
      <MenuRow icon="logout" label="Log out" danger onClick={() => { onLogout(); onClose(); }} />
    </div>
  );
}
