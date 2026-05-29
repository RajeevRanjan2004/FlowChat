import { useEffect, useRef } from 'react';
import Avatar from './Avatar';
import { Icon } from './Icons';

export default function CallModal({
  callState,
  callType,
  incomingCall,
  localStream,
  remoteStream,
  isMuted,
  isSpeakerOn,
  isVideoOn,
  onAccept,
  onReject,
  onEnd,
  onToggleMute,
  onToggleSpeaker,
  onToggleVideo,
  otherUser,
}) {
  const localRef = useRef(null);
  const remoteRef = useRef(null);
  const remoteAudioRef = useRef(null);

  useEffect(() => {
    if (localRef.current && localStream) localRef.current.srcObject = localStream;
  }, [localStream]);

  useEffect(() => {
    const el = callType === 'video' ? remoteRef.current : remoteAudioRef.current;
    if (el && remoteStream) el.srcObject = remoteStream;
  }, [remoteStream, callType]);

  useEffect(() => {
    const vol = isSpeakerOn ? 1 : 0;
    if (remoteRef.current) remoteRef.current.volume = vol;
    if (remoteAudioRef.current) remoteAudioRef.current.volume = vol;
  }, [isSpeakerOn, remoteStream]);

  if (callState === 'idle') return null;

  const displayName = incomingCall?.fromName || otherUser?.name || 'Unknown';
  const displayAvatar = incomingCall?.fromAvatar || otherUser?.avatar;
  const activeType = incomingCall?.callType || callType;
  const inCall = callState === 'calling' || callState === 'connected';

  return (
    <div className="call-overlay">
      <div className={`call-modal ${inCall ? 'call-active' : ''}`}>
        {callState === 'ringing' && (
          <div className="call-incoming">
            <Avatar src={displayAvatar} name={displayName} size={96} />
            <h2>{displayName}</h2>
            <p className="call-status">Incoming {activeType} call</p>
            <div className="call-actions incoming-actions">
              <button type="button" className="call-round reject" onClick={onReject} title="Decline">
                <Icon name="hangup" size={28} />
              </button>
              <button type="button" className="call-round accept" onClick={onAccept} title="Accept">
                <Icon name="callAccept" size={28} />
              </button>
            </div>
          </div>
        )}

        {inCall && (
          <div className="call-in-progress">
            {activeType === 'video' ? (
              <div className="video-container">
                <video ref={remoteRef} autoPlay playsInline className="remote-video" />
                {isVideoOn ? (
                  <video ref={localRef} autoPlay playsInline muted className="local-video" />
                ) : (
                  <div className="local-video-off">
                    <Icon name="videoOff" size={32} />
                  </div>
                )}
              </div>
            ) : (
              <div className="voice-call-ui">
                <audio ref={remoteAudioRef} autoPlay playsInline />
                <Avatar src={displayAvatar} name={displayName} size={96} />
                <h2>{displayName}</h2>
                <p className="call-status">{callState === 'calling' ? 'Calling…' : 'Connected'}</p>
              </div>
            )}

            <div className="call-controls">
              <button
                type="button"
                className={`call-round control ${isMuted ? 'active-off' : ''}`}
                onClick={onToggleMute}
                title={isMuted ? 'Unmute' : 'Mute'}
              >
                <Icon name={isMuted ? 'micOff' : 'mic'} size={24} />
                <span>{isMuted ? 'Unmute' : 'Mute'}</span>
              </button>

              <button
                type="button"
                className={`call-round control ${!isSpeakerOn ? 'active-off' : ''}`}
                onClick={onToggleSpeaker}
                title={isSpeakerOn ? 'Speaker off' : 'Speaker on'}
              >
                <Icon name={isSpeakerOn ? 'speaker' : 'speakerOff'} size={24} />
                <span>Speaker</span>
              </button>

              {activeType === 'video' && (
                <button
                  type="button"
                  className={`call-round control ${!isVideoOn ? 'active-off' : ''}`}
                  onClick={onToggleVideo}
                  title={isVideoOn ? 'Turn off camera' : 'Turn on camera'}
                >
                  <Icon name={isVideoOn ? 'video' : 'videoOff'} size={24} />
                  <span>Video</span>
                </button>
              )}

              <button type="button" className="call-round hangup" onClick={onEnd} title="End call">
                <Icon name="hangup" size={28} />
                <span>End</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
