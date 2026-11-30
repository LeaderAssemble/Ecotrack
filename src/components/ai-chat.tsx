"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bot,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useI18n } from "@/i18n";

interface UiMsg {
  role: "user" | "assistant";
  content: string;
}

interface VoiceRecognitionResult {
  isFinal: boolean;
  0: { transcript: string };
}

interface VoiceRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult:
    | ((event: {
        resultIndex: number;
        results: ArrayLike<VoiceRecognitionResult>;
      }) => void)
    | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface VoiceWindow extends Window {
  SpeechRecognition?: new () => VoiceRecognition;
  webkitSpeechRecognition?: new () => VoiceRecognition;
}

const subscribeToVoiceSupport = () => () => {};
const getVoiceInputSupport = () => {
  const voiceWindow = window as VoiceWindow;
  return Boolean(voiceWindow.SpeechRecognition || voiceWindow.webkitSpeechRecognition);
};
const getVoiceOutputSupport = () =>
  "speechSynthesis" in window &&
  typeof SpeechSynthesisUtterance !== "undefined";
const getServerVoiceSupport = () => false;

const spring = { type: "spring", stiffness: 420, damping: 32 } as const;

export default function AiChat() {
  const { t, lang } = useI18n();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<UiMsg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const voiceInputAvailable = useSyncExternalStore(
    subscribeToVoiceSupport,
    getVoiceInputSupport,
    getServerVoiceSupport
  );
  const voiceOutputAvailable = useSyncExternalStore(
    subscribeToVoiceSupport,
    getVoiceOutputSupport,
    getServerVoiceSupport
  );
  const [speakReplies, setSpeakReplies] = useState(true);
  const [voiceMessage, setVoiceMessage] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<VoiceRecognition | null>(null);
  const transcriptRef = useRef("");
  const speakRepliesRef = useRef(true);

  useEffect(
    () => () => {
      recognitionRef.current?.abort();
      window.speechSynthesis?.cancel();
    },
    []
  );

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  const speak = (text: string) => {
    if (!voiceOutputAvailable) {
      setVoiceMessage(t("chat.speakerUnsupported"));
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voiceLang = /[\u0900-\u097F]/.test(text) ? "hi-IN" : "en-IN";
      utterance.lang = voiceLang;
      utterance.rate = 0.9;
      const voice = window.speechSynthesis
        .getVoices()
        .find((candidate) => candidate.lang.toLowerCase().startsWith(voiceLang.slice(0, 2)));
      if (voice) utterance.voice = voice;
      utterance.onstart = () => setVoiceMessage(t("chat.speaking"));
      utterance.onend = () => setVoiceMessage(t("chat.speechFinished"));
      utterance.onerror = (event) => {
        if (event.error !== "canceled" && event.error !== "interrupted") {
          setVoiceMessage(t("chat.speechError"));
        }
      };
      window.speechSynthesis.speak(utterance);
    } catch {
      setVoiceMessage(t("chat.speechError"));
    }
  };

  const stopListening = () => {
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    recognition?.abort();
    setListening(false);
  };

  const toggleListening = () => {
    if (listening) {
      stopListening();
      setVoiceMessage(t("chat.voiceStopped"));
      return;
    }
    if (busy) return;
    if (!voiceInputAvailable) {
      setVoiceMessage(t("chat.micUnsupported"));
      return;
    }

    const voiceWindow = window as VoiceWindow;
    const Recognition =
      voiceWindow.SpeechRecognition || voiceWindow.webkitSpeechRecognition;
    if (!Recognition) {
      setVoiceMessage(t("chat.micUnsupported"));
      return;
    }

    const recognition = new Recognition();
    recognition.lang = lang === "hi" ? "hi-IN" : "en-IN";
    recognition.continuous = false;
    recognition.interimResults = true;
    transcriptRef.current = input.trim();
    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const transcript = event.results[i][0].transcript.trim();
        if (event.results[i].isFinal) {
          transcriptRef.current = [transcriptRef.current, transcript]
            .filter(Boolean)
            .join(" ");
        } else {
          interim = [interim, transcript].filter(Boolean).join(" ");
        }
      }
      setInput([transcriptRef.current, interim].filter(Boolean).join(" "));
    };
    recognition.onerror = (event) => {
      setVoiceMessage(
        event.error === "not-allowed" || event.error === "service-not-allowed"
          ? t("chat.micPermission")
          : event.error === "no-speech"
            ? t("chat.noSpeech")
            : t("chat.voiceError")
      );
    };
    recognition.onend = () => {
      if (recognitionRef.current === recognition) {
        recognitionRef.current = null;
        setListening(false);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
      setVoiceMessage(t("chat.listening"));
    } catch {
      recognitionRef.current = null;
      setListening(false);
      setVoiceMessage(t("chat.voiceError"));
    }
  };

  const toggleSpeechReplies = () => {
    const next = !speakRepliesRef.current;
    speakRepliesRef.current = next;
    setSpeakReplies(next);
    if (!next) window.speechSynthesis?.cancel();
    setVoiceMessage(t(next ? "chat.speechEnabled" : "chat.speechDisabled"));
  };

  const send = async (preset?: string) => {
    const text = (preset ?? input).trim();
    if (!text || busy) return;
    if (recognitionRef.current) stopListening();
    const next: UiMsg[] = [
      ...messages.slice(-39),
      { role: "user", content: text },
    ];
    setMessages(next);
    setInput("");
    setBusy(true);
    let reply: string;
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(15_000),
        body: JSON.stringify({
          messages: next.slice(-8),
          lang: /[\u0900-\u097F]/.test(text) ? "hi" : lang,
        }),
      });
      if (!res.ok) throw new Error(`Chat request failed: HTTP ${res.status}`);
      const data = await res.json();
      reply =
        data?.reply ??
        (lang === "hi"
          ? "माफ़ करें, अभी जवाब नहीं मिल पाया। कृपया दोबारा कोशिश करें।"
          : "Sorry, I couldn't answer right now. Please try again.");
    } catch {
      const networkMessage: UiMsg = {
        role: "assistant",
        content:
          lang === "hi"
            ? "नेटवर्क समस्या हुई। एक बार फिर कोशिश करें।"
            : "Network issue. Please try once more.",
      };
      setMessages((m) => [...m, networkMessage].slice(-40));
      return;
    } finally {
      setBusy(false);
    }

    const assistantMessage: UiMsg = { role: "assistant", content: reply };
    setMessages((m) => [...m, assistantMessage].slice(-40));
    if (speakRepliesRef.current) speak(reply);
  };

  const clearChat = () => {
    setMessages([]);
  };

  const chips: { key: string; q: string }[] = [
    { key: "c1", q: lang === "hi" ? "मेरा फुटप्रिंट कितना है?" : "What's my footprint?" },
    { key: "c2", q: lang === "hi" ? "इसे कैसे कम करूँ?" : "How do I reduce it?" },
    { key: "c3", q: lang === "hi" ? "CO₂e फ़ॉर्मूला क्या है?" : "What's the CO₂e formula?" },
    { key: "c4", q: lang === "hi" ? "मेरा लक्ष्य कैसा चल रहा है?" : "How's my goal going?" },
  ];

  const defaultVoiceMessage =
    !voiceInputAvailable && !voiceOutputAvailable
      ? t("chat.voiceUnsupported")
      : !voiceInputAvailable
        ? t("chat.micUnsupported")
        : !voiceOutputAvailable
          ? t("chat.speakerUnsupported")
          : t("chat.voiceHint");

  return (
    <>
      {/* floating launcher — bottom-left, never collides with the + speed dial */}
      <motion.button
        type="button"
        onClick={() => {
          if (open) {
            stopListening();
            window.speechSynthesis?.cancel();
          }
          setOpen((v) => !v);
        }}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.92 }}
        aria-label={open ? t("chat.close") : t("chat.open")}
        aria-expanded={open}
        className="fixed bottom-24 left-4 z-50 flex h-13 w-13 items-center justify-center rounded-full bg-forest text-white shadow-[0_10px_35px_rgba(22,101,52,0.4)] ring-4 ring-mist md:bottom-7 md:left-[264px]"
      >
        <span className="absolute inset-0 animate-ping rounded-full bg-leaf/25 [animation-duration:2.6s]" />
        <AnimatePresence mode="wait" initial={false}>
          {open ? (
            <motion.span key="x" initial={{ rotate: -60, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 60, opacity: 0 }} transition={spring}>
              <X className="relative h-5 w-5" />
            </motion.span>
          ) : (
            <motion.span key="bot" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} transition={spring}>
              <Bot className="relative h-5.5 w-5.5" />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.94 }}
            transition={spring}
            style={{ transformOrigin: "bottom left" }}
            className="fixed bottom-40 left-4 z-50 flex max-h-[calc(100dvh-12rem)] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-[0_24px_70px_rgba(0,0,0,0.28)] md:bottom-24 md:left-[264px] md:max-h-[calc(100dvh-9rem)]"
            role="dialog"
            aria-label={t("chat.title")}
          >
            {/* header */}
            <div className="flex items-center gap-3 bg-gradient-to-r from-forest to-forest-dark px-4 py-3.5 text-white">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
                <Sparkles className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-extrabold leading-tight">{t("chat.title")}</p>
                <p className="truncate text-[11px] font-medium text-white/75">{t("chat.subtitle")}</p>
              </div>
              <button
                type="button"
                onClick={toggleSpeechReplies}
                disabled={!voiceOutputAvailable}
                aria-label={t(speakReplies ? "chat.speechEnabled" : "chat.speechDisabled")}
                aria-pressed={speakReplies}
                title={t(speakReplies ? "chat.speechEnabled" : "chat.speechDisabled")}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/10 transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {speakReplies ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
              </button>
              <button
                type="button"
                onClick={clearChat}
                disabled={busy}
                aria-label={t("chat.clear")}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/10 transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Trash2 className="h-5 w-5" />
              </button>
            </div>

            {/* messages */}
            <div
              ref={scrollRef}
              role="log"
              aria-label={t("chat.title")}
              aria-live="polite"
              className="app-scroll flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto bg-mist/60 px-4 py-4"
            >
              {messages.length === 0 && (
                <div className="rounded-2xl rounded-bl-md border border-line bg-surface p-3.5 text-[14px] leading-relaxed text-inkxl">
                  {t("chat.greeting")}
                </div>
              )}
              {messages.map((m, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22 }}
                  className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  {m.role === "assistant" ? (
                    <div className="flex max-w-[90%] flex-col items-start gap-1">
                      <div className="max-w-full whitespace-pre-line rounded-2xl rounded-bl-md border border-line bg-surface px-3.5 py-2.5 text-[14px] leading-relaxed text-inkxl">
                        {m.content}
                      </div>
                      <button
                        type="button"
                        onClick={() => speak(m.content)}
                        disabled={!voiceOutputAvailable}
                        aria-label={t("chat.listenReply")}
                        className="flex min-h-10 items-center gap-2 rounded-full border border-line bg-surface px-3 text-[12px] font-bold text-forest transition-colors hover:bg-leaf-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Volume2 className="h-4 w-4" />
                        {t("chat.listenReply")}
                      </button>
                    </div>
                  ) : (
                    <div className="max-w-[85%] whitespace-pre-line rounded-2xl rounded-br-md bg-forest px-3.5 py-2.5 text-[14px] leading-relaxed text-white">
                      {m.content}
                    </div>
                  )}
                </motion.div>
              ))}

              {busy && (
                <div className="flex justify-start">
                  <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-line bg-surface px-4 py-3">
                    {[0, 1, 2].map((d) => (
                      <motion.span
                        key={d}
                        className="h-1.5 w-1.5 rounded-full bg-forest"
                        animate={{ opacity: [0.25, 1, 0.25], y: [0, -3, 0] }}
                        transition={{ duration: 0.9, repeat: Infinity, delay: d * 0.15 }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
            <p
              role="status"
              aria-live="polite"
              className="border-t border-line bg-surface px-4 py-2 text-[12px] font-medium leading-relaxed text-muted"
            >
              {voiceMessage || defaultVoiceMessage}
            </p>

            {/* quick chips */}
            {messages.length < 2 && (
              <div className="flex flex-wrap gap-1.5 border-t border-line bg-surface px-3 pb-2 pt-2.5">
                {chips.map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => send(c.q)}
                    disabled={busy}
                    className="min-h-10 rounded-full border border-forest/25 bg-leaf-soft px-3 py-2 text-[12px] font-bold text-forest-dark transition-colors hover:bg-leaf-soft/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest disabled:opacity-50"
                  >
                    {c.q}
                  </button>
                ))}
              </div>
            )}

            {/* composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
              className="flex items-center gap-2 border-t border-line bg-surface px-3 py-3"
            >
              <input
                className="inp min-w-0 flex-1 !rounded-full !px-4 !py-3 text-[16px]"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t("chat.placeholder")}
                aria-label={t("chat.placeholder")}
                maxLength={600}
              />
              <button
                type="button"
                onClick={toggleListening}
                disabled={busy}
                aria-label={t(listening ? "chat.stopListening" : "chat.startListening")}
                aria-pressed={listening}
                title={t(listening ? "chat.stopListening" : "chat.startListening")}
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest disabled:cursor-not-allowed disabled:opacity-40 ${
                  listening
                    ? "animate-pulse bg-red-600 text-white"
                    : "bg-leaf-soft text-forest hover:bg-leaf-soft/70"
                }`}
              >
                {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              </button>
              <button
                type="submit"
                disabled={busy || !input.trim()}
                aria-label={t("chat.send")}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-forest text-white transition-transform active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2 disabled:opacity-40"
              >
                <Send className="h-5 w-5" />
              </button>
            </form>
            <p className="border-t border-line bg-surface px-4 pb-3 text-[11px] font-medium leading-relaxed text-muted">
              {t("chat.disclaimer")}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
