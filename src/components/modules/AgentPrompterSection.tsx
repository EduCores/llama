"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  Pointer,
  Mic,
  MicOff,
  RotateCcw,
  ClipboardList,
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

const DEFAULT_GREETING =
  "Hola, soy tu asistente de compras, dime cómo quieres comprar";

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
  const [showLeadDrawer, setShowLeadDrawer] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [previewOrder, setPreviewOrder] = useState<ConfirmedOrder | null>(null);

  const recognitionRef = useRef<any>(null);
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

  useEffect(() => {
    return () => {
      clearPendingNav();
      try {
        recognitionRef.current?.stop();
      } catch {}
    };
  }, []);

  const sendPrompt = async (
    override?: string,
    opts?: {
      triggerProduct?: string;
      displayText?: string;
      silentUser?: boolean;
      directAction?: boolean;
    }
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

    if (!opts?.silentUser && !opts?.directAction) {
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
        directAction: Boolean(opts?.directAction),
        createdAt: Date.now(),
      };

      setMessages((prev) => [...prev, agentMsg]);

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
    setTyping(false);
    setShowLeadDrawer(false);
    setShowHistory(false);
    clearMessages();
  };

  // Messages excluding initial greeting
  const greetingMsg = messages[0]?.id === "greeting" ? messages[0] : null;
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
  const visibleOlderMsgs = olderMsgs.filter((m) => !m.directAction);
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
          <div className="w-full">
            <OrderConfirmCard
              order={m.confirmedOrder}
              onPreview={(order) => setPreviewOrder(order)}
              onRestart={handleRestart}
            />
          </div>
        )}
        {m.directive === "MISION_INICIO" && (
          <MissionStartCards
            embedded
            disabled={typing}
            onSelect={(val) => void sendPrompt(val, { directAction: true })}
          />
        )}
        {m.directive === "ELEGIR_CATEGORIA" && (
          <div className="w-full">
            <CategoryPickerGrid
              wide
              disabled={typing}
              onSelect={(catId, label) =>
                void sendPrompt(catId, { displayText: label, directAction: true })
              }
            />
          </div>
        )}
        {m.directive === "ELEGIR_OPCION" && (
          <div className="w-full">
            <ProductOptionCards
              wide
              options={harnessState.quotedOptions}
              disabled={typing}
              onChoose={(num, label) =>
                void sendPrompt(`Opción ${num}`, { displayText: label, directAction: true })
              }
              onShuffle={() => void sendPrompt("__SHUFFLE__", { directAction: true })}
              onDoubt={() => void sendPrompt("Tengo una duda", { directAction: true })}
            />
          </div>
        )}
        {m.directive === "CANTIDAD_ENTREGA" && (
          <div className="w-full">
            <QuantityDeliveryForm
              option={selectedQuotedOption}
              disabled={typing}
              onSubmit={(payload) => void sendPrompt(payload, { directAction: true })}
            />
          </div>
        )}
        {m.directive === "VOLUMEN_B2B" && (
          <div className="w-full">
            <WholesaleVolumeForm
              suggestedOptions={harnessState.quotedOptions}
              disabled={typing}
              onSubmit={(payload) => void sendPrompt(payload, { directAction: true })}
            />
          </div>
        )}
        {m.directive === "ELEGIR_HORARIO" && (
          <div className="w-full">
            <SchedulePickerCard
              wide
              slots={harnessState.availableSlots}
              disabled={typing}
              onSelect={(fecha, bloque, displayLabel) =>
                void sendPrompt(`horario: ${fecha} | ${bloque}`, {
                  displayText: displayLabel,
                  directAction: true,
                })
              }
            />
          </div>
        )}
        {(m.directive === "FORMULARIO" || m.directive === "FORMULARIO_B2B") && (
          <div className="w-full">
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
              onSubmit={(payload) => void sendPrompt(payload, { directAction: true })}
            />
          </div>
        )}
        {!m.directive && m.options && m.options.length > 0 && (
          <QuickOptionChips
            options={m.options}
            disabled={typing}
            onSelect={(opt) => void sendPrompt(opt, { directAction: true })}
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
          {/* Minimal Conversation Toolbar */}
          {hasConversation && (
            <div className="flex items-center justify-end gap-1.5">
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
            </div>
          )}

          {/* Greeting Bubble (shown before conversation starts) */}
          {!hasConversation && (
            <div className="bg-[#EBF2FA] dark:bg-[#162D4D] text-slate-900 dark:text-slate-100 rounded-2xl px-4 py-3 w-full">
              <span className="text-base leading-relaxed break-words">
                {DEFAULT_GREETING}
              </span>
            </div>
          )}

          {/* Gemini-Style E-Commerce Prompt Bar + Expanding Workspace */}
          <div className="w-full">
            <div className="prompter-animated-border">
              <div className="bg-white dark:bg-[#0B192E] rounded-[13.5px] overflow-hidden">
                <div className="p-2.5 pl-3 flex items-center gap-2.5">
                  <div className="relative h-11 w-11 sm:h-12 sm:w-12 shrink-0 flex items-center justify-center">
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-0 rounded-full rounded-full-keep bg-[radial-gradient(circle,rgba(245,197,66,0.35)_0%,rgba(230,46,4,0.12)_55%,transparent_75%)] blur-sm"
                    />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/agente1.png"
                      alt="Llama Import"
                      className="relative z-10 h-11 sm:h-12 w-auto object-contain select-none pointer-events-none animate-floaty drop-shadow-[0_4px_8px_rgba(11,23,42,0.25)]"
                    />
                  </div>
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
                    <Pointer className="h-4 w-4" />
                    <span className="hidden sm:inline text-sm">Buscar</span>
                  </button>
                </div>

                {!hasConversation ? (
                  <div className="border-t border-slate-100 dark:border-blue-900/60 bg-slate-50/70 dark:bg-[#091527]/70 px-3 py-2.5">
                    <MissionStartCards
                      embedded
                      disabled={typing}
                      onSelect={(val) => void sendPrompt(val, { directAction: true })}
                    />
                  </div>
                ) : (
                  <div
                    ref={resultsRef}
                    className="border-t border-slate-100 dark:border-blue-900/60 bg-slate-50/50 dark:bg-[#091527]/50"
                  >
                    <AgentStepper
                      paso={harnessState.paso}
                      disabled={typing}
                      onBack={() =>
                        void sendPrompt("__BACK__", { silentUser: true, directAction: true })
                      }
                    />
                    {showLeadDrawer && (
                      <AgentLeadDrawer
                        state={harnessState}
                        onPreviewOrder={(order) => setPreviewOrder(order)}
                      />
                    )}

                    <div className="p-4 md:p-5 space-y-4">
                      {/* Collapsible Previous History */}
                      {visibleOlderMsgs.length > 0 && (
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
                            {showHistory ? "Ocultar" : "Ver"} historial anterior (
                            {visibleOlderMsgs.length}{" "}
                            {visibleOlderMsgs.length === 1 ? "mensaje" : "mensajes"})
                          </button>
                          {showHistory && (
                            <div className="space-y-2.5 rounded-xl border border-slate-200 dark:border-blue-900/60 bg-white/80 dark:bg-[#0B192E]/60 p-3.5">
                              {visibleOlderMsgs.map((m) => (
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

                        if (m.directAction && Boolean(m.directive)) {
                          return (
                            <div key={m.id} className="space-y-3">
                              {isLatestAgent && !typing && renderInteractiveControls(m)}
                            </div>
                          );
                        }

                        return (
                          <div key={m.id} className="space-y-3">
                            <div className="flex justify-start">
                              <div className="max-w-[92%] md:max-w-[85%] rounded-2xl px-4 py-3 text-base leading-relaxed bg-[#EBF2FA] dark:bg-[#162D4D] text-slate-900 dark:text-slate-100">
                                <span className="break-words">
                                  <AgentMarkdown text={m.text} />
                                </span>
                              </div>
                            </div>

                            {isLatestAgent && !typing && renderInteractiveControls(m)}
                          </div>
                        );
                      })}

                      {/* Clean Typing Indicator */}
                      {typing && (
                        <div className="flex justify-start">
                          <div className="bg-[#EBF2FA] dark:bg-[#162D4D] rounded-2xl px-4 py-3 text-base flex gap-1.5 items-center">
                            <span className="h-2 w-2 bg-[#1E4E8C] dark:bg-[#F5C542] rounded-full rounded-full-keep animate-bounce" />
                            <span className="h-2 w-2 bg-[#1E4E8C] dark:bg-[#F5C542] rounded-full rounded-full-keep animate-bounce [animation-delay:0.15s]" />
                            <span className="h-2 w-2 bg-[#1E4E8C] dark:bg-[#F5C542] rounded-full rounded-full-keep animate-bounce [animation-delay:0.3s]" />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <QuotePreviewModal order={previewOrder} onClose={() => setPreviewOrder(null)} />
    </section>
  );
}
