import { useState } from 'react';
import Avatar from './Avatar';
import ChatMenu from './ChatMenu';
import SettingsMenu from './SettingsMenu';
import {
  filterChatsForUser,
  getChatAvatar,
  getChatDisplayName,
} from '../utils/chatHelpers';
import { Icon, IconButton } from './Icons';

function formatTime(date) {
  if (!date) return '';
  const d = new Date(date);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function getMessagePreview(chat, currentUserId) {
  const lm = chat.lastMessage;
  if (!lm) return 'No messages yet';
  if (lm.deletedForEveryone) return 'This message was deleted';

  let body = lm.content;
  if (!body && lm.type && lm.type !== 'text') {
    const labels = { image: 'Photo', video: 'Video', audio: 'Audio', voice: 'Voice message', document: 'Document' };
    body = labels[lm.type] || lm.type;
  }
  if (!body) body = 'Message';

  const senderId = lm.sender?._id || lm.sender;
  const senderName = lm.sender?.name;
  if (chat.isGroup && senderName) {
    const prefix = String(senderId) === String(currentUserId) ? 'You' : senderName;
    return `${prefix}: ${body}`;
  }
  if (String(senderId) === String(currentUserId)) return `You: ${body}`;
  return body;
}

export default function Sidebar({
  chats,
  activeChat,
  onSelectChat,
  onNewChat,
  onOpenProfile,
  onOpenPrivacy,
  onLogout,
  onOpenNotifications,
  onOpenFriendRequests,
  onChatAction,
  user,
  notifCount,
  friendRequestCount,
}) {
  const [search, setSearch] = useState('');
  const [menuChat, setMenuChat] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [filter, setFilter] = useState('all');

  const myChats = filterChatsForUser(chats, user?._id);

  const filtered = myChats.filter((c) => {
    const name = getChatDisplayName(c, user?._id).toLowerCase();
    const matchSearch = name.includes(search.toLowerCase());
    if (filter === 'archived') return matchSearch && c.isArchived;
    if (filter === 'all') return matchSearch && !c.isArchived;
    return matchSearch;
  });

  return (
    <aside className="sidebar">
      <header className="sidebar-header">
        <Avatar src={user?.avatar} name={user?.name} size={40} />
        <div className="sidebar-user-name">
          <strong>{user?.name || 'You'}</strong>
          <span className="you-badge">Logged in</span>
        </div>
        <div className="sidebar-actions">
          <div className="icon-with-badge">
            <IconButton icon="bell" title="Notifications" onClick={onOpenNotifications} />
            {notifCount > 0 && <span className="badge-count">{notifCount > 9 ? '9+' : notifCount}</span>}
          </div>
          <div className="icon-with-badge">
            <IconButton icon="userAdd" title="Friend requests" onClick={onOpenFriendRequests} />
            {friendRequestCount > 0 && (
              <span className="badge-count">{friendRequestCount > 9 ? '9+' : friendRequestCount}</span>
            )}
          </div>
          <IconButton icon="plus" title="New chat" onClick={onNewChat} />
          <div className="menu-anchor">
            <IconButton
              icon="more"
              title="Settings"
              onClick={() => setShowSettings((s) => !s)}
            />
            {showSettings && (
              <SettingsMenu
                onClose={() => setShowSettings(false)}
                onProfile={onOpenProfile}
                onPrivacy={onOpenPrivacy}
                onLogout={onLogout}
              />
            )}
          </div>
        </div>
      </header>

      <div className="search-box">
        <input
          placeholder="Search chats"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="filter-tabs">
        <button className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>All</button>
        <button className={filter === 'archived' ? 'active' : ''} onClick={() => setFilter('archived')}>Archived</button>
      </div>

      <p className="section-label">Your chats</p>
      <div className="chat-list">
        {filtered.length === 0 && (
          <p className="empty-chats-hint">No chats yet. Add a friend, then tap + to message.</p>
        )}
        {filtered.map((chat) => (
          <div
            key={chat._id}
            className={`chat-item ${activeChat?._id === chat._id ? 'active' : ''} ${chat.isPinned ? 'pinned' : ''}`}
            onClick={() => onSelectChat(chat)}
            onContextMenu={(e) => {
              e.preventDefault();
              setMenuChat(chat);
            }}
          >
            <Avatar src={getChatAvatar(chat, user?._id)} name={getChatDisplayName(chat, user?._id)} size={48} />
            <div className="chat-item-info">
              <div className="chat-item-top">
                <span className="chat-name">{getChatDisplayName(chat, user?._id)}</span>
                <span className="chat-time">{formatTime(chat.lastMessage?.createdAt || chat.updatedAt)}</span>
              </div>
              <div className="chat-item-bottom">
                <span className="chat-preview">
                  {chat.isMuted && <Icon name="mute" size={14} className="inline-icon" />}
                  {getMessagePreview(chat, user?._id)}
                </span>
                {chat.isPinned && <Icon name="pin" size={14} className="pin-badge-icon" />}
              </div>
            </div>
            <button
              type="button"
              className="chat-menu-btn"
              title="Chat options"
              onClick={(e) => {
                e.stopPropagation();
                setMenuChat(menuChat?._id === chat._id ? null : chat);
              }}
            >
              <Icon name="more" size={20} />
            </button>
            {menuChat?._id === chat._id && (
              <ChatMenu
                chat={chat}
                onPin={() => onChatAction('pin', chat)}
                onMute={(h) => onChatAction('mute', chat, h)}
                onArchive={() => onChatAction('archive', chat)}
                onDelete={() => onChatAction('delete', chat)}
                onBlock={!chat.isGroup ? () => onChatAction('block', chat) : null}
                onClose={() => setMenuChat(null)}
              />
            )}
          </div>
        ))}
      </div>
    </aside>
  );
}
