'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Volume2, Square, VolumeX } from 'lucide-react';
import './AudioPlayer.css';

const LEARNER_SPEECH_RATE = 0.9;

interface AudioPlayerProps {
  src?: string;
  text?: string;
  lang?: string;
  label?: string;
  compact?: boolean;
  className?: string;
}

export function AudioPlayer({
  src,
  text,
  lang,
  label = 'Listen',
  compact = false,
  className = '',
}: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioFailed, setAudioFailed] = useState(false);
  const [speechFailed, setSpeechFailed] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speakText = useCallback(() => {
    const textToSpeak = text || label;
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !textToSpeak) {
      setSpeechFailed(true);
      setIsPlaying(false);
      return;
    }

    try {
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      
      const isJapanese = lang?.startsWith('ja') || /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]/.test(textToSpeak);
      utterance.lang = lang || (isJapanese ? 'ja-JP' : 'en-US');
      utterance.rate = LEARNER_SPEECH_RATE;

      const voices = window.speechSynthesis.getVoices();
      const matchedVoice = voices.find((v) => v.lang.startsWith(utterance.lang.slice(0, 2)));
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }

      utterance.onstart = () => {
        setIsPlaying(true);
        setSpeechFailed(false);
        setProgress(30);
      };

      utterance.onend = () => {
        setIsPlaying(false);
        setProgress(0);
      };

      utterance.onerror = () => {
        setIsPlaying(false);
        setSpeechFailed(true);
        setProgress(0);
      };

      window.speechSynthesis.speak(utterance);
    } catch {
      setSpeechFailed(true);
      setIsPlaying(false);
    }
  }, [text, label, lang]);

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      if (audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setIsPlaying(false);
      setProgress(0);
      return;
    }

    if (src && !audioFailed) {
      const audio = audioRef.current;
      if (audio) {
        audio.play().catch(() => {
          speakText();
        });
        return;
      }
    }

    speakText();
  }, [isPlaying, src, audioFailed, speakText]);

  const handleTimeUpdate = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !audio.duration) return;
    setProgress((audio.currentTime / audio.duration) * 100);
  }, []);

  const handleEnded = useCallback(() => {
    setIsPlaying(false);
    setProgress(0);
  }, []);

  const handlePlay = useCallback(() => setIsPlaying(true), []);
  const handlePause = useCallback(() => setIsPlaying(false), []);

  const handleError = useCallback(() => {
    setAudioFailed(true);
    setIsPlaying(false);
  }, []);

  return (
    <div className={`audio-player ${compact ? 'audio-player--compact' : ''} ${className}`}>
      {src && (
        <audio
          ref={audioRef}
          src={src}
          preload="none"
          onTimeUpdate={handleTimeUpdate}
          onEnded={handleEnded}
          onPlay={handlePlay}
          onPause={handlePause}
          onError={handleError}
        />
      )}

      <button
        type="button"
        className={`audio-play-btn ${isPlaying ? 'audio-play-btn--playing' : ''}`}
        onClick={togglePlay}
        aria-label={isPlaying ? 'Pause audio' : 'Play pronunciation'}
        title={isPlaying ? 'Stop' : `Listen to ${text || label}`}
      >
        {isPlaying ? (
          <Square size={14} className="fill-current" />
        ) : speechFailed && !text ? (
          <VolumeX size={16} />
        ) : (
          <Volume2 size={16} />
        )}
      </button>

      {!compact && (
        <>
          <span className="audio-label">{label}</span>

          <div className="audio-progress-track">
            <div
              className="audio-progress-fill"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className={`audio-waveform ${isPlaying ? 'audio-waveform--active' : ''}`}>
            <span className="waveform-bar" />
            <span className="waveform-bar" />
            <span className="waveform-bar" />
            <span className="waveform-bar" />
            <span className="waveform-bar" />
          </div>
        </>
      )}
    </div>
  );
}
