import { useCallback, useEffect, useRef, useState } from 'react';

const TUNE_TIMEOUT_MS = 10000;

/**
 * Audio playback state machine for live radio streams:
 * 'idle' -> 'tuning' -> 'live' | 'error'
 * 'live' -> 'paused' -> 'tuning' -> 'live'
 */
export function useAudioPlayer() {
  const audioRef = useRef(null);
  const timeoutRef = useRef(null);
  const currentIdRef = useRef(null);
  const volumeRef = useRef(0.8);
  const mutedRef = useRef(false);

  const [status, setStatus] = useState('idle'); // idle | tuning | live | paused | error
  const [errorReason, setErrorReason] = useState('');
  const [volume, setVolume] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [currentStation, setCurrentStation] = useState(null);

  const clearTuneTimeout = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    const audio = new Audio();
    // Do NOT force crossOrigin='anonymous' — many public Icecast/Shoutcast streams
    // omit CORS headers and fail completely when crossOrigin is set.
    audio.preload = 'none';
    audio.volume = volumeRef.current;
    audioRef.current = audio;

    const handlePlaying = () => {
      clearTuneTimeout();
      setErrorReason('');
      setStatus('live');
    };

    const handleWaiting = () => {
      if (!audio.paused && audio.src) {
        setStatus((prev) => (prev === 'live' ? 'tuning' : prev));
      }
    };

    const handlePause = () => {
      clearTuneTimeout();
      setStatus((prev) => (prev === 'error' || prev === 'idle' ? prev : 'paused'));
    };

    const handleError = () => {
      clearTuneTimeout();
      setErrorReason('Stream unavailable or offline');
      setStatus('error');
    };

    audio.addEventListener('playing', handlePlaying);
    audio.addEventListener('waiting', handleWaiting);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('error', handleError);

    return () => {
      clearTuneTimeout();
      audio.removeEventListener('playing', handlePlaying);
      audio.removeEventListener('waiting', handleWaiting);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('error', handleError);
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      audioRef.current = null;
    };
  }, [clearTuneTimeout]);

  const startStream = useCallback(
    (station) => {
      const audio = audioRef.current;
      if (!audio || !station?.streamUrl) return;

      clearTuneTimeout();
      setErrorReason('');
      setCurrentStation(station);
      currentIdRef.current = station.id;
      setStatus('tuning');

      audio.pause();
      audio.src = station.streamUrl;
      audio.volume = mutedRef.current ? 0 : volumeRef.current;

      timeoutRef.current = setTimeout(() => {
        if (currentIdRef.current === station.id && audio.paused) {
          setErrorReason('Connection timed out');
          setStatus('error');
        } else if (currentIdRef.current === station.id && audio.readyState < 2) {
          setErrorReason('Stream is taking too long to respond');
          setStatus('error');
        }
      }, TUNE_TIMEOUT_MS);

      audio.play().catch((err) => {
        // Ignore aborts triggered by switching quickly to another station
        if (err?.name === 'AbortError') return;
        clearTuneTimeout();
        if (err?.name === 'NotAllowedError') {
          setErrorReason('Tap play to start audio');
          setStatus('paused');
        } else {
          setErrorReason('Stream unavailable or offline');
          setStatus('error');
        }
      });
    },
    [clearTuneTimeout]
  );

  const togglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentStation) return;

    if (status === 'live' || status === 'tuning') {
      clearTuneTimeout();
      audio.pause();
      setStatus('paused');
    } else {
      startStream(currentStation);
    }
  }, [clearTuneTimeout, currentStation, startStream, status]);

  const setAudioVolume = useCallback((nextValue) => {
    const clamped = Math.max(0, Math.min(1, Number(nextValue)));
    volumeRef.current = clamped;
    setVolume(clamped);

    const nextMuted = clamped === 0;
    mutedRef.current = nextMuted;
    setIsMuted(nextMuted);

    if (audioRef.current) {
      audioRef.current.volume = clamped;
      audioRef.current.muted = nextMuted;
    }
  }, []);

  const toggleMute = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (mutedRef.current) {
      const restored = volumeRef.current > 0 ? volumeRef.current : 0.7;
      volumeRef.current = restored;
      mutedRef.current = false;
      setVolume(restored);
      setIsMuted(false);
      audio.volume = restored;
      audio.muted = false;
    } else {
      mutedRef.current = true;
      setIsMuted(true);
      audio.muted = true;
    }
  }, []);

  return {
    status,
    errorReason,
    volume,
    isMuted,
    currentStation,
    startStream,
    togglePlayPause,
    setAudioVolume,
    toggleMute
  };
}
