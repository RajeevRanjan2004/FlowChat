import { Icon } from './Icons';

function MenuItem({ icon, label, danger, onClick }) {
  return (
    <button type="button" className={danger ? 'danger' : ''} onClick={onClick}>
      <Icon name={icon} size={18} />
      <span>{label}</span>
    </button>
  );
}

export default function MessageMenu({ isMine, onReply, onStar, onDeleteMe, onDeleteEveryone, onClose }) {
  return (
    <div className="dropdown-menu message-menu wa-menu" onMouseLeave={onClose}>
      <MenuItem icon="reply" label="Reply" onClick={() => { onReply(); onClose(); }} />
      <MenuItem icon="star" label="Star message" onClick={() => { onStar(); onClose(); }} />
      <MenuItem
        icon="trash"
        label="Delete for me"
        onClick={() => { onDeleteMe(); onClose(); }}
      />
      {isMine && (
        <MenuItem
          icon="trash"
          label="Delete for everyone"
          danger
          onClick={() => { onDeleteEveryone(); onClose(); }}
        />
      )}
    </div>
  );
}
