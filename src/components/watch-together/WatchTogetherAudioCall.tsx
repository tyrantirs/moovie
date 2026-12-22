'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { getWsUrl } from '@/lib/apiClient';

type VoiceState = 'idle' | 'connecting' | 'joined';
type PeerClient = import('peerjs').Peer;
type MediaCall = import('peerjs').MediaConnection;

export function WatchTogetherAudioCall({ roomId, displayName }: { roomId: string; displayName: string }) {
  const [state, setState] = useState<VoiceState>('idle');
  const [muted, setMuted] = useState(false);
  const [participants, setParticipants] = useState<string[]>([]);
  const [micLevel, setMicLevel] = useState(0);
  const [error, setError] = useState('');
  const peerRef = useRef<PeerClient | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const callsRef = useRef<Map<string, MediaCall>>(new Map());
  const audioRefs = useRef<Map<string, HTMLAudioElement>>(new Map());
  const remoteStreamsRef = useRef<Map<string, MediaStream>>(new Map());
  const localPeerIdRef = useRef('');
  const mountedRef = useRef(true);
  const audioContextRef = useRef<AudioContext | null>(null);
  const meterFrameRef = useRef<number | null>(null);

  const stopAudioMeter = useCallback(() => {
    if (meterFrameRef.current !== null) cancelAnimationFrame(meterFrameRef.current);
    meterFrameRef.current = null;
    const context = audioContextRef.current;
    audioContextRef.current = null;
    if (context && context.state !== 'closed') void context.close().catch(() => undefined);
    setMicLevel(0);
  }, []);

  const startAudioMeter = useCallback((stream: MediaStream) => {
    try {
      const context = new AudioContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.72;
      context.createMediaStreamSource(stream).connect(analyser);
      audioContextRef.current = context;
      const samples = new Uint8Array(analyser.fftSize);
      let lastUpdate = 0;
      const update = (now: number) => {
        if (audioContextRef.current !== context) return;
        analyser.getByteTimeDomainData(samples);
        let sum = 0;
        for (const sample of samples) {
          const normalized = (sample - 128) / 128;
          sum += normalized * normalized;
        }
        const rms = Math.sqrt(sum / samples.length);
        if (now - lastUpdate >= 70) {
          const level = Math.max(0, Math.min(1, (rms - 0.012) * 7));
          if (mountedRef.current) setMicLevel(level);
          lastUpdate = now;
        }
        meterFrameRef.current = requestAnimationFrame(update);
      };
      meterFrameRef.current = requestAnimationFrame(update);
    } catch {
      // Audio metering is optional; voice calls should still work if Web Audio is unavailable.
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (meterFrameRef.current !== null) cancelAnimationFrame(meterFrameRef.current);
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') void audioContextRef.current.close().catch(() => undefined);
      const id = localPeerIdRef.current;
      const socket = socketRef.current;
      if (id && socket?.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: 'voice_leave', roomId, peerId: id }));
      }
      socket?.close();
      callsRef.current.forEach((call) => call.close());
      callsRef.current.clear();
      peerRef.current?.destroy();
      streamRef.current?.getTracks().forEach((track) => track.stop());
      socketRef.current = null;
      peerRef.current = null;
      streamRef.current = null;
      remoteStreamsRef.current.clear();
    };
  }, [roomId]);

  const playRemote = useCallback((peerId: string, stream: MediaStream) => {
    remoteStreamsRef.current.set(peerId, stream);
    const audio = audioRefs.current.get(peerId);
    if (audio) {
      audio.srcObject = stream;
      void audio.play().catch(() => undefined);
    }
  }, []);

  const connectToPeer = useCallback((remoteId: string) => {
    const localId = localPeerIdRef.current;
    const peer = peerRef.current;
    const stream = streamRef.current;
    if (!localId || !peer || !stream || remoteId === localId || localId.localeCompare(remoteId) >= 0 || callsRef.current.has(remoteId)) return;
    const call = peer.call(remoteId, stream, { metadata: { roomId } });
    if (!call) return;
    callsRef.current.set(remoteId, call);
    call.on('stream', (remoteStream) => playRemote(remoteId, remoteStream));
    call.on('close', () => {
      callsRef.current.delete(remoteId);
      remoteStreamsRef.current.delete(remoteId);
      setParticipants((current) => current.filter((id) => id !== remoteId));
    });
    call.on('error', () => {
      callsRef.current.delete(remoteId);
      remoteStreamsRef.current.delete(remoteId);
      setParticipants((current) => current.filter((id) => id !== remoteId));
    });
  }, [playRemote, roomId]);

  const stopCall = useCallback(() => {
    stopAudioMeter();
    const peerId = localPeerIdRef.current;
    if (peerId && socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ type: 'voice_leave', roomId, peerId }));
    }
    socketRef.current?.close();
    callsRef.current.forEach((call) => call.close());
    callsRef.current.clear();
    peerRef.current?.destroy();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    remoteStreamsRef.current.clear();
    audioRefs.current.forEach((audio) => { audio.srcObject = null; });
    peerRef.current = null;
    streamRef.current = null;
    socketRef.current = null;
    localPeerIdRef.current = '';
    setParticipants([]);
    setMuted(false);
    setState('idle');
  }, [roomId, stopAudioMeter]);

  const joinCall = async () => {
    if (state !== 'idle') return;
    setState('connecting');
    setError('');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Microphone access is not supported in this browser.');
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: { ideal: true },
          noiseSuppression: { ideal: false },
          autoGainControl: { ideal: false },
          channelCount: { ideal: 2 },
          sampleRate: { ideal: 48_000 },
        },
        video: false,
      });
      if (!mountedRef.current) { stream.getTracks().forEach((track) => track.stop()); return; }
      streamRef.current = stream;
      startAudioMeter(stream);

      const { Peer } = await import('peerjs');
      const peer = new Peer({
        config: {
          iceServers: [
            { urls: 'stun:stun.cloudflare.com:3478' },
            { urls: 'stun:stun.l.google.com:19302' },
          ],
        },
      });
      peerRef.current = peer;
      const socket = new WebSocket(getWsUrl(roomId));
      socketRef.current = socket;

      peer.on('call', (call) => {
        const localStream = streamRef.current;
        if (!localStream || (call.metadata?.roomId && call.metadata.roomId !== roomId)) { call.close(); return; }
        call.answer(localStream);
        callsRef.current.set(call.peer, call);
        setParticipants((current) => current.includes(call.peer) ? current : [...current, call.peer]);
        call.on('stream', (remoteStream) => playRemote(call.peer, remoteStream));
        call.on('close', () => {
          callsRef.current.delete(call.peer);
          remoteStreamsRef.current.delete(call.peer);
          setParticipants((current) => current.filter((id) => id !== call.peer));
        });
        call.on('error', () => {
          callsRef.current.delete(call.peer);
          remoteStreamsRef.current.delete(call.peer);
          setParticipants((current) => current.filter((id) => id !== call.peer));
        });
      });

      peer.on('open', (peerId) => {
        localPeerIdRef.current = peerId;
        if (!mountedRef.current) return;
        setState('joined');
        const announce = () => socket.send(JSON.stringify({ type: 'voice_join', roomId, peerId, displayName: displayName.slice(0, 60) }));
        if (socket.readyState === WebSocket.OPEN) announce();
        else socket.addEventListener('open', announce, { once: true });
      });
      peer.on('error', (peerError) => {
        if (!mountedRef.current) return;
        stopCall();
        setError(peerError.type === 'unavailable-id' ? 'Could not start voice chat. Try again.' : 'Voice connection was interrupted.');
      });

      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(String(event.data));
          if (payload.type === 'voice_peers' && Array.isArray(payload.peers)) {
            const peers = payload.peers.map((item: { peerId?: string }) => item.peerId).filter((id: unknown): id is string => typeof id === 'string');
            setParticipants(peers.filter((id: string) => id !== localPeerIdRef.current));
            peers.forEach((id: string) => connectToPeer(id));
          } else if (payload.type === 'voice_peer_joined' && typeof payload.peerId === 'string') {
            setParticipants((current) => current.includes(payload.peerId) ? current : [...current, payload.peerId]);
            connectToPeer(payload.peerId);
          } else if (payload.type === 'voice_peer_left' && typeof payload.peerId === 'string') {
            callsRef.current.get(payload.peerId)?.close();
            callsRef.current.delete(payload.peerId);
            remoteStreamsRef.current.delete(payload.peerId);
            setParticipants((current) => current.filter((id) => id !== payload.peerId));
          }
        } catch { /* Ignore unrelated room events. */ }
      };
      socket.onerror = () => {
        if (mountedRef.current) setError('Voice chat signaling is unavailable.');
      };
    } catch (joinError) {
      stopAudioMeter();
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      peerRef.current?.destroy();
      peerRef.current = null;
      socketRef.current?.close();
      socketRef.current = null;
      if (mountedRef.current) {
        setState('idle');
        const errorName = joinError instanceof DOMException ? joinError.name : '';
        if (errorName === 'NotAllowedError' || errorName === 'PermissionDeniedError') {
          setError('Microphone access is blocked. Allow microphone access for this site in your browser settings, then click Join audio again.');
        } else if (errorName === 'NotFoundError' || errorName === 'DevicesNotFoundError') {
          setError('No microphone was found. Connect or enable a microphone, then try again.');
        } else {
          setError(joinError instanceof Error ? joinError.message : 'Could not join voice chat.');
        }
      }
    }
  };

  const toggleMute = () => {
    const nextMuted = !muted;
    streamRef.current?.getAudioTracks().forEach((track) => { track.enabled = !nextMuted; });
    if (nextMuted) setMicLevel(0);
    setMuted(nextMuted);
  };

  return (
    <div className="wt-audio-call" aria-label="Room audio call">
      {state === 'idle' ? (
        <button type="button" className="wt-audio-call__join" onClick={() => void joinCall()}>Join audio</button>
      ) : (
        <>
          <span className="wt-audio-call__status" role="status">{state === 'connecting' ? 'Connecting…' : `${participants.length + 1} in audio`}</span>
          <span className={`wt-audio-call__meter${muted ? ' is-muted' : ''}`} role="img" aria-label={muted ? 'Microphone muted' : 'Microphone audio activity'}>
            {[0.58, 0.82, 0.68, 1, 0.72, 0.9, 0.6].map((bar, index) => (
              <i key={index} style={{ height: `${3 + micLevel * 20 * bar}px` }} />
            ))}
          </span>
          <button type="button" className="wt-audio-call__control" onClick={toggleMute} disabled={state !== 'joined'} aria-pressed={muted}>{muted ? 'Unmute' : 'Mute'}</button>
          <button type="button" className="wt-audio-call__leave" onClick={stopCall}>Leave</button>
        </>
      )}
      {error && <span className="wt-audio-call__error" role="alert">{error}</span>}
      {participants.map((peerId) => (
        <audio
          key={peerId}
          autoPlay
          playsInline
          ref={(element) => {
            if (!element) { audioRefs.current.delete(peerId); return; }
            audioRefs.current.set(peerId, element);
            const stream = remoteStreamsRef.current.get(peerId);
            if (stream && element.srcObject !== stream) {
              element.srcObject = stream;
              void element.play().catch(() => undefined);
            }
          }}
        />
      ))}
    </div>
  );
}
