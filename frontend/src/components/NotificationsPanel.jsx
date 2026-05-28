import { useEffect, useState } from 'react';
import { notificationApi, friendApi } from '../api';
import Avatar from './Avatar';
import { IconButton } from './Icons';

function timeAgo(date) {
  const s = Math.floor((Date.now() - new Date(date)) / 1000);
  if (s < 60) return 'Just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return new Date(date).toLocaleDateString();
}

export default function NotificationsPanel({
  token,
  onClose,
  onFriendRequestAccepted,
  onRefreshCounts,
}) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const data = await notificationApi.list(token);
      setNotifications(data.notifications || []);
    } catch {
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [token]);

  const handleAccept = async (n) => {
    try {
      await friendApi.accept(token, n.relatedId);
      await notificationApi.markRead(token, n._id);
      onFriendRequestAccepted?.();
      onRefreshCounts?.();
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleReject = async (n) => {
    try {
      await friendApi.reject(token, n.relatedId);
      await notificationApi.markRead(token, n._id);
      onRefreshCounts?.();
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const markAllRead = async () => {
    await notificationApi.markAllRead(token);
    onRefreshCounts?.();
    load();
  };

  return (
    <div className="panel-overlay" onClick={onClose}>
      <div className="side-panel notifications-panel" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <h3>Notifications</h3>
          <div className="panel-header-actions">
            {notifications.some((n) => !n.read) && (
              <button type="button" className="text-btn" onClick={markAllRead}>
                Mark all read
              </button>
            )}
            <IconButton icon="close" title="Close" onClick={onClose} />
          </div>
        </div>
        <div className="panel-body panel-list">
          {loading && <p className="loading-text">Loading...</p>}
          {!loading && notifications.length === 0 && (
            <p className="loading-text">No notifications yet</p>
          )}
          {notifications.map((n) => (
            <div key={n._id} className={`notification-item ${n.read ? '' : 'unread'}`}>
              <Avatar src={n.fromUser?.avatar} name={n.fromUser?.name} size={44} />
              <div className="notification-content">
                <strong>{n.title}</strong>
                <p>{n.body}</p>
                <span className="notification-time">{timeAgo(n.createdAt)}</span>
                {n.type === 'friend_request' && !n.read && (
                  <div className="notification-actions">
                    <button type="button" className="btn-small accept" onClick={() => handleAccept(n)}>
                      Accept
                    </button>
                    <button type="button" className="btn-small reject" onClick={() => handleReject(n)}>
                      Decline
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
