"use client";

import { LuMic as Mic, LuMicOff as MicOff } from "react-icons/lu";
import { useRef, useState } from "react";

type SpeechResultEvent = {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
};

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  onresult: ((event: SpeechResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

export function VoiceInput({
  onTranscript,
  disabled = false,
  buttonLabel = "Falar os itens",
  listeningLabel = "Parar gravação",
}: {
  onTranscript: (transcript: string) => void;
  disabled?: boolean;
  buttonLabel?: string;
  listeningLabel?: string;
}) {
  const [listening, setListening] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [message, setMessage] = useState("");
  const recognition = useRef<SpeechRecognitionLike | null>(null);

  function toggleRecording() {
    if (listening) {
      recognition.current?.stop();
      return;
    }
    const SpeechRecognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setUnavailable(true);
      return;
    }

    const recorder = new SpeechRecognition();
    recorder.lang = "pt-BR";
    recorder.interimResults = false;
    recorder.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript ?? "")
        .join(" ")
        .trim();
      if (transcript) {
        onTranscript(transcript);
        setMessage("Transcrição adicionada. Revise o texto antes de salvar.");
      }
    };
    recorder.onerror = (event) => {
      setMessage(
        event.error === "not-allowed"
          ? "Permita o acesso ao microfone para ditar."
          : "Não foi possível transcrever. Você pode digitar os itens.",
      );
      setListening(false);
    };
    recorder.onend = () => setListening(false);
    recognition.current = recorder;
    setMessage("");
    setListening(true);
    recorder.start();
  }

  if (unavailable) {
    return (
      <p className="text-xs leading-5 text-stone-500">
        Ditado não disponível neste navegador. Você ainda pode digitar os itens.
      </p>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={toggleRecording}
        disabled={disabled}
        aria-pressed={listening}
        className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold transition ${
          listening
            ? "bg-[#ff4d91]/10 text-[#ff4d91] hover:bg-[#ff4d91]/15"
            : "bg-[#e9eee7] text-[#315746] hover:bg-white/10"
        } disabled:cursor-not-allowed disabled:opacity-50`}
      >
        {listening ? <MicOff size={17} /> : <Mic size={17} />}
        {listening ? listeningLabel : buttonLabel}
      </button>
      <span className="text-xs leading-5 text-stone-500">
        {message || (listening ? "Estou ouvindo… fale em português." : "O navegador transcreve e pode processar o áudio online; o app não guarda a gravação.")}
      </span>
    </div>
  );
}
