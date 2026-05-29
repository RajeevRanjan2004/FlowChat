import { useState, useRef, useEffect } from 'react';
import Avatar from './Avatar';
import MessageBubble from './MessageBubble';
import { getOtherParticipant, statusLabel } from '../utils/chatHelpers';
import { Icon, IconButton } from './Icons';

export default function ChatWindow({
  chat,
  messages,
  user,
  typingUser,
  replyTo,
  onSend,
  onReply,
  onClearReply,
  onStar,
  onDeleteMe,
  onDeleteEveryone,
  onVoiceCall,
  onVideoCall,
  onRead,
}) {
  const [text, setText] = useState('');
  const [recording, setRecording] = useState(false);
  const messagesEndRef = useRef(null);
  const fileRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  const otherUser = getOtherParticipant(chat, user?._id);
  const displayName = chat?.isGroup ? chat.name : otherUser?.name;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    messages.forEach((m) => {
      if (m.sender?._id !== user?._id && !m.readBy?.some((r) => r.user === user?._id || r.user?._id === user?._id)) {
        onRead(m);
      }
    });
  }, [messages, user, onRead]);

  const handleSend = (e) => {
    e?.preventDefault();
    if (!text.trim()) return;
    onSend({ content: text, replyTo: replyTo?._id });
    setText('');
    onClearReply();
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('media', file);
    fd.append('content', text);
    if (replyTo) fd.append('replyTo', replyTo._id);
    onSend({ formData: fd });
    setText('');
    onClearReply();
    e.target.value = '';
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => chunksRef.current.push(e.data);
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const fd = new FormData();
        fd.append('media', blob, 'voice.webm');
        fd.append('type', 'voice');
        onSend({ formData: fd });
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      alert('Microphone access denied');
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  if (!chat) {
    return (
      <div className="chat-window empty">
        <div className="welcome-msg">
          <img src="/favicon.svg" alt="" className="welcome-logo" width={72} height={72} />
          <h2>ChatFlow</h2>
          <p>Send and receive messages, media, voice notes, and calls.</p>
          <p>Select a chat or tap <strong>+</strong> to start.</p>
          <p className="welcome-url">
            App URL: <a href="/" target="_blank" rel="noreferrer">http://localhost:5173</a>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-window">
      <header className="chat-header">
        <Avatar src={chat.isGroup ? chat.avatar : otherUser?.avatar} name={displayName} size={40} />
        <div className="chat-header-info">
          <h3>{displayName || 'Chat'}</h3>
          <span className="status-text">
            {typingUser
              ? `${typingUser} is typing...`
              : chat.isGroup
                ? `${chat.participants?.length || 0} members`
                : statusLabel(otherUser)}
          </span>
        </div>
        <div className="chat-header-actions">
          {!chat.isGroup && (
            <>
              <IconButton icon="phone" title="Voice call" onClick={onVoiceCall} />
              <IconButton icon="video" title="Video call" onClick={onVideoCall} />
            </>
          )}
        </div>
      </header>

      <div className="messages-area">
        {messages.map((msg) => (
          <MessageBubble
            key={msg._id}
            message={msg}
            isMine={String(msg.sender?._id || msg.sender) === String(user?._id)}
            showSenderName={chat.isGroup}
            showRead={user?.privacy?.readReceipts !== false}
            onReply={onReply}
            onStar={onStar}
            onDeleteMe={onDeleteMe}
            onDeleteEveryone={onDeleteEveryone}
          />
        ))}
        <div ref={messagesEndRef} />
      </div>

      {replyTo && (
        <div className="reply-bar">
          <div>
            <strong>Replying to {replyTo.sender?.name}</strong>
            <p>{replyTo.content || replyTo.type}</p>
          </div>
          <IconButton icon="close" title="Cancel reply" onClick={onClearReply} />
        </div>
      )}

      <form className="message-input" onSubmit={handleSend}>
        <IconButton icon="attach" title="Attach file" onClick={() => fileRef.current?.click()} />
        <input type="file" ref={fileRef} hidden onChange={handleFile} accept="image/*,video/*,audio/*,.pdf,.doc,.docx" />
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message"
        />
        {recording ? (
          <IconButton icon="stop" className="recording" title="Stop recording" onClick={stopRecording} />
        ) : text.trim() ? (
          <IconButton icon="send" type="submit" className="send" title="Send" />
        ) : (
          <IconButton
            icon="mic"
            title="Voice message"
            onMouseDown={startRecording}
            onMouseUp={stopRecording}
            onTouchStart={startRecording}
            onTouchEnd={stopRecording}
          />
        )}
      </form>
    </div>
  );
}
