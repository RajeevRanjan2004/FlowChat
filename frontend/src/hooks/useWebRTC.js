import { useRef, useCallback, useState } from 'react';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export function useWebRTC(socket) {
  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [callState, setCallState] = useState('idle');
  const [callType, setCallType] = useState('voice');
  const [incomingCall, setIncomingCall] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const remoteUserRef = useRef(null);
  const callStateRef = useRef('idle');
  callStateRef.current = callState;

  const cleanup = useCallback(() => {
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    setLocalStream(null);
    setRemoteStream(null);
    pcRef.current?.close();
    pcRef.current = null;
    remoteUserRef.current = null;
    setCallState('idle');
    setIncomingCall(null);
    setIsMuted(false);
    setIsSpeakerOn(true);
    setIsVideoOn(true);
  }, []);

  const createPeer = useCallback(() => {
    const pc = new RTCPeerConnection(ICE_SERVERS);
    pc.ontrack = (e) => {
      if (e.streams?.[0]) setRemoteStream(e.streams[0]);
    };
    pc.onicecandidate = (e) => {
      if (e.candidate && remoteUserRef.current) {
        socket?.emit('call:ice-candidate', {
          to: remoteUserRef.current,
          candidate: e.candidate,
        });
      }
    };
    pcRef.current = pc;
    return pc;
  }, [socket]);

  const startCall = useCallback(
    async (remoteUserId, chatId, type = 'voice') => {
      try {
        setCallType(type);
        setCallState('calling');
        setIsVideoOn(type === 'video');
        remoteUserRef.current = remoteUserId;

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: type === 'video',
        });
        localStreamRef.current = stream;
        setLocalStream(stream);

        const pc = createPeer();
        stream.getTracks().forEach((track) => pc.addTrack(track, stream));

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        socket?.emit(
          'call:offer',
          { to: remoteUserId, chatId, offer, callType: type },
          (res) => {
            if (res?.error) {
              alert(res.error);
              cleanup();
            }
          }
        );
      } catch (err) {
        console.error(err);
        alert('Could not access microphone/camera. Please allow permissions.');
        cleanup();
      }
    },
    [socket, createPeer, cleanup]
  );

  const acceptCall = useCallback(async () => {
    if (!incomingCall) return;
    try {
      setCallState('connected');
      remoteUserRef.current = incomingCall.from;
      const type = incomingCall.callType || 'voice';
      setCallType(type);
      setIsVideoOn(type === 'video');

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: type === 'video',
      });
      localStreamRef.current = stream;
      setLocalStream(stream);

      const pc = createPeer();
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      await pc.setRemoteDescription(incomingCall.offer);
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      socket?.emit('call:answer', { to: incomingCall.from, answer });
      setIncomingCall(null);
    } catch (err) {
      console.error(err);
      alert('Could not access microphone/camera.');
      cleanup();
    }
  }, [incomingCall, socket, createPeer, cleanup]);

  const rejectCall = useCallback(() => {
    if (incomingCall) socket?.emit('call:reject', { to: incomingCall.from });
    cleanup();
  }, [incomingCall, socket, cleanup]);

  const endCall = useCallback(() => {
    if (remoteUserRef.current) socket?.emit('call:end', { to: remoteUserRef.current });
    cleanup();
  }, [socket, cleanup]);

  const toggleMute = useCallback(() => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setIsMuted(!track.enabled);
  }, []);

  const toggleVideo = useCallback(() => {
    const track = localStreamRef.current?.getVideoTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setIsVideoOn(track.enabled);
  }, []);

  const toggleSpeaker = useCallback(() => {
    setIsSpeakerOn((on) => !on);
  }, []);

  const setupListeners = useCallback(() => {
    if (!socket) return () => {};

    const onOffer = (data) => {
      if (callStateRef.current !== 'idle' && callStateRef.current !== 'ringing') return;
      setIncomingCall(data);
      setCallState('ringing');
    };

    const onAnswer = async ({ from, answer }) => {
      remoteUserRef.current = from;
      setCallState('connected');
      if (pcRef.current && answer) {
        await pcRef.current.setRemoteDescription(answer);
      }
    };

    const onIce = async ({ candidate }) => {
      try {
        if (candidate) await pcRef.current?.addIceCandidate(candidate);
      } catch (e) {
        console.error(e);
      }
    };

    const onEnd = () => cleanup();
    const onReject = () => cleanup();

    socket.on('call:offer', onOffer);
    socket.on('call:answer', onAnswer);
    socket.on('call:ice-candidate', onIce);
    socket.on('call:end', onEnd);
    socket.on('call:reject', onReject);

    return () => {
      socket.off('call:offer', onOffer);
      socket.off('call:answer', onAnswer);
      socket.off('call:ice-candidate', onIce);
      socket.off('call:end', onEnd);
      socket.off('call:reject', onReject);
    };
  }, [socket, cleanup]);

  return {
    localStream,
    remoteStream,
    callState,
    callType,
    incomingCall,
    isMuted,
    isSpeakerOn,
    isVideoOn,
    startCall,
    acceptCall,
    rejectCall,
    endCall,
    toggleMute,
    toggleSpeaker,
    toggleVideo,
    setupListeners,
    cleanup,
  };
}
