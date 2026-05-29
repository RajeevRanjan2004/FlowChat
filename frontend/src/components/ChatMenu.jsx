import { Icon } from './Icons';

function MenuItem({ icon, label, danger, onClick }) {
  return (
    <button type="button" className={danger ? 'danger' : ''} onClick={onClick}>
      <Icon name={icon} size={18} />
      <span>{label}</span>
    </button>
  );
}

export default function ChatMenu({ chat, onPin, onMute, onArchive, onDelete, onBlock, onClose }) {
  return (
    <div className="dropdown-menu wa-menu" onMouseLeave={onClose}>
      <MenuItem
        icon="pin"
        label={chat.isPinned ? 'Unpin chat' : 'Pin chat'}
        onClick={() => { onPin(); onClose(); }}
      />
      <MenuItem icon="mute" label="Mute 8 hours" onClick={() => { onMute(8); onClose(); }} />
      <MenuItem icon="speaker" label="Unmute" onClick={() => { onMute(0); onClose(); }} />
      <MenuItem
        icon="archive"
        label={chat.isArchived ? 'Unarchive chat' : 'Archive chat'}
        onClick={() => { onArchive(); onClose(); }}
      />
      {!chat.isGroup && onBlock && (
        <MenuItem
          icon="block"
          label="Block contact"
          danger
          onClick={() => { onBlock(); onClose(); }}
        />
      )}
      <MenuItem
        icon="trash"
        label="Delete chat"
        danger
        onClick={() => { onDelete(); onClose(); }}
      />
    </div>
  );
}
