/**
 * Limpieza de la consulta y textos del chat del widget del agente (FloatingButtons).
 *
 * POR QUÉ EXISTE: el widget navega por su cuenta a /busqueda?q=… — camino rápido y
 * determinista que no espera al LLM. Antes usaba la frase CRUDA del cliente, así que
 * "mm Soldaduras tienes?" viajaba entera a la URL y al mensaje del chat:
 * «¡Vamos! Busco "mm Soldaduras tienes?" en todo el catálogo — abriendo los resultados...»
 * Eso es justo lo que el prompt del agente en ACS PROHÍBE («Queda PROHIBIDO repetir o
 * citar textual la frase del cliente», prisma/starshop-prompts.ts regla 4).
 *
 * Estas funciones son el espejo local de QUERY_FILLERS de ACS
 * (agent/lib/search/normalize.ts) para que la ventana de resultados reciba el PRODUCTO
 * OBJETIVO ("soldaduras") y el aviso del chat no repita la pregunta completa.
 */

/** Muletillas que nunca son el producto (subconjunto de QUERY_FILLERS de ACS). */
const QUERY_FILLERS = new Set([
  // Artículos, preposiciones, posesivos, conjunciones
  "el", "la", "los", "las", "de", "del", "y", "e", "o", "u", "mi", "mis", "al",
  "un", "una", "unos", "unas", "con", "sin", "para", "que", "cual", "quien",
  "me", "te", "se", "en", "a", "por", "pero", "mas", "tambien", "es", "son",
  "esta", "estan", "hay",
  // Verbos y fórmulas de consulta
  "quiero", "necesito", "busco", "buscas", "buscando", "tienes", "tiene", "tenga",
  "tienen", "tendra", "habra", "conseguire", "vende", "venden", "vendes",
  "muestrame", "muestranos", "dime", "ver", "sabes", "sabe", "conoces", "conoce",
  "donde", "cuando", "cuanto", "cuanta", "cuantos", "cuantas",
  // Precio/valor: sin producto objetivo no hay nada que buscar
  "sale", "salen", "cuesta", "cuestan", "cobran", "costo", "precio", "valor",
  // Cuantificadores vagos y sustantivos genéricos: no nombran ningún producto
  // ("busco algunas herramientas" -> "herramientas"; "busco algo" -> "").
  // Sin esto el widget anunciaba «Busco "algunas herramientas" en el catálogo»
  // y abría una ventana vacía sin consultar al cerebro.
  "algo", "alguna", "alguno", "algunas", "algunos",
  "cosa", "cosas", "producto", "productos", "articulo", "articulos", "mercaderia",
  // Cortesía y confirmaciones
  "hola", "holaa", "buenas", "buenos", "dias", "tardes", "noches", "gracias",
  "favor", "porfavor", "ok", "okey", "vale", "dale", "listo", "perfecto", "genial", "claro",
]);

/**
 * Muletillas de duda al INICIO ("mm soldaduras" → "soldaduras").
 * Solo se aplican a la primera palabra: "mm" como medida ("electrodo 2.5 mm") se conserva.
 */
const LEADING_HESITATIONS = new Set(["mm", "mmm", "mmmm", "em", "emm", "eh", "ehh", "este", "esto"]);

/** Normaliza a tokens: minúsculas, sin tildes, sin puntuación (conserva decimales: "2.5mm"). */
function tokens(value: string): string[] {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s.]+/g, " ")
    .split(/\s+/)
    .map((t) => t.replace(/^\.+|\.+$/g, ""))
    .filter(Boolean);
}

/**
 * Producto objetivo de una frase: "mm Soldaduras tienes?" → "soldaduras".
 * Devuelve "" cuando no queda nada significativo (charla social): el caller NO debe
 * buscar ni navegar en ese caso.
 */
export function cleanAgentQuery(input: string): string {
  const list = tokens(input);
  if (list.length > 1 && LEADING_HESITATIONS.has(list[0])) list.shift();
  return list.filter((t) => t.length > 1 && !QUERY_FILLERS.has(t)).join(" ");
}

/** Aviso mientras se abre la ventana de resultados (cita el producto objetivo, no la frase). */
export function searchAnnouncement(cleaned: string, count: number): string {
  if (!cleaned) return "Te muestro el catálogo completo 🔧";
  if (count > 0) return `Tengo ${count} ${count === 1 ? "resultado" : "resultados"} de "${cleaned}" 🔧`;
  return `Busco "${cleaned}" en el catálogo 🔧`;
}

/**
 * true cuando el widget NO debe auto-navegar y tiene que preguntar primero.
 *
 * El camino rápido local (/busqueda?q=…) solo sirve si hay ALGO que mostrar:
 * - sin producto objetivo ("busco algo", charla) no hay query válida;
 * - con 0 resultados ("busco repuestos de X" sin matches) navegar abre una
 *   ventana vacía y el aviso suena a eco literal de la frase del cliente.
 * En ambos casos se deriva al LLM (prompt ACS regla 1: 1-2 preguntas de
 * calificación antes de buscar) en vez de anunciar una búsqueda que no existe.
 */
export function shouldAskFirst(cleaned: string, resultCount: number): boolean {
  return cleaned === "" || resultCount === 0;
}

/** Aviso al abrir la ficha de un producto concreto. */
export function productAnnouncement(name: string): string {
  return `¡Perfecto! Te llevo a "${name}" 🔧`;
}

export const OFERTAS_ANNOUNCEMENT = "Te muestro las ofertas del catálogo 🔥";
export const DESTACADOS_ANNOUNCEMENT = "Te muestro los destacados de la semana ⭐";

/**
 * Prefijos de ruta que el agente puede abrir en la tienda. Espejo de
 * ALLOWED_PATH_PREFIXES del cerebro (ACS agent/tools/navigate.ts): cliente y
 * servidor deben aceptar exactamente lo mismo para que una navegación válida
 * no se bloquee en un lado ni se cuele una inválida en el otro.
 */
const ALLOWED_NAV_PREFIXES = [
  "/busqueda",
  "/producto/",
  "/categoria/",
  "/checkout",
  "/cotizacion",
  "/carrito",
  "/ofertas",
  "/destacados",
];

/**
 * Ruta segura para navegar. El widget hace `window.location.href = ruta` con lo que
 * devuelve el agente (ACS `navigateTo`): solo se aceptan rutas RELATIVAS de la tienda
 * dentro de los prefijos permitidos. Nunca URLs externas, `javascript:` ni `//host` —
 * eso sería un open redirect (o peor) desde el dominio de Llama Import si una respuesta
 * llega manipulada. Tampoco /api/*, /admin ni éxito de checkout: el agente no tiene
 * por qué llevar ahí al cliente.
 * Devuelve null cuando la ruta no es admisible (el caller no navega).
 */
export function safeNavPath(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const p = raw.trim();
  if (!p.startsWith("/") || p.startsWith("//") || p.includes("\\")) return null;
  if (/[\u0000-\u001f\u007f\s]/.test(p)) return null;
  const [pathPart, queryPart] = p.split("?", 2);
  if (queryPart !== undefined && /[<>"'`\\]/.test(queryPart)) return null;
  if (/[<>"'`]/.test(pathPart)) return null;
  // Espejo exacto de sanitizePath (ACS): prefijo con "/" final = startsWith,
  // sin "/" final = igualdad exacta del path (la query va aparte).
  const ok = ALLOWED_NAV_PREFIXES.some((pre) =>
    pre.endsWith("/") ? pathPart.startsWith(pre) : pathPart === pre
  );
  return ok ? p : null;
}

