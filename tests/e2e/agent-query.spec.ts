import { test, expect } from "@playwright/test";
import { cleanAgentQuery, searchAnnouncement, productAnnouncement, shouldAskFirst, safeNavPath } from "../../src/lib/agent-chat";

// Regresión del bug reportado: el widget navega por su cuenta a /busqueda?q=… y avisaba
// en el chat con la frase CRUDA del cliente:
//   ¡Vamos! Busco "mm Soldaduras tienes?" en todo el catálogo — abriendo los resultados...
// Es decir: eco textual (prohibido por el prompt del agente en ACS, regla 4) + query sucia
// en la ventana de resultados. Estas funciones son puras: acá se fijan sin navegador.

test.describe("limpieza de la consulta del agente (widget StarShop)", () => {
  test("extrae el producto objetivo y descarta muletillas", () => {
    expect(cleanAgentQuery("mm Soldaduras tienes?")).toBe("soldaduras");
    expect(cleanAgentQuery("MmMM electrodos 6013 tienes?")).toBe("electrodos 6013");
    expect(cleanAgentQuery("hola, quiero ver taladros por favor")).toBe("taladros");
    expect(cleanAgentQuery("tienes cautines?")).toBe("cautines");
  });

  test("conserva las medidas (mm como unidad no es muletilla)", () => {
    expect(cleanAgentQuery("electrodo 2.5 mm")).toBe("electrodo 2.5 mm");
    expect(cleanAgentQuery("soldadura 1.6mm")).toBe("soldadura 1.6mm");
  });

  test("charla social no deja producto objetivo (el widget no debe navegar)", () => {
    expect(cleanAgentQuery("hola!")).toBe("");
    expect(cleanAgentQuery("gracias, muy amable")).toBe("muy amable");
    expect(cleanAgentQuery("ok dale")).toBe("");
  });

  test("bug reportado: cuantificadores vagos no son producto ('busco algunas herramientas')", () => {
    // Antes: "algunas" sobrevivía a la limpieza y el widget anunciaba
    // «Busco "algunas herramientas" en el catálogo» + abría ventana vacía.
    expect(cleanAgentQuery("busco algunas herramientas")).toBe("herramientas");
    expect(cleanAgentQuery("necesito algunos cables")).toBe("cables");
    expect(cleanAgentQuery("quiero ver productos")).toBe("");
    expect(cleanAgentQuery("busco algo")).toBe("");
    expect(cleanAgentQuery("tienes alguna cosa para regalo?")).toBe("regalo");
  });

  test("shouldAskFirst: vago o sin resultados deriva al LLM (pregunta antes de buscar)", () => {
    expect(shouldAskFirst("", 0)).toBe(true);
    expect(shouldAskFirst("repuestos xyz", 0)).toBe(true);
    expect(shouldAskFirst("herramientas", 12)).toBe(false);
    expect(shouldAskFirst("taladro", 3)).toBe(false);
  });
});

test.describe("avisos del chat (sin eco de la frase y sin frases robóticas)", () => {
  test("búsqueda con resultados nombra el producto objetivo y el conteo", () => {
    const msg = searchAnnouncement("soldaduras", 2);
    expect(msg).toContain('"soldaduras"');
    expect(msg).toContain("2 resultados");
    expect(msg).not.toMatch(/tienes\?/i);
    expect(msg).not.toContain("abriendo los resultados");
    expect(msg).not.toContain("en todo el catálogo");
  });

  test("singular/plural correcto y fallback sin resultados", () => {
    expect(searchAnnouncement("cautin", 1)).toContain("1 resultado de");
    expect(searchAnnouncement("soldaduras", 0)).toBe('Busco "soldaduras" en el catálogo 🔧');
    expect(searchAnnouncement("", 0)).toBe("Te muestro el catálogo completo 🔧");
  });

  test("ficha de producto nombra el producto, no la consulta", () => {
    const msg = productAnnouncement("Cautín 60W Temp Adjustable 200-480°C");
    expect(msg).toContain("Cautín 60W");
    expect(msg).not.toContain("abriendo la ficha");
  });
});

test.describe("safeNavPath (espejo del allowlist de ACS)", () => {
  test("acepta rutas de tienda que el cerebro puede ordenar", () => {
    expect(safeNavPath("/busqueda?q=taladro")).toBe("/busqueda?q=taladro");
    expect(safeNavPath("/busqueda")).toBe("/busqueda");
    expect(safeNavPath("/producto/abc-123")).toBe("/producto/abc-123");
    expect(safeNavPath("/categoria/herramientas")).toBe("/categoria/herramientas");
    expect(safeNavPath("/checkout?sku=A-1&qty=2")).toBe("/checkout?sku=A-1&qty=2");
    expect(safeNavPath("/cotizacion?sku=A-1")).toBe("/cotizacion?sku=A-1");
  });

  test("bloquea externas, flujos sensibles y API", () => {
    expect(safeNavPath("https://malicioso.cl/x")).toBeNull();
    expect(safeNavPath("//malicioso.cl/x")).toBeNull();
    expect(safeNavPath("javascript:alert(1)")).toBeNull();
    expect(safeNavPath("/api/orders")).toBeNull();
    expect(safeNavPath("/admin")).toBeNull();
    expect(safeNavPath("/checkout/success")).toBeNull();
    expect(safeNavPath("/")).toBeNull();
    expect(safeNavPath("/busqueda?q=<script>")).toBeNull();
  });
});
