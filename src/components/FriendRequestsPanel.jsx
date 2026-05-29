import { useEffect, useState } from 'react';
import { friendApi } from '../api';
import Avatar from './Avatar';
import { IconButton } from './Icons';

export default function FriendRequestsPanel({ token, onClose, onUpdated }) {
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const data = await friendApi.requests(token);
      setIncoming(data.incoming || []);
      setOutgoing(data.outgoing || []);
    } catch {
      setIncoming([]);
      setOutgoing([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [token]);

  const accept = async (id) => {
    await friendApi.accept(token, id);
    onUpdated?.();
    load();
  };

  const reject = async (id) => {
    await friendApi.reject(token, id);
    onUpdated?.();
    load();
  };

  const cancel = async (id) => {
    await friendApi.cancel(token, id);
    onUpdated?.();
    load();
  };

  return (
    <div className="panel-overlay" onClick={onClose}>
      <div className="side-panel" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <h3>Friend requests</h3>
          <IconButton icon="close" title="Close" onClick={onClose} />
        </div>
        <div className="panel-body panel-list">
          {loading && <p className="loading-text">Loading...</p>}
          <p className="section-label">Received</p>
          {incoming.length === 0 && !loading && (
            <p className="loading-text">No incoming requests</p>
          )}
          {incoming.map((r) => (
            <div key={r._id} className="friend-request-item">
              <Avatar src={r.from?.avatar} name={r.from?.name} size={44} />
              <div className="friend-request-info">
                <strong>{r.from?.name}</strong>
                <span>Wants to be your friend</span>
              </div>
              <div className="friend-request-btns">
                <button type="button" className="btn-small accept" onClick={() => accept(r._id)}>
                  Accept
                </button>
                <button type="button" className="btn-small reject" onClick={() => reject(r._id)}>
                  Decline
                </button>
              </div>
            </div>
          ))}
          <p className="section-label">Sent</p>
          {outgoing.length === 0 && !loading && (
            <p className="loading-text">No sent requests</p>
          )}
          {outgoing.map((r) => (
            <div key={r._id} className="friend-request-item">
              <Avatar src={r.to?.avatar} name={r.to?.name} size={44} />
              <div className="friend-request-info">
                <strong>{r.to?.name}</strong>
                <span>Pending</span>
              </div>
              <button type="button" className="btn-small reject" onClick={() => cancel(r._id)}>
                Cancel
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
