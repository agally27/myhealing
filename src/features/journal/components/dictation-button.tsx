"use client";

import { Mic, MicOff } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";

// Minimal typings for the Web Speech API (not yet in lib.dom for all browsers).
type RecognitionResultEvent = {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
};
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: RecognitionResultEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start(): void;
  stop(): void;
};
type RecognitionCtor = new () => Recognition;

function getRecognition(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const subscribe = () => () => {};

/**
 * Voice-to-text via the browser's own speech recognition. Shown only where
 * supported. Text is appended to the field; nothing is recorded or stored by us.
 */
export function DictationButton({ onText }: { onText: (text: string) => void }) {
  const supported = useSyncExternalStore(
    subscribe,
    () => getRecognition() !== null,
    () => false,
  );
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<Recognition | null>(null);

  useEffect(() => () => recognitionRef.current?.stop(), []);

  if (!supported) return null;

  function toggle() {
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }
    const Ctor = getRecognition();
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = "en-GB";
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (e) => {
      let text = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) text += e.results[i][0].transcript;
      }
      if (text.trim()) onText(text.trim());
    };
    rec.onerror = (e) => {
      setError(
        e.error === "not-allowed"
          ? "Microphone access was blocked. You can allow it in your browser settings."
          : "Dictation stopped. You can try again.",
      );
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setError(null);
    rec.start();
    setListening(true);
  }

  return (
    <div className="space-y-1">
      <Button
        type="button"
        variant={listening ? "default" : "outline"}
        size="sm"
        onClick={toggle}
        aria-pressed={listening}
      >
        {listening ? <MicOff aria-hidden="true" /> : <Mic aria-hidden="true" />}
        {listening ? "Stop dictation" : "Dictate"}
      </Button>
      <p className="text-xs text-muted-foreground" role={error ? "alert" : undefined}>
        {error ??
          (listening
            ? "Listening… speak naturally."
            : "Uses your browser's speech recognition, which may send audio to your browser provider to transcribe.")}
      </p>
    </div>
  );
}
