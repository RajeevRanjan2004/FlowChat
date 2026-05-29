import { useState, useEffect } from 'react';
import { userApi, friendApi } from '../api';
import Avatar from './Avatar';
import { IconButton } from './Icons';
import { filterUsersForChat } from '../utils/chatHelpers';

export default function NewChatModal({
  token,
  currentUser,
  onClose,
  onSelectUser,
  onCreateGroup,
  onFriendUpdate,
}) {
  const [tab, setTab] = useState('friends');
  const [query, setQuery] = useState('');
  const [friends, setFriends] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [users, setUsers] = useState([]);
  const [friendStatus, setFriendStatus] = useState({});
  const [loading, setLoading] = useState(true);
  const [groupName, setGroupName] = useState('');
  const [selected, setSelected] = useState([]);

  const myId = currentUser?._id;

  useEffect(() => {
    Promise.all([friendApi.list(token), userApi.list(token)])
      .then(([fData, uData]) => {
        setFriends(fData.friends || []);
        const others = filterUsersForChat(uData.users || [], myId);
        setAllUsers(others);
        setUsers(others);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [token, myId]);

  const loadStatus = async (userId) => {
    if (friendStatus[userId]) return;
    try {
      const data = await friendApi.status(token, userId);
      setFriendStatus((s) => ({ ...s, [userId]: data }));
    } catch {
      setFriendStatus((s) => ({ ...s, [userId]: { status: 'none' } }));
    }
  };

  const filterUsers = (q) => {
    setQuery(q);
    const term = q.trim().toLowerCase();
    if (!term) {
      setUsers(allUsers);
      return;
    }
    setUsers(allUsers.filter((u) => u.name?.toLowerCase().includes(term)));
  };

  const sendRequest = async (userId) => {
    try {
      await friendApi.sendRequest(token, userId);
      setFriendStatus((s) => ({ ...s, [userId]: { status: 'pending_sent' } }));
      onFriendUpdate?.();
      alert('Friend request sent!');
    } catch (err) {
      alert(err.message);
    }
  };

  const toggleSelect = (user) => {
    setSelected((prev) =>
      prev.some((u) => u._id === user._id) ? prev.filter((u) => u._id !== user._id) : [...prev, user]
    );
  };

  const friendIds = new Set(friends.map((f) => f._id));

  return (
    <div className="panel-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>New Chat</h3>
          <IconButton icon="close" title="Close" onClick={onClose} />
        </div>
        <div className="mode-tabs">
          <button className={tab === 'friends' ? 'active' : ''} onClick={() => setTab('friends')}>
            Friends
          </button>
          <button className={tab === 'find' ? 'active' : ''} onClick={() => setTab('find')}>
            Add friend
          </button>
          <button className={tab === 'group' ? 'active' : ''} onClick={() => setTab('group')}>
            Group
          </button>
        </div>

        {tab === 'group' && (
          <input placeholder="Group name" value={groupName} onChange={(e) => setGroupName(e.target.value)} />
        )}

        {tab !== 'group' && (
          <input
            placeholder={tab === 'friends' ? 'Search friends' : 'Search people'}
            value={query}
            onChange={(e) => filterUsers(e.target.value)}
          />
        )}

        {loading && <p className="loading-text">Loading...</p>}

        <div className="user-search-list">
          {tab === 'friends' &&
            friends
              .filter((f) => f.name?.toLowerCase().includes(query.toLowerCase()))
              .map((u) => (
                <div key={u._id} className="user-item" onClick={() => onSelectUser(u)}>
                  <Avatar src={u.avatar} name={u.name} size={40} />
                  <div className="user-item-details">
                    <strong>{u.name}</strong>
                    <span className="user-status">Friend</span>
                  </div>
                </div>
              ))}

          {tab === 'friends' && !loading && friends.length === 0 && (
            <p className="loading-text">No friends yet. Use Add friend tab.</p>
          )}

          {tab === 'find' &&
            users.map((u) => {
              if (friendIds.has(u._id)) return null;
              const st = friendStatus[u._id];
              return (
                <div
                  key={u._id}
                  className="user-item"
                  onMouseEnter={() => loadStatus(u._id)}
                >
                  <Avatar src={u.avatar} name={u.name} size={40} />
                  <div className="user-item-details">
                    <strong>{u.name}</strong>
                  </div>
                  {st?.status === 'pending_sent' && <span className="badge-pending">Pending</span>}
                  {st?.status === 'pending_received' && (
                    <span className="badge-pending">Respond in requests</span>
                  )}
                  {(!st || st.status === 'none') && (
                    <button
                      type="button"
                      className="btn-small accept"
                      onClick={(e) => {
                        e.stopPropagation();
                        sendRequest(u._id);
                      }}
                    >
                      Add friend
                    </button>
                  )}
                  {st?.status === 'friends' && (
                    <button type="button" className="btn-small" onClick={() => onSelectUser(u)}>
                      Message
                    </button>
                  )}
                </div>
              );
            })}

          {tab === 'group' &&
            friends
              .filter((f) => f.name?.toLowerCase().includes(query.toLowerCase()))
              .map((u) => (
                <div
                  key={u._id}
                  className={`user-item ${selected.some((s) => s._id === u._id) ? 'selected' : ''}`}
                  onClick={() => toggleSelect(u)}
                >
                  <Avatar src={u.avatar} name={u.name} size={40} />
                  <div className="user-item-details">
                    <strong>{u.name}</strong>
                  </div>
                  {selected.some((s) => s._id === u._id) && <span className="check-mark">✓</span>}
                </div>
              ))}
        </div>

        {tab === 'group' && selected.length > 0 && (
          <button
            className="btn-primary"
            onClick={() => onCreateGroup(groupName, selected.map((u) => u._id))}
            disabled={!groupName.trim()}
          >
            Create group ({selected.length} friends)
          </button>
        )}
      </div>
    </div>
  );
}
