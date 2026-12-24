import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  createVoiceSession,
  endVoiceSession,
} from '../../services/voiceService.js';

const VOICE_STATES = {
  IDLE: 'idle',
  CONNECTING: 'connecting',
  LISTENING: 'listening',
  THINKING: 'thinking',
  SPEAKING: 'speaking',
  MUTED: 'muted',
  ERROR: 'error',
};

const STATE_LABELS = {
  [VOICE_STATES.IDLE]: 'Ready',
  [VOICE_STATES.CONNECTING]: 'Connecting...',
  [VOICE_STATES.LISTENING]: 'Listening...',
  [VOICE_STATES.THINKING]: 'Thinking...',
  [VOICE_STATES.SPEAKING]: 'Speaking...',
  [VOICE_STATES.MUTED]: 'Microphone Muted',
  [VOICE_STATES.ERROR]: 'Connection Error',
};

function createEntry(role, text) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    role,
    text,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
}

function renderResultRow(action, item, idx) {
  if (action === 'vehicles') {
    return (
      <div
        key={idx}
        className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs"
      >
        <div className="min-w-0">
          <p className="font-mono font-semibold text-white">{item.registrationNumber}</p>
          <p className="truncate text-slate-300">
            {[item.brand, item.model].filter(Boolean).join(' ') || item.type}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-indigo-500/20 px-2 py-0.5 text-[10px] font-medium text-indigo-200">
          {String(item.status || '').replace(/_/g, ' ')}
        </span>
      </div>
    );
  }
  if (action === 'drivers') {
    return (
      <div
        key={idx}
        className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs"
      >
        <div className="min-w-0">
          <p className="truncate font-semibold text-white">{item.fullName}</p>
          <p className="text-slate-300">
            {item.mobileNumber} · {item.licenceType || 'DL'}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-medium text-emerald-200">
          {String(item.employmentStatus || '').replace(/_/g, ' ')}
        </span>
      </div>
    );
  }
  if (action === 'trips') {
    return (
      <div key={idx} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-mono font-semibold text-white">{item.tripNumber}</span>
          <span className="rounded-full bg-sky-500/20 px-2 py-0.5 text-[10px] font-medium text-sky-200">
            {String(item.tripStatus || '').replace(/_/g, ' ')}
          </span>
        </div>
        <p className="mt-0.5 truncate text-slate-300">
          {item.startingLocation} → {item.destination}
        </p>
      </div>
    );
  }
  if (action === 'maintenance') {
    return (
      <div key={idx} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate font-semibold text-white">{item.serviceType || 'Service'}</span>
          <span className="shrink-0 rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-medium text-amber-200">
            {String(item.status || '').replace(/_/g, ' ')}
          </span>
        </div>
        <p className="mt-0.5 truncate text-slate-300">{item.issueDescription}</p>
      </div>
    );
  }
  if (action === 'expenses') {
    return (
      <div
        key={idx}
        className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs"
      >
        <div className="min-w-0">
          <p className="truncate font-semibold text-white">{item.category}</p>
          <p className="truncate text-slate-300">{item.invoiceNumber || item.description || '—'}</p>
        </div>
        <span className="shrink-0 font-mono font-semibold text-white">
          ₹{Number(item.amount || 0).toLocaleString()}
        </span>
      </div>
    );
  }
  return (
    <div
      key={idx}
      className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs"
    >
      <span className="truncate font-medium text-white">
        {item.fileName || item.documentType || 'Record'}
      </span>
      <span className="shrink-0 text-[10px] text-slate-300">{item.status || ''}</span>
    </div>
  );
}

export default function VoiceAssistantPanel() {
  const { userProfile } = useAuth();

  const [isOpen, setIsOpen] = useState(false);
  const [voiceState, setVoiceState] = useState(VOICE_STATES.IDLE);
  const [isMuted, setIsMuted] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [transcript, setTranscript] = useState([]);
  const [liveResults, setLiveResults] = useState(null);

  const sessionIdRef = useRef(null);
  const isStartingRef = useRef(false);
  const livekitRoomRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const audioElsRef = useRef([]);
  const audioCtxRef = useRef(null);
  const rafRef = useRef(null);
  const endRef = useRef(null);
  const isMutedRef = useRef(false);
  const livekitModuleRef = useRef(null);

  // Preload livekit-client in the background so clicking the mic connects much faster.
  useEffect(() => {
    import('livekit-client')
      .then((mod) => {
        livekitModuleRef.current = mod;
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  const addEntry = useCallback((role, text) => {
    setTranscript((prev) => [...prev, createEntry(role, text)]);
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript, liveResults]);

  const stopAudioMeter = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        audioCtxRef.current.close();
      } catch {
        // ignore close errors
      }
      audioCtxRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  const startAudioMeter = useCallback(
    (mediaStreamTrack) => {
      stopAudioMeter();
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx || !mediaStreamTrack) return;
        const ctx = new AudioCtx();
        const source = ctx.createMediaStreamSource(new MediaStream([mediaStreamTrack]));
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.7;
        source.connect(analyser);
        audioCtxRef.current = ctx;

        const data = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          analyser.getByteFrequencyData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i += 1) {
            sum += data[i];
          }
          const avg = sum / data.length;
          const normalized = Math.min(1, avg / 90);
          setAudioLevel(normalized);
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      } catch {
        // Graceful fallback if Web Audio API is unavailable
      }
    },
    [stopAudioMeter]
  );

  const cleanupSession = useCallback(async () => {
    stopAudioMeter();
    audioElsRef.current.forEach((el) => {
      try {
        el.remove();
      } catch {
        // ignore
      }
    });
    audioElsRef.current = [];

    if (livekitRoomRef.current) {
      try {
        await livekitRoomRef.current.disconnect();
      } catch {
        // ignore
      }
      livekitRoomRef.current = null;
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // ignore
        }
      });
      mediaStreamRef.current = null;
    }

    const activeId = sessionIdRef.current;
    sessionIdRef.current = null;
    if (activeId) {
      endVoiceSession(activeId).catch(() => {});
    }

    isStartingRef.current = false;
    setIsMuted(false);
    setAudioLevel(0);
    setVoiceState(VOICE_STATES.IDLE);
  }, [stopAudioMeter]);

  const startSessionAutomatically = useCallback(async () => {
    if (isStartingRef.current || livekitRoomRef.current) return;
    isStartingRef.current = true;
    setErrorMessage('');
    setLiveResults(null);
    setTranscript([]);
    setIsMuted(false);
    setVoiceState(VOICE_STATES.CONNECTING);

    try {
      // Run mic permission, backend token request, and SDK loading in parallel to minimize delay.
      const [stream, res, lkMod] = await Promise.all([
        navigator.mediaDevices.getUserMedia({ audio: true }),
        createVoiceSession({ language: 'auto' }),
        livekitModuleRef.current
          ? Promise.resolve(livekitModuleRef.current)
          : import('livekit-client'),
      ]);
      mediaStreamRef.current = null;
      // Release the pre-warmed mic stream so LiveKit's setMicrophoneEnabled owns the sole audio capture track.
      stream.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // ignore
        }
      });
      livekitModuleRef.current = lkMod;

      const session = res?.data || res;
      sessionIdRef.current = session?.sessionId || null;

      if (!session?.wsUrl || !session?.token) {
        throw new Error('Voice service is currently unavailable. Please try again.');
      }

      const { Room, RoomEvent } = lkMod;
      const room = new Room();

      room.on(RoomEvent.TrackSubscribed, (track) => {
        if (track.kind === 'audio') {
          const audioEl = track.attach();
          audioEl.autoplay = true;
          audioEl.style.display = 'none';
          document.body.appendChild(audioEl);
          audioElsRef.current.push(audioEl);

          if (track.mediaStreamTrack) {
            startAudioMeter(track.mediaStreamTrack);
          }
          setVoiceState(VOICE_STATES.SPEAKING);
        }
      });

      room.on(RoomEvent.ActiveSpeakersChanged, (speakers) => {
        const remoteSpeaking = speakers.some((p) => !p.isLocal && p.audioLevel > 0.02);
        const remoteMaxLevel = speakers.reduce(
          (max, p) => (!p.isLocal ? Math.max(max, p.audioLevel || 0) : max),
          0
        );
        if (remoteMaxLevel > 0) {
          setAudioLevel((prev) => Math.max(prev * 0.6, Math.min(1, remoteMaxLevel * 1.4)));
        }
        if (remoteSpeaking) {
          setVoiceState(VOICE_STATES.SPEAKING);
        } else if (!isMutedRef.current) {
          setVoiceState((curr) =>
            curr === VOICE_STATES.SPEAKING ? VOICE_STATES.LISTENING : curr
          );
        }
      });

      room.on(RoomEvent.TranscriptionReceived, (segments, participant) => {
        segments.forEach((seg) => {
          if (!seg.final || !seg.text?.trim()) return;
          const isLocal = participant?.isLocal === true;
          addEntry(isLocal ? 'user' : 'assistant', seg.text.trim());
          if (isLocal) {
            setVoiceState(isMutedRef.current ? VOICE_STATES.MUTED : VOICE_STATES.THINKING);
          } else {
            setVoiceState(isMutedRef.current ? VOICE_STATES.MUTED : VOICE_STATES.LISTENING);
          }
        });
      });

      room.on(RoomEvent.DataReceived, (payload) => {
        try {
          const decoded = JSON.parse(new TextDecoder().decode(payload));
          if (decoded?.type === 'fleetflow_results') {
            setLiveResults({
              title: decoded.title,
              action: decoded.action,
              items: Array.isArray(decoded.items) ? decoded.items : [],
            });
          }
        } catch {
          // ignore non-JSON data packets
        }
      });

      room.on(RoomEvent.Disconnected, () => {
        stopAudioMeter();
        setVoiceState((curr) => (curr === VOICE_STATES.ERROR ? curr : VOICE_STATES.IDLE));
      });

      await room.connect(session.wsUrl, session.token);
      await room.startAudio().catch(() => {});
      await room.localParticipant.setMicrophoneEnabled(true);
      livekitRoomRef.current = room;
      isStartingRef.current = false;
      setVoiceState(VOICE_STATES.LISTENING);
    } catch (err) {
      await cleanupSession();
      const friendly =
        err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError'
          ? 'Microphone permission denied. Please allow access in your browser and click the mic icon again.'
          : err?.name === 'NotFoundError'
            ? 'No microphone detected on this device.'
            : err?.message || 'Unable to connect to FleetFlow Voice.';
      setErrorMessage(friendly);
      setVoiceState(VOICE_STATES.ERROR);
    }
  }, [addEntry, cleanupSession, startAudioMeter, stopAudioMeter]);

  const handleLauncherClick = useCallback(async () => {
    if (isOpen) {
      setIsOpen(false);
      await cleanupSession();
    } else {
      setIsOpen(true);
      await startSessionAutomatically();
    }
  }, [cleanupSession, isOpen, startSessionAutomatically]);

  const handleToggleMute = useCallback(async () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);

    if (livekitRoomRef.current) {
      try {
        await livekitRoomRef.current.localParticipant.setMicrophoneEnabled(!nextMuted);
      } catch {
        // Keep UI consistent with local track fallback
      }
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = !nextMuted;
      });
    }

    setVoiceState((curr) => {
      if (nextMuted) return VOICE_STATES.MUTED;
      if (curr === VOICE_STATES.MUTED) return VOICE_STATES.LISTENING;
      return curr;
    });
  }, [isMuted]);

  // Support Escape key to close the assistant panel cleanly.
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        cleanupSession();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cleanupSession, isOpen]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanupSession();
    };
  }, [cleanupSession]);

  const roleLabel = String(userProfile?.role || '').replace(/_/g, ' ');
  const orbScale =
    voiceState === VOICE_STATES.SPEAKING
      ? 1 + audioLevel * 0.28
      : voiceState === VOICE_STATES.MUTED
        ? 0.94
        : 1;

  const orbCoreGradient =
    voiceState === VOICE_STATES.MUTED
      ? 'from-slate-600 via-slate-700 to-slate-800'
      : voiceState === VOICE_STATES.ERROR
        ? 'from-rose-500 via-rose-600 to-red-800'
        : voiceState === VOICE_STATES.SPEAKING
          ? 'from-violet-400 via-indigo-500 to-fuchsia-600'
          : voiceState === VOICE_STATES.LISTENING
            ? 'from-indigo-400 via-violet-500 to-purple-600'
            : 'from-indigo-500 via-purple-600 to-slate-800';

  const orbGlow =
    voiceState === VOICE_STATES.MUTED
      ? '0 0 24px rgba(100,116,139,0.25)'
      : voiceState === VOICE_STATES.ERROR
        ? '0 0 36px rgba(244,63,94,0.45)'
        : voiceState === VOICE_STATES.SPEAKING
          ? `0 0 ${40 + audioLevel * 50}px rgba(139,92,246,${0.45 + audioLevel * 0.4})`
          : '0 0 42px rgba(99,102,241,0.45)';

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 sm:bottom-5 sm:right-5">
      {/* Premium Floating Voice Assistant Overlay (auto-expands when displaying results) */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="FleetFlow AI Voice Assistant"
          className={`page-enter flex max-h-[calc(100vh-5.5rem)] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-cyan-400/20 bg-gradient-to-b from-[#0b1324] via-[#10182b] to-[#1a1640] text-white shadow-2xl shadow-slate-950/70 transition-all duration-300 ${
            liveResults?.items?.length
              ? 'h-[600px] sm:w-[680px]'
              : 'h-[520px] sm:w-[440px]'
          }`}
        >
          {/* Minimal Title Strip */}
          <div className="flex items-center justify-between px-5 pt-4 pb-1">
            <div className="flex items-center gap-2 min-w-0">
              <span className="h-2 w-2 rounded-full bg-indigo-400" />
              <span className="truncate text-xs font-semibold tracking-wide text-slate-200">
                FleetFlow AI
              </span>
            </div>
            {roleLabel ? (
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-indigo-200">
                {roleLabel}
              </span>
            ) : null}
          </div>

          {/* Primary Visual: Compact header row when showing results, large centered orb otherwise */}
          <div
            className={`relative flex shrink-0 items-center transition-all duration-300 ${
              liveResults?.items?.length
                ? 'flex-row gap-3.5 border-b border-white/10 px-5 py-2.5'
                : 'flex-col justify-center py-6'
            }`}
          >
            <div
              className={`relative flex shrink-0 items-center justify-center transition-all duration-300 ${
                liveResults?.items?.length ? 'h-14 w-14' : 'h-32 w-32'
              }`}
            >
              {/* Outer audio-reactive ripple rings */}
              {voiceState === VOICE_STATES.LISTENING && (
                <>
                  <span className="orb-ripple absolute inset-0 rounded-full border border-indigo-400/50" />
                  <span
                    className="orb-ripple absolute inset-0 rounded-full border border-purple-400/40"
                    style={{ animationDelay: '1.1s' }}
                  />
                </>
              )}

              {voiceState === VOICE_STATES.SPEAKING && (
                <>
                  <span
                    className="absolute inset-0 rounded-full border border-violet-300/60 transition-transform duration-75"
                    style={{
                      transform: `scale(${1.12 + audioLevel * 0.42})`,
                      opacity: 0.35 + audioLevel * 0.45,
                    }}
                  />
                  <span
                    className="absolute inset-0 rounded-full border border-fuchsia-400/40 transition-transform duration-100"
                    style={{
                      transform: `scale(${1.24 + audioLevel * 0.58})`,
                      opacity: 0.2 + audioLevel * 0.35,
                    }}
                  />
                </>
              )}

              {(voiceState === VOICE_STATES.CONNECTING || voiceState === VOICE_STATES.THINKING) && (
                <span className="orb-spin absolute -inset-2 rounded-full border-2 border-transparent border-t-indigo-400 border-r-purple-400" />
              )}

              {/* Core Glowing AI Voice Orb (cyan → indigo → purple radial waveform) */}
              <div
                className={`relative flex items-center justify-center border border-cyan-400/35 bg-[#0b1324]/90 backdrop-blur-md transition-all duration-200 ${
                  liveResults?.items?.length ? 'h-12 w-12 rounded-2xl' : 'h-28 w-28 rounded-3xl'
                } ${
                  voiceState === VOICE_STATES.IDLE
                    ? 'orb-breathe'
                    : voiceState === VOICE_STATES.LISTENING
                      ? 'orb-listen'
                      : ''
                }`}
                style={{
                  transform:
                    voiceState === VOICE_STATES.SPEAKING || voiceState === VOICE_STATES.MUTED
                      ? `scale(${orbScale})`
                      : undefined,
                  boxShadow: orbGlow,
                }}
              >
                {voiceState === VOICE_STATES.MUTED ? (
                  <MicOff
                    className={`relative z-10 text-slate-400 ${
                      liveResults?.items?.length ? 'h-5 w-5' : 'h-9 w-9'
                    }`}
                  />
                ) : (
                  <svg
                    viewBox="0 0 80 80"
                    className={liveResults?.items?.length ? 'h-10 w-10' : 'h-24 w-24'}
                    fill="none"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="ffOrbGrad" x1="10" y1="40" x2="70" y2="40" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#38bdf8" />
                        <stop offset="50%" stopColor="#818cf8" />
                        <stop offset="100%" stopColor="#e879f9" />
                      </linearGradient>
                      <filter id="ffOrbGlow" x="-25%" y="-25%" width="150%" height="150%">
                        <feGaussianBlur stdDeviation="1.8" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>

                    <path
                      d="M40 7 C46 7 49 13 55 14 C61 15 65 14 68 20 C70 26 67 32 70 38 C73 44 70 50 66 54 C62 58 63 64 56 67 C50 70 46 67 40 72 C34 67 30 70 24 67 C17 64 18 58 14 54 C10 50 7 44 10 38 C13 32 10 26 12 20 C15 14 19 15 25 14 C31 13 34 7 40 7 Z"
                      stroke="url(#ffOrbGrad)"
                      strokeWidth="1.4"
                      strokeOpacity="0.65"
                      className={
                        voiceState === VOICE_STATES.SPEAKING ||
                        voiceState === VOICE_STATES.LISTENING ||
                        voiceState === VOICE_STATES.CONNECTING
                          ? 'orb-spin'
                          : ''
                      }
                      style={{ transformOrigin: '40px 40px', animationDuration: voiceState === VOICE_STATES.SPEAKING ? '6s' : '12s' }}
                    />
                    <circle cx="40" cy="40" r="24" stroke="url(#ffOrbGrad)" strokeWidth="1.9" filter="url(#ffOrbGlow)" />

                    {/* Left waveform */}
                    <g stroke="url(#ffOrbGrad)" strokeWidth="2.2" strokeLinecap="round">
                      <line x1="21" y1="38" x2="21" y2="42" />
                      <line x1="25" y1="34" x2="25" y2="46" />
                      <line x1="29" y1="30" x2="29" y2="50" />
                    </g>

                    {/* Center mic */}
                    <g filter="url(#ffOrbGlow)">
                      <rect x="34.5" y="25" width="11" height="19" rx="5.5" fill="url(#ffOrbGrad)" />
                      <path d="M32 39 A8 8 0 0 0 48 39" stroke="url(#ffOrbGrad)" strokeWidth="2.2" strokeLinecap="round" />
                      <line x1="40" y1="47" x2="40" y2="53" stroke="url(#ffOrbGrad)" strokeWidth="2.2" strokeLinecap="round" />
                      <line x1="35" y1="53" x2="45" y2="53" stroke="url(#ffOrbGrad)" strokeWidth="2.2" strokeLinecap="round" />
                    </g>

                    {/* Right waveform */}
                    <g stroke="url(#ffOrbGrad)" strokeWidth="2.2" strokeLinecap="round">
                      <line x1="51" y1="30" x2="51" y2="50" />
                      <line x1="55" y1="34" x2="55" y2="46" />
                      <line x1="59" y1="38" x2="59" y2="42" />
                    </g>
                  </svg>
                )}
              </div>
            </div>

            <div className={liveResults?.items?.length ? 'min-w-0 flex-1' : 'flex flex-col items-center'}>
              <p
                className={`text-xs font-medium tracking-wide text-indigo-200 ${
                  liveResults?.items?.length ? '' : 'mt-3'
                }`}
              >
                {STATE_LABELS[voiceState] || 'Ready'}
              </p>

              {errorMessage && (
                <p className="mt-1.5 rounded-lg border border-rose-400/30 bg-rose-500/15 px-3 py-1.5 text-[11px] text-rose-200">
                  {errorMessage}
                </p>
              )}
            </div>
          </div>

          {/* Main Area: Spacious Live Data Cards (never crowded out by chat bubbles) */}
          <div className="flex-1 overflow-y-auto px-4 py-3">
            {liveResults && liveResults.items.length > 0 ? (
              <div className="space-y-2.5 rounded-xl border border-cyan-400/20 bg-slate-900/50 p-3.5">
                <p className="text-xs font-semibold tracking-wide text-cyan-200">
                  {liveResults.title}{' '}
                  <span className="font-normal text-slate-400">({liveResults.items.length})</span>
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {liveResults.items.map((item, idx) =>
                    renderResultRow(liveResults.action, item, idx)
                  )}
                </div>
              </div>
            ) : null}

            {/* When no cards are displayed, show clean transcript list directly in main space */}
            {!(liveResults && liveResults.items.length > 0) && transcript.length > 0 && (
              <div className="space-y-2">
                {transcript.slice(-6).map((entry) => (
                  <div
                    key={entry.id}
                    className={`rounded-lg border-l-2 bg-white/[0.04] px-3 py-2 backdrop-blur-sm ${
                      entry.role === 'user'
                        ? 'border-cyan-400/70'
                        : 'border-violet-400/70'
                    }`}
                  >
                    <p
                      className={`mb-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                        entry.role === 'user' ? 'text-cyan-300' : 'text-violet-300'
                      }`}
                    >
                      {entry.role === 'user' ? 'You' : 'Assistant'}
                    </p>
                    <p className="text-xs leading-relaxed text-slate-100">{entry.text}</p>
                  </div>
                ))}
                <div ref={endRef} />
              </div>
            )}
          </div>

          {/* Sleek Minimal Live Caption Bar when cards are visible */}
          {liveResults && liveResults.items.length > 0 && transcript.length > 0 && (
            <div className="max-h-28 shrink-0 space-y-1.5 overflow-y-auto border-t border-white/10 bg-slate-950/40 px-4 py-2.5">
              {transcript.slice(-2).map((entry) => (
                <div
                  key={entry.id}
                  className={`flex items-start gap-2 rounded-md border-l-2 bg-white/[0.03] px-2.5 py-1.5 ${
                    entry.role === 'user'
                      ? 'border-cyan-400/70'
                      : 'border-violet-400/70'
                  }`}
                >
                  <span
                    className={`mt-0.5 shrink-0 text-[9px] font-bold uppercase tracking-wider ${
                      entry.role === 'user' ? 'text-cyan-300' : 'text-violet-300'
                    }`}
                  >
                    {entry.role === 'user' ? 'You' : 'AI'}
                  </span>
                  <p className="text-[11px] leading-snug text-slate-200">{entry.text}</p>
                </div>
              ))}
              <div ref={endRef} />
            </div>
          )}

          {/* Single Control Only: Mute / Unmute */}
          <div className="flex shrink-0 items-center justify-center border-t border-white/10 py-4">
            <button
              type="button"
              onClick={handleToggleMute}
              disabled={voiceState === VOICE_STATES.CONNECTING || voiceState === VOICE_STATES.ERROR}
              aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
              title={isMuted ? 'Unmute microphone' : 'Mute microphone'}
              className={`flex h-12 w-12 items-center justify-center rounded-full shadow-lg transition-all duration-200 focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:opacity-40 ${
                isMuted
                  ? 'bg-rose-600 text-white ring-rose-500/30 hover:bg-rose-500'
                  : 'bg-white/15 text-white ring-1 ring-white/25 hover:bg-white/25'
              }`}
            >
              {isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </button>
          </div>
        </div>
      )}

      {/* Floating Circular Microphone Launcher (original clean look) */}
      <button
        type="button"
        onClick={handleLauncherClick}
        aria-label={isOpen ? 'Close FleetFlow Voice Assistant' : 'Open FleetFlow Voice Assistant'}
        title={isOpen ? 'Close Voice Assistant (Esc)' : 'FleetFlow Voice Assistant'}
        className={`flex h-14 w-14 items-center justify-center rounded-full border text-white shadow-xl transition-all duration-200 hover:scale-105 focus:outline-none focus:ring-4 focus:ring-indigo-500/40 ${
          isOpen
            ? 'border-indigo-400/60 bg-indigo-600 shadow-indigo-900/50'
            : 'border-indigo-400/40 bg-[#0f172a] shadow-slate-950/50 hover:border-purple-400/70'
        }`}
      >
        <Mic className="h-6 w-6" />
      </button>
    </div>
  );
}
