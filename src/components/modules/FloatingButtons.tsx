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
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { AgentMarkdown } from "./agent-markdown";
import { useAgent } from "@/store/agent";
import { useCart } from "@/store/cart";
import { toast } from "@/store/toast";
import { products } from "@/lib/mock-data";
import { safeNavPath } from "@/lib/agent-chat";
import {
  buildOrderFromConfirmed,
  executePaymentGateway,
  saveOrderToSession,
} from "@/lib/checkout-client";
import { useCheckoutDraft } from "@/store/checkout-draft";
import { FloatingAgentWindow } from "./FloatingAgentWindow";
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
import { HelpCenterPromptPanel } from "./HelpCenterPromptPanel";
import type {
  AgentTurnResponse,
  CartActionPayload,
  ChatMessage,
  ConfirmedOrder,
} from "@/lib/llama-agent-types";

function findCatalogProduct(skuOrId?: string) {
  const key = (skuOrId ?? "").trim().toLowerCase();
  if (!key) return undefined;
  return products.find(
    (p) =>
      p.sku.toLowerCase() === key ||
      p.id.toLowerCase() === key ||
      p.slug.toLowerCase() === key
  );
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
    </svg>
  );
}

function makeMsgId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function readableUserEcho(raw: string): string {
  if (raw === "__SHUFFLE__") return "Ver otras 3 opciones";
  if (/^cat:/i.test(raw)) return raw.replace(/^cat:/i, "").replace(/-/g, " ");
  if (/^horario:/i.test(raw)) {
    const [, hora] = raw.split("|");
    return `Horario elegido: ${(hora ?? "").trim()}`;
  }
  if (/^entrega:/i.test(raw)) {
    const qty = raw.match(/cantidad=(\d+)/i)?.[1] ?? "1";
    const mode = raw.match(/modalidad=([^|]+)/i)?.[1]?.trim() ?? "despacho_rm";
    const label =
      mode === "envio_regiones"
        ? "Envío a Regiones"
        : mode === "retiro_tienda"
          ? "Retiro Santiago Centro"
          : "Despacho 24h RM";
    return `${qty} ${Number(qty) === 1 ? "unidad" : "unidades"} · ${label}`;
  }
  if (/^volumen_b2b:/i.test(raw)) {
    const doc = raw.match(/documento=(\w+)/i)?.[1] ?? "factura";
    const itemsRaw = raw.match(/items=([^|]+)/i)?.[1] ?? "";
    const count = itemsRaw.split(",").filter(Boolean).length;
    return `Volumen B2B: ${count} ${count === 1 ? "producto" : "productos"} · ${doc === "factura" ? "Factura B2B" : "Boleta"}`;
  }
  if (/^datos(_b2b)?:/i.test(raw)) {
    const nombre = raw.match(/nombre=([^|]+)/i)?.[1]?.trim() ?? "";
    const correo = raw.match(/correo=([^|]+)/i)?.[1]?.trim() ?? "";
    const comuna = raw.match(/comuna=([^|]+)/i)?.[1]?.trim() ?? "";
    const tel = raw.match(/telefono=([^|]+)/i)?.[1]?.trim() ?? "";
    return `Mis datos: ${nombre}${correo ? ` · ${correo}` : ""}${tel ? ` · ${tel}` : ""}${comuna ? ` · ${comuna}` : ""}`;
  }
  return raw;
}

export function FloatingButtons() {
  const router = useRouter();
  const pathname = usePathname() ?? "/";
  const {
    isOpen: agentOpen,
    setOpen: setAgentOpen,
    pendingProduct,
    setPendingProduct,
    messages: agentMessages,
    setMessages: setAgentMessages,
    harnessState,
    setHarnessState,
    clearMessages,
  } = useAgent();

  const [agentCollapsed, setAgentCollapsed] = useState(false);
  const [showLeadDrawer, setShowLeadDrawer] = useState(false);
  const [previewOrder, setPreviewOrder] = useState<ConfirmedOrder | null>(null);
  const [redirectingFolio, setRedirectingFolio] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [agentInput, setAgentInput] = useState("");
  const [agentTyping, setAgentTyping] = useState(false);
  const [agentPulse, setAgentPulse] = useState(0);
  const [agentListening, setAgentListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const agentScrollRef = useRef<HTMLDivElement>(null);
  const latestAgentMsgRef = useRef<HTMLDivElement>(null);
  const [voiceOn, setVoiceOn] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const navTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
  useEffect(() => clearPendingNav, []);

  // Voice synthesis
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

  useEffect(() => {
    if (typeof window !== "undefined") {
      if (localStorage.getItem("llama-voiceOn") === "1") setVoiceOn(true);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") localStorage.setItem("llama-voiceOn", voiceOn ? "1" : "0");
    if (!voiceOn) stopSpeak();
  }, [voiceOn]);

  useEffect(() => {
    if (!agentOpen || agentCollapsed) return;
    const container = agentScrollRef.current;
    if (!container) return;
    const last = agentMessages[agentMessages.length - 1];

    if (!agentTyping && last?.role === "agent") {
      let raf2 = 0;
      const raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          const scrollEl = agentScrollRef.current;
          const anchor = latestAgentMsgRef.current;
          if (!scrollEl || !anchor) return;
          const containerRect = scrollEl.getBoundingClientRect();
          const anchorRect = anchor.getBoundingClientRect();
          const targetTop = Math.max(
            0,
            scrollEl.scrollTop + (anchorRect.top - containerRect.top) - 14
          );
          scrollEl.scrollTo({ top: targetTop, behavior: "smooth" });
        });
      });
      return () => {
        window.cancelAnimationFrame(raf1);
        if (raf2) window.cancelAnimationFrame(raf2);
      };
    }

    container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
  }, [agentMessages, agentTyping, agentOpen, agentCollapsed]);

  const [showFloatingAgent, setShowFloatingAgent] = useState(false);
  useEffect(() => {
    const updateVisibility = () => {
      const scrolledPastTop = window.scrollY > 180;
      const prompter = document.getElementById("home-agent-prompter");
      if (prompter) {
        const rect = prompter.getBoundingClientRect();
        setShowFloatingAgent(scrolledPastTop && rect.bottom <= 20);
      } else {
        setShowFloatingAgent(scrolledPastTop);
      }
    };

    updateVisibility();
    window.addEventListener("scroll", updateVisibility, { passive: true });
    window.addEventListener("resize", updateVisibility, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateVisibility);
      window.removeEventListener("resize", updateVisibility);
    };
  }, [pathname]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const buildPageContext = () => {
    const cartState = useCart.getState();
    const prodMatch = pathname.match(/^\/producto\/([^/?#]+)/i);
    const viewing = prodMatch ? findCatalogProduct(decodeURIComponent(prodMatch[1])) : undefined;
    return {
      pathname,
      ...(viewing
        ? {
            currentProduct: {
              id: viewing.id,
              sku: viewing.sku,
              name: viewing.name,
              price: viewing.price,
              stock: viewing.stock,
            },
          }
        : {}),
      cart: {
        items: cartState.items.map((i) => ({
          sku: i.product.sku,
          name: i.product.name,
          qty: i.quantity,
          price: i.product.price,
        })),
        count: cartState.count(),
        total: cartState.total(),
      },
    };
  };

  const applyCartActions = (actions: CartActionPayload[]) => {
    if (!actions.length) return;
    const cartState = useCart.getState();
    for (const act of actions) {
      if (act.action === "open") {
        cartState.setOpen(true);
      } else if (act.action === "clear") {
        cartState.clearCart();
        toast("Carrito vaciado", { variant: "info" });
      } else if (act.action === "remove" && act.sku) {
        const existing = cartState.items.find(
          (i) =>
            i.product.sku.toLowerCase() === act.sku!.toLowerCase() ||
            i.product.id.toLowerCase() === act.sku!.toLowerCase()
        );
        if (existing) {
          cartState.removeItem(existing.product.id);
          toast(`Quitado del carrito: ${existing.product.name}`, { variant: "info" });
        }
      } else if ((act.action === "add" || act.action === "update_qty") && act.sku) {
        const prod = findCatalogProduct(act.sku);
        const qty = Math.max(1, Number(act.qty ?? 1));
        if (prod) {
          if (act.action === "add") {
            cartState.addItem(prod, qty);
            toast(`Agregado al carrito: ${prod.name}`, {
              description: `Cantidad: ${qty}`,
              variant: "success",
            });
          } else {
            const exists = cartState.items.some((i) => i.product.id === prod.id);
            if (exists) cartState.updateQty(prod.id, qty);
            else cartState.addItem(prod, qty);
            toast(`Carrito actualizado: ${prod.name} x${qty}`, { variant: "success" });
          }
        }
      }
    }
  };

  const callHarnessApi = async (params: {
    message: string;
    triggerProduct?: string;
    history: Array<{ role: "user" | "agent"; text: string }>;
  }): Promise<AgentTurnResponse> => {
    const res = await fetch("/api/agent/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: params.message,
        triggerProduct: params.triggerProduct,
        history: params.history.slice(-10),
        state: useAgent.getState().harnessState,
        pageContext: buildPageContext(),
      }),
      signal: AbortSignal.timeout(25000),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as AgentTurnResponse;
  };

  const sendAgent = async (
    override?: string,
    opts?: { triggerProduct?: string; displayText?: string; silentUser?: boolean }
  ) => {
    const raw = (override ?? agentInput).trim();
    if (!raw && !opts?.triggerProduct) return;
    if (agentTyping) return;

    clearPendingNav();

    const userText = opts?.displayText ?? readableUserEcho(raw);
    const historySnapshot = useAgent.getState().messages.map((m) => ({
      role: m.role,
      text: m.text,
    }));

    if (!opts?.silentUser) {
      setAgentMessages((prev) => [
        ...prev,
        {
          id: makeMsgId("u"),
          role: "user",
          text: userText,
          createdAt: Date.now(),
        },
      ]);
    }
    if (!override) setAgentInput("");
    setAgentTyping(true);

    try {
      const reply = await callHarnessApi({
        message: raw,
        triggerProduct: opts?.triggerProduct,
        history: historySnapshot,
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

      setAgentMessages((prev) => [...prev, agentMsg]);

      if (reply.confirmedOrder) {
        const confirmed = reply.confirmedOrder;
        const builtOrder = buildOrderFromConfirmed(confirmed);
        setPaymentError(null);
        setRedirectingFolio(confirmed.folio);
        void executePaymentGateway({
          order: builtOrder,
          clearCart: useCart.getState().clearCart,
          onNavigate: (path) => router.push(path),
          persistToApi: false,
        }).catch((err: unknown) => {
          const msg = err instanceof Error ? err.message : "Error iniciando el pago";
          setPaymentError(msg);
          setRedirectingFolio(null);
          toast("No se pudo iniciar el pago", {
            variant: "error",
            description: msg,
            duration: 6000,
          });
        });
      }

      if (voiceOn && reply.text) {
        void speak(reply.text, agentMsg.id);
      }

      const finalNav = safeNavPath(reply.navigateTo);
      if (finalNav) scheduleNav(finalNav, 350);
    } catch {
      setAgentMessages((prev) => [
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
      setAgentTyping(false);
    }
  };

  // Trigger automático cuando el usuario pulsa "Cotizar" en cualquier ProductCard
  const sendAgentRef = useRef(sendAgent);
  sendAgentRef.current = sendAgent;
  useEffect(() => {
    if (!pendingProduct) return;
    const prodName = pendingProduct;
    setPendingProduct(null);
    setAgentCollapsed(false);
    setAgentPulse((k) => k + 1);
    void sendAgentRef.current(`Quiero cotizar ${prodName}`, {
      triggerProduct: prodName,
      displayText: `Cotizar: ${prodName}`,
    });
  }, [pendingProduct, setPendingProduct]);

  // Voz -> texto (Web Speech API)
  const toggleAgentVoice = () => {
    const w = window as any;
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      setAgentMessages((prev) => [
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
    if (agentListening) {
      try {
        recognitionRef.current?.stop();
      } catch {}
      setAgentListening(false);
      return;
    }
    setAgentInput("");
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
        setAgentInput(transcript);
        window.setTimeout(() => void sendAgentRef.current(transcript), 120);
      }
    };
    recognition.onend = () => setAgentListening(false);
    recognition.onerror = () => setAgentListening(false);
    recognitionRef.current = recognition;
    try {
      recognition.start();
      setAgentListening(true);
    } catch {
      setAgentListening(false);
    }
  };

  // Último mensaje del agente activo (solo ese muestra chips/formularios interactivos)
  const lastMsgIndex = agentMessages.length - 1;
  const selectedQuotedOption =
    harnessState.quotedOptions.find(
      (o) => o.optionNumber === (harnessState.selectedOptionNumber ?? 1)
    ) ?? harnessState.quotedOptions[0];

  return (
    <>
      {agentOpen && (
        <FloatingAgentWindow
          storageKey="llama-floating-chat-v2"
          title={
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/agente-avatar.png"
                alt="Agente Llama Import"
                className="h-7 w-auto shrink-0 object-contain select-none pointer-events-none"
                style={{
                  filter:
                    "drop-shadow(0 2px 4px rgba(0, 0, 0, 0.45)) drop-shadow(0 0 3px rgba(255, 255, 255, 0.28))",
                }}
              />
              <span className="truncate">Agente Llama Import</span>
              <span
                className="h-2 w-2 shrink-0 bg-emerald-500 rounded-full rounded-full-keep animate-pulse"
                title="En línea"
                aria-label="En línea"
              />
            </>
          }
          collapsed={agentCollapsed}
          onToggleCollapse={() => setAgentCollapsed((c) => !c)}
          onClose={() => setAgentOpen(false)}
          defaultWidth={440}
          defaultHeight={600}
          defaultRight={180}
          defaultBottom={24}
          expandedHeightClass="h-[min(600px,calc(100vh-24px))]"
          headerActions={
            <>
              <button
                type="button"
                onClick={() => setShowLeadDrawer((v) => !v)}
                title="Ver datos capturados y cotizaciones"
                aria-label="Ver datos capturados"
                className={`rounded p-1.5 transition-colors ${
                  showLeadDrawer ? "bg-[#F5C542] text-[#0B172A]" : "hover:bg-white/15"
                }`}
              >
                <ClipboardList className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  clearPendingNav();
                  stopSpeak();
                  setAgentTyping(false);
                  setShowLeadDrawer(false);
                  clearMessages();
                }}
                title="Nueva conversación"
                aria-label="Nueva conversación"
                className="rounded p-1.5 hover:bg-white/15"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setVoiceOn((v) => !v)}
                title={voiceOn ? "Silenciar voz" : "Activar voz del agente"}
                aria-label="Voz"
                className={`rounded p-1.5 ${voiceOn ? "bg-[#F5C542] text-[#0B172A]" : "hover:bg-white/15"}`}
              >
                {voiceOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>
            </>
          }
          topSlot={
            <>
              <AgentStepper
                paso={harnessState.paso}
                disabled={agentTyping}
                onBack={() => void sendAgent("__BACK__", { silentUser: true })}
              />
              {showLeadDrawer && (
                <AgentLeadDrawer
                  state={harnessState}
                  onPreviewOrder={(order) => setPreviewOrder(order)}
                />
              )}
            </>
          }
        >
          <div ref={agentScrollRef} className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3 scroll-smooth">
            {agentMessages.map((m, i) => {
              const isLatestAgent = m.role === "agent" && i === lastMsgIndex;
              return (
                <div key={m.id} ref={isLatestAgent ? latestAgentMsgRef : undefined} className="space-y-1.5">
                  <div className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-base leading-relaxed flex items-end gap-2 ${
                        m.role === "user"
                          ? "bg-[#1E4E8C] text-white dark:bg-[#F5C542] dark:text-[#0B172A]"
                          : "bg-[#EBF2FA] dark:bg-[#162D4D] text-slate-900 dark:text-slate-100"
                      }`}
                    >
                      <span className="flex-1 break-words">
                        {m.role === "user" ? (
                          <span className="whitespace-pre-wrap">{m.text}</span>
                        ) : (
                          <AgentMarkdown text={m.text} />
                        )}
                      </span>
                      {m.role === "agent" && m.text && (
                        <button
                          type="button"
                          onClick={() => (speakingId === m.id ? stopSpeak() : void speak(m.text, m.id))}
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

                  {/* Tarjeta de cotización/pedido confirmado */}
                  {m.confirmedOrder && (
                    <OrderConfirmCard
                      order={m.confirmedOrder}
                      paymentPending={Boolean(
                        (m.confirmedOrder.paymentMethod === "webpay" ||
                          m.confirmedOrder.paymentMethod === "mercadopago") &&
                          (harnessState.paso?.step ?? 0) <= 5
                      )}
                      redirecting={redirectingFolio === m.confirmedOrder.folio}
                      paymentError={paymentError}
                      onPreview={(order) => setPreviewOrder(order)}
                      onRestart={() => {
                        clearPendingNav();
                        stopSpeak();
                        setShowLeadDrawer(false);
                        setRedirectingFolio(null);
                        setPaymentError(null);
                        clearMessages();
                      }}
                    />
                  )}

                  {/* Controles interactivos del último mensaje del agente */}
                  {isLatestAgent && !agentTyping && (
                    <>
                      {m.directive === "MISION_INICIO" && (
                        <MissionStartCards
                          disabled={agentTyping}
                          onSelect={(val) => void sendAgent(val)}
                        />
                      )}
                      {m.directive === "CENTRO_AYUDA" && (
                        <HelpCenterPromptPanel
                          compact
                          disabled={agentTyping}
                          onAction={(val) => void sendAgent(val)}
                        />
                      )}
                      {m.directive === "ELEGIR_CATEGORIA" && (
                        <CategoryPickerGrid
                          disabled={agentTyping}
                          onSelect={(catId, label) =>
                            void sendAgent(catId, { displayText: label })
                          }
                        />
                      )}
                      {m.directive === "ELEGIR_OPCION" && (
                        <ProductOptionCards
                          options={harnessState.quotedOptions}
                          disabled={agentTyping}
                          onChoose={(num, label) =>
                            void sendAgent(`Opción ${num}`, { displayText: label })
                          }
                          onShuffle={() => void sendAgent("__SHUFFLE__")}
                          onDoubt={() => void sendAgent("Tengo una duda")}
                        />
                      )}
                      {m.directive === "CANTIDAD_ENTREGA" && (
                        <QuantityDeliveryForm
                          option={selectedQuotedOption}
                          disabled={agentTyping}
                          onSubmit={(payload) => void sendAgent(payload)}
                        />
                      )}
                      {m.directive === "VOLUMEN_B2B" && (
                        <WholesaleVolumeForm
                          suggestedOptions={harnessState.quotedOptions}
                          disabled={agentTyping}
                          onSubmit={(payload) => void sendAgent(payload)}
                        />
                      )}
                      {m.directive === "ELEGIR_HORARIO" && (
                        <SchedulePickerCard
                          slots={harnessState.availableSlots}
                          disabled={agentTyping}
                          onSelect={(fecha, bloque, displayLabel) =>
                            void sendAgent(`horario: ${fecha} | ${bloque}`, {
                              displayText: displayLabel,
                            })
                          }
                        />
                      )}
                      {(m.directive === "FORMULARIO" || m.directive === "FORMULARIO_B2B") && (
                        <div>
                          <CustomerDataForm
                            isB2B={m.directive === "FORMULARIO_B2B"}
                            lead={harnessState.lead}
                            items={
                              harnessState.draftItems.length > 0
                                ? harnessState.draftItems
                                : selectedQuotedOption
                                  ? [{ productId: selectedQuotedOption.productId, quantity: selectedQuotedOption.quantity }]
                                  : []
                            }
                            deliveryMode={harnessState.lead.deliveryMode ?? "despacho_rm"}
                            onOpenWebCheckout={() => {
                              const targetItems =
                                harnessState.draftItems.length > 0
                                  ? harnessState.draftItems
                                  : selectedQuotedOption
                                    ? [{ productId: selectedQuotedOption.productId, quantity: selectedQuotedOption.quantity }]
                                    : [];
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
                            disabled={agentTyping}
                            onSubmit={(payload) => void sendAgent(payload)}
                          />
                        </div>
                      )}
                      {!m.directive && m.options && m.options.length > 0 && (
                        <QuickOptionChips
                          options={m.options}
                          disabled={agentTyping}
                          onSelect={(opt) => void sendAgent(opt)}
                        />
                      )}
                    </>
                  )}
                </div>
              );
            })}

            {agentTyping && (
              <div className="flex justify-start">
                <div className="bg-[#EBF2FA] dark:bg-[#162D4D] rounded-2xl px-3.5 py-2.5 text-base flex gap-1 items-center">
                  <span className="h-2 w-2 bg-[#1E4E8C] dark:bg-[#F5C542] rounded-full rounded-full-keep animate-bounce" />
                  <span className="h-2 w-2 bg-[#1E4E8C] dark:bg-[#F5C542] rounded-full rounded-full-keep animate-bounce [animation-delay:0.15s]" />
                  <span className="h-2 w-2 bg-[#1E4E8C] dark:bg-[#F5C542] rounded-full rounded-full-keep animate-bounce [animation-delay:0.3s]" />
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-slate-200 dark:border-blue-900/50 px-3 py-2.5 flex gap-2 shrink-0 bg-white dark:bg-[#10213A]">
            <input
              value={agentInput}
              onChange={(e) => setAgentInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void sendAgent()}
              placeholder={
                agentListening ? "Escuchando... habla ahora" : "Ej: taladro, panel LED, cotización B2B..."
              }
              className="flex-1 min-w-0 border border-slate-300 dark:border-blue-800/70 rounded-full px-4 py-2 text-base bg-white dark:bg-[#0B172A] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1E4E8C] dark:focus:ring-[#F5C542]"
            />
            <button
              type="button"
              onClick={toggleAgentVoice}
              title={agentListening ? "Detener grabación" : "Grabar mensaje por voz"}
              aria-label={agentListening ? "Detener grabación de voz" : "Grabar mensaje por voz"}
              className={`h-10 w-10 shrink-0 rounded-full rounded-full-keep flex items-center justify-center transition-colors ${
                agentListening
                  ? "bg-red-500 text-white animate-pulse"
                  : "bg-[#EBF2FA] dark:bg-[#162D4D] text-[#163A6B] dark:text-slate-200 hover:bg-[#DCE7F5] dark:hover:bg-[#1E3A63]"
              }`}
            >
              {agentListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
            <button
              type="button"
              disabled={agentTyping}
              onClick={() => void sendAgent()}
              aria-label="Enviar mensaje"
              className="h-10 w-10 shrink-0 rounded-full rounded-full-keep bg-[#F5C542] text-[#0B172A] flex items-center justify-center hover:bg-[#E5AF1E] disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </FloatingAgentWindow>
      )}

      <QuotePreviewModal order={previewOrder} onClose={() => setPreviewOrder(null)} />

      <div className="fixed bottom-4 right-4 md:bottom-6 md:right-6 z-40 flex flex-col items-end gap-3">
        <AnimatePresence>
          {(showFloatingAgent || agentOpen) && (
            <motion.div
              initial={{ opacity: 0, x: 24, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.9 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="relative flex items-center"
            >
              <motion.button
                key={`agent-${agentPulse}`}
                onClick={() => {
                  if (!agentOpen) {
                    setAgentOpen(true);
                    setAgentCollapsed(false);
                  } else if (agentCollapsed) {
                    setAgentCollapsed(false);
                  } else {
                    setAgentOpen(false);
                  }
                }}
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.1, type: "spring", stiffness: 260, damping: 18 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className={`relative flex items-center justify-center bg-transparent border-0 p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C542] rounded-xl cursor-pointer ${
                  agentPulse ? "animate-wiggle" : ""
                }`}
                aria-label="Agente IA Llama Import"
              >
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-x-1 bottom-1 top-4 rounded-full rounded-full-keep bg-[radial-gradient(circle,rgba(11,23,42,0.27)_0%,rgba(11,23,42,0.14)_48%,transparent_74%)] dark:bg-[radial-gradient(circle,rgba(0,0,0,0.42)_0%,rgba(11,23,42,0.27)_50%,transparent_76%)] blur-xl scale-110"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/agente1.png"
                  alt="Agente IA Llama Import"
                  className="relative z-10 h-[159px] md:h-[189px] w-auto object-contain select-none pointer-events-none [filter:drop-shadow(1px_0_0_rgba(255,248,231,0.72))_drop-shadow(-1px_0_0_rgba(255,248,231,0.72))_drop-shadow(0_1px_0_rgba(255,248,231,0.72))_drop-shadow(0_-1px_0_rgba(255,248,231,0.72))_drop-shadow(0_10px_22px_rgba(11,23,42,0.26))_drop-shadow(0_4px_10px_rgba(11,23,42,0.16))] dark:[filter:drop-shadow(1px_0_0_rgba(255,248,231,0.72))_drop-shadow(-1px_0_0_rgba(255,248,231,0.72))_drop-shadow(0_1px_0_rgba(255,248,231,0.72))_drop-shadow(0_-1px_0_rgba(255,248,231,0.72))_drop-shadow(0_0_18px_rgba(255,255,255,0.12))_drop-shadow(0_12px_24px_rgba(0,0,0,0.41))]"
                />
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.a
          href="https://wa.me/56937479835?text=Hola%20Llama%20Import,%20quiero%20hacer%20una%20consulta"
          target="_blank"
          rel="noopener noreferrer"
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.6, type: "spring", stiffness: 260, damping: 18 }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          className="relative mr-[25px] h-[67px] w-[67px] md:h-16 md:w-16 rounded-full rounded-full-keep bg-[#25D366] text-white shadow-xl flex items-center justify-center hover:bg-[#128C7E] transition-colors"
          aria-label="Contactar por WhatsApp"
        >
          <span
            className="absolute inset-0 rounded-full rounded-full-keep bg-[#25D366] animate-ping opacity-20"
            aria-hidden
          />
          <WhatsAppIcon className="h-8 w-8 md:h-8 md:w-8 relative" />
        </motion.a>
      </div>
    </>
  );
}
