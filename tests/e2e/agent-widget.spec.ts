import { test, expect, Page } from "@playwright/test";

// El widget del agente resuelve las búsquedas genéricas con un camino LOCAL: navega a
// /busqueda?q=… sin esperar al LLM. El bug: la URL y el aviso del chat usaban la frase
// cruda ("mm Soldaduras tienes?"), así que el chat respondía con eco textual.
// Este test fija el comportamiento corregido de punta a punta.

// OJO: Header.tsx también tiene botones aria-label="Agente IA" (barra de búsqueda, z-50),
// así que hay que acotar al widget flotante (contenedor z-40) o el click no abre el panel.
const WIDGET = "div.fixed.right-4.flex-col.items-end";
const AGENT_BUTTON = `${WIDGET} button[aria-label="Agente IA"]`;
const AGENT_INPUT = `${WIDGET} input[placeholder^="Ej: busca"]`;

// Reintento idempotente: el primer click puede caer antes de la hidratación (dev), pero un
// segundo click ciego CERRARÍA el panel si el primero sí abrió. Por eso se chequea estado.
async function abrirAgente(page: Page) {
  const boton = page.locator(AGENT_BUTTON).first();
  const input = page.locator(AGENT_INPUT).first();
  await expect(boton).toBeVisible({ timeout: 15_000 });
  for (let intento = 0; intento < 3; intento++) {
    if (await input.isVisible().catch(() => false)) return;
    await boton.click({ timeout: 5_000 });
    try {
      await expect(input).toBeVisible({ timeout: 4_000 });
      return;
    } catch {
      // Sigue cerrado: la hidratación aún no engancha el onClick. Reintenta.
    }
  }
  await expect(input).toBeVisible({ timeout: 10_000 });
}

// El store del agente persiste en localStorage (zustand persist "starshop-agent"), así que
// el historial sobrevive a la navegación: se lee después de llegar a resultados.
async function textoDelAgente(page: Page): Promise<string> {
  return page.evaluate(() => {
    const raw = localStorage.getItem("starshop-agent");
    if (!raw) return "";
    try {
      const parsed = JSON.parse(raw) as { state?: { messages?: { role: string; text: string }[] } };
      return (parsed.state?.messages ?? [])
        .filter((m) => m.role === "agent")
        .map((m) => m.text)
        .join("\n");
    } catch {
      return "";
    }
  });
}

test("buscar 'mm Soldaduras tienes?' navega con la query limpia y sin citar la frase cruda", async ({ page }) => {
  await page.goto("/");
  await abrirAgente(page);

  const input = page.locator(AGENT_INPUT).first();
  await input.fill("mm Soldaduras tienes?");
  await input.press("Enter");

  // La ventana de resultados recibe el producto objetivo ("soldaduras"), no la pregunta completa.
  await page.waitForURL(/\/busqueda\?q=soldaduras/, { timeout: 20_000 });

  const texto = await textoDelAgente(page);
  expect(texto).not.toMatch(/tienes\?/i); // sin eco de la frase del cliente
  expect(texto).not.toContain("abriendo los resultados"); // sin frase robótica
  expect(texto).not.toContain("mm Soldaduras"); // sin muletilla
  expect(texto).toContain("soldaduras"); // sí nombra lo que está mostrando

  // Y la ventana de resultados resuelve de verdad la búsqueda limpia.
  await expect(page.locator("body")).toContainText(/soldadura|caut/i, { timeout: 15_000 });
});
