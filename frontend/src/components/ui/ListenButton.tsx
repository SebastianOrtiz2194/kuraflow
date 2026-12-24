import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { Square, Volume2 } from 'lucide-react';
import './ListenButton.css';

/** A bit slower than normal speech. */
const RATE = 0.9;

const never = () => () => {};

/** Reads a text aloud with the voices of the browser. Browsers without them don't show it. */
export function ListenButton({ text, lang }: { text: string; lang: 'ja-JP' | 'en-US' }) {
  const canSpeak = useSyncExternalStore(never, () => 'speechSynthesis' in window, () => false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  const toggle = () => {
    window.speechSynthesis.cancel();
    if (isSpeaking) return setIsSpeaking(false);

    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = lang;
    speech.rate = RATE;
    speech.voice = window.speechSynthesis.getVoices().find(voice => voice.lang.startsWith(lang.slice(0, 2))) ?? null;
    speech.onend = () => setIsSpeaking(false);
    speech.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(speech);
  };

  if (!canSpeak) return null;
  return (
    <button type="button" className="listen" aria-label={isSpeaking ? 'Stop' : 'Listen'} onClick={toggle}>
      {isSpeaking ? <Square size={16} aria-hidden="true" className="fill-current" /> : <Volume2 size={22} aria-hidden="true" />}
    </button>
  );
}
