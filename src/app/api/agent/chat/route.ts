import { NextResponse } from "next/server";
import { z } from "zod";
import { runLlamaAgentTurn } from "@/lib/llama-agent-engine";
import { createInitialHarnessState } from "@/lib/llama-agent-types";
import type { HarnessState } from "@/lib/llama-agent-types";

const requestSchema = z.object({
  message: z.string().max(1500).default(""),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "agent"]),
        text: z.string().max(2000),
      })
    )
    .max(30)
    .default([]),
  state: z.any().optional(),
  pageContext: z.any().optional(),
  triggerProduct: z.string().max(300).optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Solicitud inválida para el asistente." },
        { status: 400 }
      );
    }

    const baseState = createInitialHarnessState();
    const rawState = parsed.data.state as Partial<HarnessState> | undefined;
    const state: HarnessState = {
      ...baseState,
      ...(rawState ?? {}),
      lead: { ...(rawState?.lead ?? {}) },
      quotedOptions: Array.isArray(rawState?.quotedOptions) ? rawState!.quotedOptions : [],
      draftItems: Array.isArray(rawState?.draftItems) ? rawState!.draftItems : [],
      availableSlots: Array.isArray(rawState?.availableSlots) ? rawState!.availableSlots : [],
      occupiedSlots: rawState?.occupiedSlots && typeof rawState.occupiedSlots === "object" ? rawState.occupiedSlots : {},
      confirmedOrders: Array.isArray(rawState?.confirmedOrders) ? rawState!.confirmedOrders : [],
    };

    const result = await runLlamaAgentTurn({
      message: parsed.data.message,
      history: parsed.data.history,
      state,
      pageContext: parsed.data.pageContext,
      triggerProduct: parsed.data.triggerProduct,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("[api/agent/chat] Error:", err);
    return NextResponse.json(
      { error: "No pude procesar tu consulta en este momento. Intenta nuevamente." },
      { status: 500 }
    );
  }
}
