import { test, expect, Page } from "@playwright/test";

// Agrega el primer producto y navega al checkout vía el drawer (SPA).
// Reintento del click porque el primer intento puede caer antes de la hidratación (dev).
async function agregarYIrAlCheckout(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Agregar" }).first().click();
  const checkoutLink = page.locator('a[href="/checkout"]').first();
  try {
    await expect(checkoutLink).toBeVisible({ timeout: 3_000 });
  } catch {
    await page.getByRole("button", { name: "Agregar" }).first().click();
    await expect(checkoutLink).toBeVisible({ timeout: 10_000 });
  }
  await checkoutLink.click();
  await expect(page).toHaveURL(/\/checkout/);
}

// El logo debe existir y cargar de verdad (naturalWidth > 0) para detectar rutas rotas en /public.
// scrollIntoViewIfNeeded dispara el lazy-load antes de medir.
async function expectLogoLoaded(scope: ReturnType<Page["locator"]>, alt: string) {
  const img = scope.locator(`img[alt="${alt}"]`).first();
  await img.scrollIntoViewIfNeeded();
  await expect(img).toBeVisible();
  await expect
    .poll(() => img.evaluate((el) => (el as HTMLImageElement).naturalWidth), { timeout: 10_000 })
    .toBeGreaterThan(0);
  return img;
}

// "Cargado" no es "visible": los .webp de /public son el ARTE BLANCO del logo
// (medido: >98% de los píxeles opacos con luminancia > 230). Sobre un chip claro el
// logo queda invisible, así que se compara la luminancia promedio del logo contra
// el fondo real del chip que lo contiene.
// Además se mide el TAMAÑO legible: la caja de tinta real (alpha > 32) contra el lienzo
// del archivo. Un logo con padding transparente (el WebPay original traía 19 px muertos
// arriba y 16 abajo → la tinta era solo el 75% del alto) se ve minúsculo aunque tenga el
// naturalWidth correcto, que es justo el bug que se reportó.
async function expectLogoContrast(img: ReturnType<Page["locator"]>, minDelta = 100) {
  const probe = await img.evaluate((el) => {
    const image = el as HTMLImageElement;
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(image, 0, 0);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);

    let opaque = 0;
    let lumSum = 0;
    // Caja de la tinta real del archivo
    let x0 = canvas.width;
    let y0 = canvas.height;
    let x1 = -1;
    let y1 = -1;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 32) continue;
      opaque += 1;
      lumSum += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
      const p = i / 4;
      const x = p % canvas.width;
      const y = (p - x) / canvas.width;
      if (x < x0) x0 = x;
      if (y < y0) y0 = y;
      if (x > x1) x1 = x;
      if (y > y1) y1 = y;
    }
    const inkH = x1 < 0 ? 0 : y1 - y0 + 1;

    const chip = image.closest('[data-testid="payment-logo-chip"], [data-testid="payment-option-logo-chip"]');
    const chipBg = chip ? getComputedStyle(chip).backgroundColor : "";
    const [r, g, b] = (chipBg.match(/\d+(\.\d+)?/g) ?? []).slice(0, 3).map(Number);
    const renderedH = image.getBoundingClientRect().height;
    return {
      opaque,
      logoLum: opaque ? lumSum / opaque : 0,
      hasChip: Boolean(chip),
      chipBg,
      chipLum: Number.isFinite(r) ? 0.2126 * r + 0.7152 * g + 0.0722 * b : 0,
      canvasH: canvas.height,
      inkFillRatio: canvas.height ? inkH / canvas.height : 0,
      // Alto que ocupa la tinta en pantalla: lo que el usuario realmente ve del logo.
      inkOnScreen: canvas.height ? renderedH * (inkH / canvas.height) : 0,
    };
  });

  expect(probe.opaque, "el logo no tiene píxeles opacos").toBeGreaterThan(0);
  expect(probe.hasChip, "el logo no está dentro de un chip").toBe(true);
  expect(
    Math.abs(probe.logoLum - probe.chipLum),
    `logo (lum ${probe.logoLum.toFixed(1)}) sobre chip ${probe.chipBg} (lum ${probe.chipLum.toFixed(1)})`,
  ).toBeGreaterThan(minDelta);
  expect(
    probe.inkFillRatio,
    `el archivo trae padding transparente: la tinta ocupa el ${(probe.inkFillRatio * 100).toFixed(0)}% del alto (${probe.canvasH}px)`,
  ).toBeGreaterThan(0.85);
  expect(
    probe.inkOnScreen,
    `la tinta del logo se renderiza en ${probe.inkOnScreen.toFixed(1)}px de alto: se lee diminuta`,
  ).toBeGreaterThanOrEqual(18);
}

test("el footer muestra los badges de pago (WebPay, MercadoPago, transferencia, factura B2B y SEC)", async ({ page }) => {
  await page.goto("/");
  const footer = page.locator("footer");

  await expect(footer.getByText("Pagos seguros:")).toBeVisible();
  await expectLogoContrast(await expectLogoLoaded(footer, "WebPay"));
  await expectLogoContrast(await expectLogoLoaded(footer, "Mercado Pago"));
  await expect(footer.getByText("Transferencia", { exact: true })).toBeVisible();
  await expect(footer.getByText("Factura B2B", { exact: true })).toBeVisible();
  await expect(footer.getByText("Certificación SEC", { exact: true })).toBeVisible();
  await expect(footer.getByText("Certificación SEC disponible en productos seleccionados")).toBeVisible();
});

test("el checkout muestra el logo de cada pasarela y la fila de compra protegida", async ({ page }) => {
  await agregarYIrAlCheckout(page);

  // WebPay viene seleccionado por defecto
  await expect(page.locator('input[name="payment"][value="webpay"]')).toBeChecked();
  await expectLogoContrast(await expectLogoLoaded(page.locator('label:has(input[value="webpay"])'), "WebPay"));
  await expectLogoContrast(await expectLogoLoaded(page.locator('label:has(input[value="mercadopago"])'), "Mercado Pago"));

  // Transferencia B2B no tiene logo provisto: la tarjeta sigue sin imagen
  await expect(page.locator('label:has(input[value="transferencia"]) img')).toHaveCount(0);

  // Fila de confianza bajo el botón de pago + badges del resumen (mismo contraste ahí)
  await expect(page.getByText("Pago encriptado:")).toBeVisible();
  await expect(page.getByText("Pagos seguros:").first()).toBeVisible();
  await expect(page.getByText("Factura B2B").first()).toBeVisible();
  const summaryBadges = page.locator("div:has(> p:has-text('Compra protegida Starshop'))");
  await expectLogoContrast(await expectLogoLoaded(summaryBadges, "WebPay"));
});
