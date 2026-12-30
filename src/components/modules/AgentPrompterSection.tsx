"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  Send,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  RotateCcw,
  ClipboardList,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { AgentMarkdown } from "./agent-markdown";
import { useAgent } from "@/store/agent";
import { safeNavPath } from "@/lib/agent-chat";
import { buildOrderFromConfirmed, saveOrderToSession } from "@/lib/checkout-client";
import { useCheckoutDraft } from "@/store/checkout-draft";
import {
  applyCartActions,
  callAgentTurn,
  makeMsgId,
  readableUserEcho,
} from "@/lib/agent-client";
import {
  AgentLeadDrawer,
  AgentStepper,
  CategoryPickerGrid,
  CustomerDataForm,
  MissionStartCards,
  OrderConfirmCard,
  ProductOptionCards,
  QuantityDeliveryForm,
  QuickOptionChips,
  QuotePreviewModal,
  SchedulePickerCard,
  WholesaleVolumeForm,
} from "./AgentHarnessWidgets";
import type { ChatMessage, ConfirmedOrder } from "@/lib/llama-agent-types";

const EXAMPLE_PROMPTS = [
  "Paneles LED 60x60",
  "Taladro percutor 20V",
  "20 disyuntores con sello SEC",
  "Baterías 18650 + cargador",
];

const DEFAULT_GREETING =
  "¡Hola! Soy tu guía de compras. Elige cómo quieres empezar y avanzamos paso a paso:";

export function AgentPrompterSection() {
  const router = useRouter();
  const pathname = usePathname() ?? "/";
  const {
    messages,
    setMessages,
    harnessState,
    setHarnessState,
    clearMessages,
  } = useAgent();

  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceOn, setVoiceOn] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [showLeadDrawer, setShowLeadDrawer] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [previewOrder, setPreviewOrder] = useState<ConfirmedOrder | null>(null);

  const recognitionRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const navTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const clearPendingNav = () => {
    if (navTimerRef.current) {
      clearTimeout(navTimerRef.current);
      navTimerRef.current = null;
    }
  };

  const scheduleNav = (path: string, ms: number) => {
    clearPendingNav();
    navTimerRef.current = setTimeout(() => {
      navTimerRef.current = null;
      router.push(path);
    }, ms);
  };

  const stopSpeak = () => {
    try {
      audioRef.current?.pause();
      if (audioRef.current) audioRef.current.currentTime = 0;
      audioRef.current = null;
    } catch {}
    try {
      window.speechSynthesis?.cancel();
    } catch {}
    setSpeakingId(null);
  };

  const speakWeb = (text: string) => {
    try {
      const synth = window.speechSynthesis;
      if (!synth) return;
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/[*#_]/g, "").slice(0, 900));
      u.lang = "es-CL";
      const voices = synth.getVoices();
      u.voice =
        voices.find((v) => v.lang?.toLowerCase().startsWith("es-cl")) ??
        voices.find((v) => v.lang?.toLowerCase().startsWith("es")) ??
        null;
      synth.speak(u);
    } catch {}
  };

  const speak = async (text: string, id?: string) => {
    try {
      stopSpeak();
      const clean = text.replace(/[*#_]/g, "").slice(0, 900);
      const r = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: clean }),
      });
      if (!r.ok || !r.headers.get("content-type")?.includes("audio")) {
        speakWeb(text);
        return;
      }
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;
      if (id !== undefined) setSpeakingId(id);
      audio.onended = () => {
        setSpeakingId(null);
        audioRef.current = null;
      };
      audio.onpause = () => setSpeakingId(null);
      await audio.play();
    } catch {
      speakWeb(text);
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      if (localStorage.getItem("llama-voiceOn") === "1") setVoiceOn(true);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("llama-voiceOn", voiceOn ? "1" : "0");
    }
    if (!voiceOn) stopSpeak();
  }, [voiceOn]);

  useEffect(() => {
    return () => {
      clearPendingNav();
      stopSpeak();
      try {
        recognitionRef.current?.stop();
      } catch {}
    };
  }, []);

  const sendPrompt = async (
    override?: string,
    opts?: { triggerProduct?: string; displayText?: string; silentUser?: boolean }
  ) => {
    const raw = (override ?? input).trim();
    if (!raw && !opts?.triggerProduct) return;
    if (typing) return;

    clearPendingNav();

    const userText = opts?.displayText ?? readableUserEcho(raw);
    const historySnapshot = useAgent.getState().messages.map((m) => ({
      role: m.role,
      text: m.text,
    }));

    if (!opts?.silentUser) {
      setMessages((prev) => [
        ...prev,
        {
          id: makeMsgId("u"),
          role: "user",
          text: userText,
          createdAt: Date.now(),
        },
      ]);
    }
    if (!override) setInput("");
    setTyping(true);

    try {
      const reply = await callAgentTurn({
        message: raw,
        triggerProduct: opts?.triggerProduct,
        history: historySnapshot,
        state: useAgent.getState().harnessState,
        pathname,
      });

      setHarnessState(reply.state);

      if (reply.cartActions && reply.cartActions.length > 0) {
        applyCartActions(reply.cartActions);
      }

      if (reply.confirmedOrder) {
        saveOrderToSession(buildOrderFromConfirmed(reply.confirmedOrder));
        useCheckoutDraft.getState().patchDraft({
          email: reply.confirmedOrder.correo ?? "",
          rut: reply.confirmedOrder.rut ?? "",
          nombre: reply.confirmedOrder.nombre,
          razonSocial: reply.confirmedOrder.razonSocial ?? "",
          telefono: reply.confirmedOrder.telefono,
          region: reply.confirmedOrder.region ?? "",
          comuna: reply.confirmedOrder.comuna,
          direccion: reply.confirmedOrder.direccion,
          paymentMethod: reply.confirmedOrder.paymentMethod,
        });
      }

      const agentMsg: ChatMessage = {
        id: makeMsgId("a"),
        role: "agent",
        text: reply.text,
        paso: reply.paso,
        options: reply.options,
        directive: reply.directive,
        confirmedOrder: reply.confirmedOrder,
        createdAt: Date.now(),
      };

      setMessages((prev) => [...prev, agentMsg]);

      if (voiceOn && reply.text) {
        void speak(reply.text, agentMsg.id);
      }

      const finalNav = safeNavPath(reply.navigateTo);
      if (finalNav) scheduleNav(finalNav, 350);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: makeMsgId("a"),
          role: "agent",
          text: "Tuve un inconveniente temporal al procesar tu consulta. Intenta nuevamente en unos segundos.",
          options: ["Comprar ahora", "Cotización mayorista B2B", "Tengo una duda"],
          createdAt: Date.now(),
        },
      ]);
    } finally {
      setTyping(false);
    }
  };

  const sendPromptRef = useRef(sendPrompt);
  sendPromptRef.current = sendPrompt;

  const toggleVoice = () => {
    const w = window as any;
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      setMessages((prev) => [
        ...prev,
        {
          id: makeMsgId("a"),
          role: "agent",
          text: "Tu navegador no soporta dictado por voz. Usa Chrome, Edge o Safari.",
          createdAt: Date.now(),
        },
      ]);
      return;
    }
    if (listening) {
      try {
        recognitionRef.current?.stop();
      } catch {}
      setListening(false);
      return;
    }
    setInput("");
    const recognition = new SR();
    recognition.lang = "es-CL";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (e: any) => {
      const transcript = (e.results?.[0]?.[0]?.transcript ?? "").trim();
      try {
        recognition.stop();
      } catch {}
      if (transcript) {
        setInput(transcript);
        window.setTimeout(() => void sendPromptRef.current(transcript), 120);
      }
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  };

  const handleRestart = () => {
    clearPendingNav();
    stopSpeak();
    setTyping(false);
    setShowLeadDrawer(false);
    setShowHistory(false);
    clearMessages();
  };

  // Messages excluding initial greeting
  const greetingMsg = messages[0]?.id === "greeting" ? messages[0] : null;
  const greetingText = greetingMsg?.text ?? DEFAULT_GREETING;
  const greetingId = greetingMsg?.id ?? "greeting";
  const conversationMsgs = greetingMsg ? messages.slice(1) : messages;
  const hasConversation = conversationMsgs.length > 0;

  // Latest exchange (last user message + optional last agent message after it)
  let latestStartIdx = 0;
  if (conversationMsgs.length > 0) {
    const last = conversationMsgs[conversationMsgs.length - 1];
    if (
      last.role === "agent" &&
      conversationMsgs.length >= 2 &&
      conversationMsgs[conversationMsgs.length - 2].role === "user"
    ) {
      latestStartIdx = conversationMsgs.length - 2;
    } else {
      latestStartIdx = conversationMsgs.length - 1;
    }
  }
  const olderMsgs = conversationMsgs.slice(0, latestStartIdx);
  const latestMsgs = conversationMsgs.slice(latestStartIdx);
  const lastMsg = messages[messages.length - 1];

  const selectedQuotedOption =
    harnessState.quotedOptions.find(
      (o) => o.optionNumber === (harnessState.selectedOptionNumber ?? 1)
    ) ?? harnessState.quotedOptions[0];

  const renderInteractiveControls = (m: ChatMessage) => {
    const targetItems =
      harnessState.draftItems.length > 0
        ? harnessState.draftItems
        : selectedQuotedOption
          ? [{ productId: selectedQuotedOption.productId, quantity: selectedQuotedOption.quantity }]
          : [];

    return (
      <>
        {m.confirmedOrder && (
          <div className="max-w-2xl">
            <OrderConfirmCard
              order={m.confirmedOrder}
              onPreview={(order) => setPreviewOrder(order)}
              onRestart={handleRestart}
            />
          </div>
        )}
        {m.directive === "MISION_INICIO" && (
          <MissionStartCards
            wide
            disabled={typing}
            onSelect={(val) => void sendPrompt(val)}
          />
        )}
        {m.directive === "ELEGIR_CATEGORIA" && (
          <CategoryPickerGrid
            wide
            disabled={typing}
            onSelect={(catId, label) => void sendPrompt(catId, { displayText: label })}
          />
        )}
        {m.directive === "ELEGIR_OPCION" && (
          <ProductOptionCards
            wide
            options={harnessState.quotedOptions}
            disabled={typing}
            onChoose={(num, label) => void sendPrompt(`Opción ${num}`, { displayText: label })}
            onShuffle={() => void sendPrompt("__SHUFFLE__")}
            onDoubt={() => void sendPrompt("Tengo una duda")}
          />
        )}
        {m.directive === "CANTIDAD_ENTREGA" && (
          <div className="max-w-2xl">
            <QuantityDeliveryForm
              option={selectedQuotedOption}
              disabled={typing}
              onSubmit={(payload) => void sendPrompt(payload)}
            />
          </div>
        )}
        {m.directive === "VOLUMEN_B2B" && (
          <div className="max-w-3xl">
            <WholesaleVolumeForm
              suggestedOptions={harnessState.quotedOptions}
              disabled={typing}
              onSubmit={(payload) => void sendPrompt(payload)}
            />
          </div>
        )}
        {m.directive === "ELEGIR_HORARIO" && (
          <div className="max-w-2xl">
            <SchedulePickerCard
              slots={harnessState.availableSlots}
              disabled={typing}
              onSelect={(fecha, bloque, displayLabel) =>
                void sendPrompt(`horario: ${fecha} | ${bloque}`, {
                  displayText: displayLabel,
                })
              }
            />
          </div>
        )}
        {(m.directive === "FORMULARIO" || m.directive === "FORMULARIO_B2B") && (
          <div className="max-w-2xl">
            <CustomerDataForm
              isB2B={m.directive === "FORMULARIO_B2B"}
              lead={harnessState.lead}
              items={targetItems}
              deliveryMode={harnessState.lead.deliveryMode ?? "despacho_rm"}
              onOpenWebCheckout={() => {
                if (targetItems.length > 0) {
                  applyCartActions(
                    targetItems.map((it) => ({
                      action: "update_qty",
                      sku: it.productId,
                      qty: it.quantity,
                    }))
                  );
                }
                router.push("/checkout");
              }}
              disabled={typing}
              onSubmit={(payload) => void sendPrompt(payload)}
            />
          </div>
        )}
        {!m.directive && m.options && m.options.length > 0 && (
          <QuickOptionChips
            options={m.options}
            disabled={typing}
            onSelect={(opt) => void sendPrompt(opt)}
          />
        )}
      </>
    );
  };

  return (
    <section
      className="container px-4 pt-4"
      aria-label="Asistente e-commerce Llama Import"
    >
      <div className="rounded-2xl border border-slate-200 dark:border-blue-900/70 bg-gradient-to-b from-white via-[#F7FAFE] to-[#EBF2FA]/70 dark:from-[#0E1F38] dark:via-[#0B172A] dark:to-[#091426] shadow-sm overflow-hidden">
        {/* Top Prompter Header & Composer */}
        <div className="p-4 md:p-6 space-y-4">
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/agente-avatar.png"
                alt="Agente Llama Import"
                className="h-9 w-auto shrink-0 object-contain select-none pointer-events-none"
                style={{
                  filter: "drop-shadow(0 2px 4px rgba(0, 0, 0, 0.25))",
                }}
              />
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-sm md:text-base font-black text-slate-900 dark:text-white truncate">
                  Agente IA Llama Import
                </span>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full rounded-full-keep bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                  <span className="h-2 w-2 bg-emerald-500 rounded-full rounded-full-keep animate-pulse" />
                  En línea
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {hasConversation && (
                <button
                  type="button"
                  onClick={() => setShowLeadDrawer((v) => !v)}
                  title="Ver datos capturados y cotizaciones"
                  aria-label="Ver datos capturados"
                  className={`h-8 px-2.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1 transition-colors ${
                    showLeadDrawer
                      ? "border-[#F5C542] bg-[#F5C542] text-[#0B172A]"
                      : "border-slate-200 dark:border-blue-800/70 bg-white dark:bg-[#0B192E] text-slate-700 dark:text-slate-200 hover:border-[#1E4E8C] dark:hover:border-[#F5C542]"
                  }`}
                >
                  <ClipboardList className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Resumen</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setVoiceOn((v) => !v)}
                title={voiceOn ? "Silenciar voz" : "Activar voz del agente"}
                aria-label="Voz"
                className={`h-8 w-8 rounded-lg border grid place-items-center transition-colors ${
                  voiceOn
                    ? "border-[#F5C542] bg-[#F5C542] text-[#0B172A]"
                    : "border-slate-200 dark:border-blue-800/70 bg-white dark:bg-[#0B192E] text-slate-700 dark:text-slate-200 hover:border-[#1E4E8C] dark:hover:border-[#F5C542]"
                }`}
              >
                {voiceOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              </button>
              {hasConversation && (
                <button
                  type="button"
                  onClick={handleRestart}
                  title="Nueva búsqueda"
                  aria-label="Nueva búsqueda"
                  className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-blue-800/70 bg-white dark:bg-[#0B192E] text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-[#1E4E8C] dark:hover:border-[#F5C542] inline-flex items-center gap-1 transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Nueva búsqueda</span>
                </button>
              )}
            </div>
          </div>

          {/* Greeting Bubble (exact agent chat style) */}
          <div className="bg-[#EBF2FA] dark:bg-[#162D4D] text-slate-900 dark:text-slate-100 rounded-2xl px-4 py-3 flex items-center gap-3 max-w-3xl mx-auto">
            <span className="flex-1 text-base leading-relaxed break-words">
              {greetingText}
            </span>
            <button
              type="button"
              onClick={() =>
                speakingId === greetingId ? stopSpeak() : void speak(greetingText, greetingId)
              }
              title={speakingId === greetingId ? "Detener voz" : "Escuchar"}
              aria-label="Escuchar"
              className={`ml-1 shrink-0 rounded-full rounded-full-keep p-1.5 transition-colors ${
                speakingId === greetingId
                  ? "bg-red-500 text-white animate-pulse"
                  : "bg-white/80 dark:bg-[#0B192E] hover:bg-white text-slate-600 dark:text-slate-200"
              }`}
            >
              <Volume2 className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Gemini-Style E-Commerce Prompt Bar */}
          <div className="max-w-3xl mx-auto space-y-2.5">
            <div className="bg-white dark:bg-[#0B192E] border-2 border-slate-200 dark:border-blue-800/80 focus-within:border-[#1E4E8C] dark:focus-within:border-[#F5C542] shadow-md rounded-2xl p-2 pl-4 flex items-center gap-2 transition-colors">
              <Sparkles className="h-5 w-5 text-[#1E4E8C] dark:text-[#F5C542] shrink-0" />
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && void sendPrompt()}
                placeholder={
                  listening
                    ? "Escuchando... habla ahora"
                    : "Pide lo que necesitas: ej. 10 paneles LED 60x60, taladro 20V, cotización B2B..."
                }
                className="flex-1 min-w-0 bg-transparent text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={toggleVoice}
                title={listening ? "Detener grabación" : "Grabar mensaje por voz"}
                aria-label={listening ? "Detener grabación de voz" : "Grabar mensaje por voz"}
                className={`h-10 w-10 shrink-0 rounded-full rounded-full-keep flex items-center justify-center transition-colors ${
                  listening
                    ? "bg-red-500 text-white animate-pulse"
                    : "bg-[#EBF2FA] dark:bg-[#162D4D] text-[#163A6B] dark:text-slate-200 hover:bg-[#DCE7F5] dark:hover:bg-[#1E3A63]"
                }`}
              >
                {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
              <button
                type="button"
                disabled={typing}
                onClick={() => void sendPrompt()}
                aria-label="Buscar con el agente"
                className="bg-[#F5C542] hover:bg-[#E5AF1E] text-[#0B172A] font-extrabold rounded-xl px-4 h-10 shrink-0 flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline text-sm">Buscar</span>
              </button>
            </div>

            {!hasConversation && (
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {EXAMPLE_PROMPTS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    disabled={typing}
                    onClick={() => void sendPrompt(chip)}
                    className="px-3 py-1 rounded-full rounded-full-keep border border-slate-200 dark:border-blue-800/70 bg-white/90 dark:bg-[#0B192E] hover:border-[#1E4E8C] dark:hover:border-[#F5C542] text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#1E4E8C] dark:hover:text-[#F5C542] transition-colors disabled:opacity-50"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 4 Mission Start Cards */}
          {!hasConversation && (
            <div className="max-w-4xl mx-auto">
              <MissionStartCards
                wide
                disabled={typing}
                onSelect={(val) => void sendPrompt(val)}
              />
            </div>
          )}
        </div>

        {/* Bottom Wide Results Workspace */}
        {hasConversation && (
          <div
            ref={resultsRef}
            className="border-t border-slate-200 dark:border-blue-900/70 bg-white/80 dark:bg-[#0B172A]/80"
          >
            <AgentStepper
              paso={harnessState.paso}
              disabled={typing}
              onBack={() => void sendPrompt("__BACK__", { silentUser: true })}
            />
            {showLeadDrawer && (
              <AgentLeadDrawer
                state={harnessState}
                onPreviewOrder={(order) => setPreviewOrder(order)}
              />
            )}

            <div className="p-4 md:p-6 space-y-4">
              {/* Collapsible Previous History */}
              {olderMsgs.length > 0 && (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => setShowHistory((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E4E8C] dark:text-[#F5C542] hover:underline"
                  >
                    {showHistory ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                    {showHistory ? "Ocultar" : "Ver"} historial anterior ({olderMsgs.length}{" "}
                    {olderMsgs.length === 1 ? "mensaje" : "mensajes"})
                  </button>
                  {showHistory && (
                    <div className="space-y-2.5 rounded-xl border border-slate-200 dark:border-blue-900/60 bg-slate-50/70 dark:bg-[#0B192E]/60 p-3.5">
                      {olderMsgs.map((m) => (
                        <div
                          key={m.id}
                          className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                        >
                          <div
                            className={`max-w-[88%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                              m.role === "user"
                                ? "bg-[#1E4E8C] text-white dark:bg-[#F5C542] dark:text-[#0B172A]"
                                : "bg-[#EBF2FA] dark:bg-[#162D4D] text-slate-900 dark:text-slate-100"
                            }`}
                          >
                            {m.role === "user" ? (
                              <span className="whitespace-pre-wrap">{m.text}</span>
                            ) : (
                              <AgentMarkdown text={m.text} />
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Latest Exchange */}
              {latestMsgs.map((m) => {
                const isLatestAgent = m.role === "agent" && m.id === lastMsg?.id;
                if (m.role === "user") {
                  return (
                    <div key={m.id} className="flex justify-end">
                      <div className="max-w-[88%] rounded-2xl px-4 py-2.5 text-sm md:text-base font-medium leading-relaxed bg-[#1E4E8C] text-white dark:bg-[#F5C542] dark:text-[#0B172A]">
                        <span className="whitespace-pre-wrap">{m.text}</span>
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={m.id} className="space-y-3">
                    <div className="flex justify-start">
                      <div className="max-w-[92%] md:max-w-[80%] rounded-2xl px-4 py-3 text-base leading-relaxed flex items-end gap-2 bg-[#EBF2FA] dark:bg-[#162D4D] text-slate-900 dark:text-slate-100">
                        <span className="flex-1 break-words">
                          <AgentMarkdown text={m.text} />
                        </span>
                        {m.text && (
                          <button
                            type="button"
                            onClick={() =>
                              speakingId === m.id ? stopSpeak() : void speak(m.text, m.id)
                            }
                            title={speakingId === m.id ? "Detener voz" : "Escuchar"}
                            className={`ml-1 shrink-0 rounded-full rounded-full-keep p-1.5 ${
                              speakingId === m.id
                                ? "bg-red-500 text-white animate-pulse"
                                : "bg-white/80 dark:bg-[#0B192E] hover:bg-white text-slate-600 dark:text-slate-200"
                            }`}
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {isLatestAgent && !typing && renderInteractiveControls(m)}
                  </div>
                );
              })}

              {/* Typing Indicator + 3-Card Skeleton */}
              {typing && (
                <div className="space-y-3">
                  <div className="flex justify-start">
                    <div className="bg-[#EBF2FA] dark:bg-[#162D4D] rounded-2xl px-4 py-3 text-base flex gap-1.5 items-center">
                      <span className="h-2 w-2 bg-[#1E4E8C] dark:bg-[#F5C542] rounded-full rounded-full-keep animate-bounce" />
                      <span className="h-2 w-2 bg-[#1E4E8C] dark:bg-[#F5C542] rounded-full rounded-full-keep animate-bounce [animation-delay:0.15s]" />
                      <span className="h-2 w-2 bg-[#1E4E8C] dark:bg-[#F5C542] rounded-full rounded-full-keep animate-bounce [animation-delay:0.3s]" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    {[0, 1, 2].map((idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl border border-slate-200 dark:border-blue-900/60 bg-white dark:bg-[#0B192E] p-3.5 space-y-3 animate-pulse"
                      >
                        <div className="h-36 rounded-xl bg-slate-200/80 dark:bg-[#162D4D]" />
                        <div className="h-3 w-1/3 rounded bg-slate-200/80 dark:bg-[#162D4D]" />
                        <div className="h-4 w-5/6 rounded bg-slate-200/80 dark:bg-[#162D4D]" />
                        <div className="h-6 w-1/2 rounded bg-slate-200/80 dark:bg-[#162D4D]" />
                        <div className="h-9 w-full rounded-xl bg-slate-200/80 dark:bg-[#162D4D]" />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <QuotePreviewModal order={previewOrder} onClose={() => setPreviewOrder(null)} />
    </section>
  );
}
