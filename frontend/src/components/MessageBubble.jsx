import { useState, useRef, useEffect } from 'react';
import MessageMenu from './MessageMenu';
import { Icon } from './Icons';

export default function MessageBubble({
  message,
  isMine,
  showRead,
  showSenderName,
  onReply,
  onStar,
  onDeleteMe,
  onDeleteEveryone,
}) {
  const senderName = message.sender?.name || 'User';
  const [menuOpen, setMenuOpen] = useState(false);
  const bubbleRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e) => {
      if (bubbleRef.current && !bubbleRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, [menuOpen]);

  const renderContent = () => {
    if (message.deletedForEveryone) {
      return <span className="deleted-msg">This message was deleted</span>;
    }

    switch (message.type) {
      case 'image':
        return <img src={message.mediaUrl} alt="" className="msg-media" />;
      case 'video':
        return <video src={message.mediaUrl} controls className="msg-media" />;
      case 'audio':
      case 'voice':
        return <audio src={message.mediaUrl} controls />;
      case 'document':
        return (
          <a href={message.mediaUrl} target="_blank" rel="noreferrer" className="doc-link">
            <Icon name="attach" size={16} /> {message.mediaName || 'Document'}
          </a>
        );
      default:
        return <span>{message.content}</span>;
    }
  };

  const readCount = message.readBy?.length || 0;

  return (
    <div
      ref={bubbleRef}
      className={`message-bubble ${isMine ? 'mine' : 'theirs'}`}
      onContextMenu={(e) => {
        e.preventDefault();
        setMenuOpen(true);
      }}
    >
      <button
        type="button"
        className="msg-menu-trigger"
        title="Message options"
        onClick={(e) => {
          e.stopPropagation();
          setMenuOpen((o) => !o);
        }}
      >
        <Icon name="more" size={16} />
      </button>

      {message.replyTo && (
        <div className="reply-preview">
          <strong>{message.replyTo.sender?.name || 'Reply'}</strong>
          <span>{message.replyTo.content || message.replyTo.type}</span>
        </div>
      )}
      {message.forwarded && <div className="forwarded-label">Forwarded</div>}
      {showSenderName && !isMine && <div className="msg-sender-name">{senderName}</div>}
      {renderContent()}
      <div className="msg-meta">
        <span className="msg-time">
          {new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
        {isMine && showRead && <span className="read-status">{readCount > 1 ? '✓✓' : '✓'}</span>}
      </div>
      {menuOpen && (
        <MessageMenu
          isMine={isMine}
          onReply={() => onReply(message)}
          onStar={() => onStar(message)}
          onDeleteMe={() => onDeleteMe(message)}
          onDeleteEveryone={() => onDeleteEveryone(message)}
          onClose={() => setMenuOpen(false)}
        />
      )}
    </div>
  );
}
