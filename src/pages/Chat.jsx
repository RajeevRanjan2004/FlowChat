import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { chatApi, messageApi, userApi, notificationApi } from '../api';
import NotificationsPanel from '../components/NotificationsPanel';
import FriendRequestsPanel from '../components/FriendRequestsPanel';
import { useWebRTC } from '../hooks/useWebRTC';
import Sidebar from '../components/Sidebar';
import ChatWindow from '../components/ChatWindow';
import NewChatModal from '../components/NewChatModal';
import ProfilePanel from '../components/ProfilePanel';
import PrivacyPanel from '../components/PrivacyPanel';
import CallModal from '../components/CallModal';
import ConfirmDialog from '../components/ConfirmDialog';
import { getOtherParticipant, getChatDisplayName } from '../utils/chatHelpers';

export default function Chat() {
  const { user, token, logout } = useAuth();
  const { socket } = useSocket();
  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [replyTo, setReplyTo] = useState(null);
  const [typingUser, setTypingUser] = useState(null);
  const [showNewChat, setShowNewChat] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showFriendRequests, setShowFriendRequests] = useState(false);
  const [notifCount, setNotifCount] = useState(0);
  const [friendRequestCount, setFriendRequestCount] = useState(0);
  const [confirm, setConfirm] = useState(null);
  const typingTimeout = useRef(null);

  const webrtc = useWebRTC(socket);

  const loadChats = useCallback(async () => {
    try {
      const data = await chatApi.list(token);
      setChats(data.chats);
    } catch (err) {
      console.error(err);
    }
  }, [token]);

  const loadMessages = useCallback(
    async (chatId) => {
      try {
        const data = await messageApi.list(token, chatId);
        setMessages(data.messages);
      } catch (err) {
        console.error(err);
      }
    },
    [token]
  );

  const refreshCounts = useCallback(async () => {
    try {
      const data = await notificationApi.unreadCount(token);
      setNotifCount(data.count || 0);
      setFriendRequestCount(data.friendRequestCount || 0);
    } catch {
      setNotifCount(0);
      setFriendRequestCount(0);
    }
  }, [token]);

  useEffect(() => {
    loadChats();
    refreshCounts();
  }, [loadChats, refreshCounts]);

  useEffect(() => {
    if (!socket) return;
    const onNotif = () => refreshCounts();
    const onFriends = () => refreshCounts();
    socket.on('notification:new', onNotif);
    socket.on('friends:updated', onFriends);
    return () => {
      socket.off('notification:new', onNotif);
      socket.off('friends:updated', onFriends);
    };
  }, [socket, refreshCounts]);

  useEffect(() => {
    if (!socket) return;
    const cleanup = webrtc.setupListeners();
    return cleanup;
  }, [socket, webrtc.setupListeners]);

  useEffect(() => {
    if (!socket || !activeChat) return;

    socket.emit('chat:join', activeChat._id);
    loadMessages(activeChat._id);

    const onNewMessage = (msg) => {
      if (msg.chat === activeChat._id || msg.chat?._id === activeChat._id) {
        setMessages((prev) => [...prev, msg]);
      }
      loadChats();
    };

    const onDeleted = ({ messageId, forEveryone }) => {
      setMessages((prev) =>
        prev.map((m) =>
          m._id === messageId
            ? forEveryone
              ? { ...m, deletedForEveryone: true, content: 'This message was deleted', mediaUrl: '' }
              : null
            : m
        ).filter(Boolean)
      );
    };

    const onRead = ({ messageId, userId }) => {
      setMessages((prev) =>
        prev.map((m) =>
          m._id === messageId
            ? { ...m, readBy: [...(m.readBy || []), { user: userId, at: new Date() }] }
            : m
        )
      );
    };

    const onTypingStart = ({ chatId, name, userId }) => {
      if (chatId === activeChat._id && userId !== user._id) setTypingUser(name);
    };

    const onTypingStop = ({ chatId }) => {
      if (chatId === activeChat._id) setTypingUser(null);
    };

    const onChatUpdate = () => loadChats();

    socket.on('message:new', onNewMessage);
    socket.on('message:deleted', onDeleted);
    socket.on('message:read', onRead);
    socket.on('typing:start', onTypingStart);
    socket.on('typing:stop', onTypingStop);
    socket.on('chat:update', onChatUpdate);

    return () => {
      socket.emit('chat:leave', activeChat._id);
      socket.off('message:new', onNewMessage);
      socket.off('message:deleted', onDeleted);
      socket.off('message:read', onRead);
      socket.off('typing:start', onTypingStart);
      socket.off('typing:stop', onTypingStop);
      socket.off('chat:update', onChatUpdate);
    };
  }, [socket, activeChat, loadMessages, loadChats, user._id]);

  const enrichChat = useCallback(
    (chat) => {
      if (!chat) return chat;
      const c = { ...chat };
      if (!c.isGroup) {
        c.otherUser = getOtherParticipant(c, user._id);
      }
      return c;
    },
    [user._id]
  );

  useEffect(() => {
    if (!activeChat || !chats.length) return;
    const updated = chats.find((c) => c._id === activeChat._id);
    if (updated) setActiveChat(enrichChat(updated));
  }, [chats, activeChat?._id, enrichChat]);

  const handleSelectChat = (chat) => {
    setActiveChat(enrichChat(chat));
    setReplyTo(null);
    setMessages([]);
  };

  const handleSend = async (payload) => {
    if (!activeChat) return;

    if (payload.formData) {
      try {
        const data = await messageApi.send(token, activeChat._id, payload.formData);
        setMessages((prev) => {
          if (prev.some((m) => m._id === data.message._id)) return prev;
          return [...prev, data.message];
        });
        loadChats();
      } catch (err) {
        alert(err.message);
      }
      return;
    }

    socket?.emit('message:send', {
      chatId: activeChat._id,
      content: payload.content,
      type: 'text',
      replyTo: payload.replyTo,
    }, (res) => {
      if (res?.message) {
        setMessages((prev) => {
          if (prev.some((m) => m._id === res.message._id)) return prev;
          return [...prev, res.message];
        });
        loadChats();
      }
    });
  };

  const handleTyping = (text) => {
    if (!socket || !activeChat) return;
    socket.emit('typing:start', { chatId: activeChat._id });
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      socket.emit('typing:stop', { chatId: activeChat._id });
    }, 2000);
  };

  const handleRead = (message) => {
    socket?.emit('message:read', { messageId: message._id, chatId: activeChat._id });
    messageApi.read(token, message._id).catch(() => {});
  };

  const handleStar = async (message) => {
    await messageApi.star(token, message._id);
  };

  const runDeleteMessage = async (message, forEveryone) => {
    socket?.emit('message:delete', {
      messageId: message._id,
      chatId: activeChat._id,
      forEveryone,
    });
    await messageApi.delete(token, message._id, forEveryone);
  };

  const requestDeleteMessage = (message, forEveryone) => {
    setConfirm({
      title: forEveryone ? 'Delete for everyone?' : 'Delete for me?',
      message: forEveryone
        ? 'This message will be removed for all participants in the chat.'
        : 'This message will only be removed on your device.',
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: () => runDeleteMessage(message, forEveryone),
    });
  };

  const handleChatAction = async (action, chat, hours) => {
    try {
      if (action === 'pin') await chatApi.pin(token, chat._id);
      if (action === 'mute') await chatApi.mute(token, chat._id, hours);
      if (action === 'archive') await chatApi.archive(token, chat._id);
      if (action === 'delete') {
        await chatApi.delete(token, chat._id);
        if (activeChat?._id === chat._id) setActiveChat(null);
      }
      if (action === 'block') {
        const other = getOtherParticipant(chat, user._id);
        if (other) await userApi.block(token, other._id);
      }
      loadChats();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleChatActionRequest = (action, chat, hours) => {
    if (action === 'delete') {
      const name = getChatDisplayName(chat, user._id);
      setConfirm({
        title: 'Delete chat?',
        message: `Delete chat with ${name}? Messages will be removed from your chat list.`,
        confirmLabel: 'Delete',
        danger: true,
        onConfirm: () => handleChatAction('delete', chat),
      });
      return;
    }
    if (action === 'block') {
      const name = getChatDisplayName(chat, user._id);
      setConfirm({
        title: 'Block contact?',
        message: `Block ${name}? They will not be able to send you messages.`,
        confirmLabel: 'Block',
        danger: true,
        onConfirm: () => handleChatAction('block', chat),
      });
      return;
    }
    handleChatAction(action, chat, hours);
  };

  const handleNewDirect = async (u) => {
    try {
      const data = await chatApi.direct(token, u._id);
      setShowNewChat(false);
      await loadChats();
      handleSelectChat(data.chat);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleNewGroup = async (name, ids) => {
    const data = await chatApi.group(token, name, ids);
    setShowNewChat(false);
    await loadChats();
    handleSelectChat(data.chat);
  };

  const getOtherUserId = () => getOtherParticipant(activeChat, user?._id)?._id;

  return (
    <div className="app-layout">
      <Sidebar
        chats={chats}
        activeChat={activeChat}
        onSelectChat={handleSelectChat}
        onNewChat={() => setShowNewChat(true)}
        onOpenProfile={() => setShowProfile(true)}
        onOpenPrivacy={() => setShowPrivacy(true)}
        onLogout={logout}
        onOpenNotifications={() => setShowNotifications(true)}
        onOpenFriendRequests={() => setShowFriendRequests(true)}
        onChatAction={handleChatActionRequest}
        user={user}
        notifCount={notifCount}
        friendRequestCount={friendRequestCount}
      />
      <ChatWindow
        chat={activeChat}
        messages={messages}
        user={user}
        typingUser={typingUser}
        replyTo={replyTo}
        onSend={handleSend}
        onReply={setReplyTo}
        onClearReply={() => setReplyTo(null)}
        onStar={handleStar}
        onDeleteMe={(m) => requestDeleteMessage(m, false)}
        onDeleteEveryone={(m) => requestDeleteMessage(m, true)}
        onRead={handleRead}
        onVoiceCall={() => {
          const id = getOtherUserId();
          if (id) webrtc.startCall(id, activeChat._id, 'voice');
          else alert('You can only call friends');
        }}
        onVideoCall={() => {
          const id = getOtherUserId();
          if (id) webrtc.startCall(id, activeChat._id, 'video');
          else alert('You can only call friends');
        }}
      />

      {showNewChat && (
        <NewChatModal
          token={token}
          currentUser={user}
          onClose={() => setShowNewChat(false)}
          onSelectUser={handleNewDirect}
          onCreateGroup={handleNewGroup}
          onFriendUpdate={refreshCounts}
        />
      )}
      {showNotifications && (
        <NotificationsPanel
          token={token}
          onClose={() => {
            setShowNotifications(false);
            refreshCounts();
          }}
          onFriendRequestAccepted={() => {
            loadChats();
            refreshCounts();
          }}
          onRefreshCounts={refreshCounts}
        />
      )}
      {showFriendRequests && (
        <FriendRequestsPanel
          token={token}
          onClose={() => {
            setShowFriendRequests(false);
            refreshCounts();
          }}
          onUpdated={refreshCounts}
        />
      )}
      {showProfile && (
        <ProfilePanel
          onClose={() => setShowProfile(false)}
          onOpenPrivacy={() => {
            setShowProfile(false);
            setShowPrivacy(true);
          }}
        />
      )}
      {showPrivacy && <PrivacyPanel onClose={() => setShowPrivacy(false)} />}

      <CallModal
        callState={webrtc.callState}
        callType={webrtc.callType}
        incomingCall={webrtc.incomingCall}
        localStream={webrtc.localStream}
        remoteStream={webrtc.remoteStream}
        isMuted={webrtc.isMuted}
        isSpeakerOn={webrtc.isSpeakerOn}
        isVideoOn={webrtc.isVideoOn}
        otherUser={getOtherParticipant(activeChat, user?._id)}
        onAccept={webrtc.acceptCall}
        onReject={webrtc.rejectCall}
        onEnd={webrtc.endCall}
        onToggleMute={webrtc.toggleMute}
        onToggleSpeaker={webrtc.toggleSpeaker}
        onToggleVideo={webrtc.toggleVideo}
      />

      <ConfirmDialog
        open={!!confirm}
        title={confirm?.title}
        message={confirm?.message}
        confirmLabel={confirm?.confirmLabel}
        danger={confirm?.danger}
        onConfirm={() => {
          confirm?.onConfirm?.();
          setConfirm(null);
        }}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
