"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  Download,
  MessageCircle,
  Send,
  ShoppingCart,
  RotateCcw,
} from "lucide-react";
import { superCategories } from "@/lib/mock-data";
import { toast } from "@/store/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface B2BSubmission {
  folio: string;
  empresa: string;
  rut: string;
  contacto: string;
  email: string;
  telefono: string;
  categoria: string;
  detalle: string;
  fecha: string;
}

function generateFolio(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return `B2B-${y}${m}${d}-${rand}`;
}

export function B2BQuoteForm() {
  const [empresa, setEmpresa] = useState("");
  const [rut, setRut] = useState("");
  const [contacto, setContacto] = useState("");
  const [email, setEmail] = useState("");
  const [telefono, setTelefono] = useState("");
  const [categoria, setCategoria] = useState("Varias categorías");
  const [detalle, setDetalle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<B2BSubmission | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (
      !empresa.trim() ||
      !rut.trim() ||
      !contacto.trim() ||
      !email.trim() ||
      !telefono.trim() ||
      !detalle.trim()
    ) {
      setError("Completa todos los campos obligatorios marcados con *.");
      return;
    }
    if (!email.includes("@")) {
      setError("Ingresa un correo corporativo válido.");
      return;
    }

    setError(null);
    const data: B2BSubmission = {
      folio: generateFolio(),
      empresa: empresa.trim(),
      rut: rut.trim(),
      contacto: contacto.trim(),
      email: email.trim(),
      telefono: telefono.trim(),
      categoria,
      detalle: detalle.trim(),
      fecha: new Date().toLocaleDateString("es-CL"),
    };
    setSubmitted(data);
    toast("Solicitud B2B registrada", {
      variant: "success",
      description: `Folio ${data.folio} listo para enviar por WhatsApp o descargar.`,
    });
  };

  const downloadTxt = (sub: B2BSubmission) => {
    const lines = [
      "LLAMA IMPORT — SOLICITUD DE COTIZACIÓN B2B",
      "==========================================",
      `Folio: ${sub.folio}`,
      `Fecha: ${sub.fecha}`,
      "",
      `Empresa / Razón Social: ${sub.empresa}`,
      `RUT Empresa: ${sub.rut}`,
      `Contacto: ${sub.contacto}`,
      `Email: ${sub.email}`,
      `Teléfono / WhatsApp: ${sub.telefono}`,
      `Categoría principal: ${sub.categoria}`,
      "",
      "DETALLE DE PRODUCTOS / SKU / CANTIDADES",
      "---------------------------------------",
      sub.detalle,
      "",
      "Contacto ventas: ventas@llamaimport.cl | +56 9 3747 9835",
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cotizacion-b2b-${sub.folio}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const resetForm = () => {
    setSubmitted(null);
    setEmpresa("");
    setRut("");
    setContacto("");
    setEmail("");
    setTelefono("");
    setCategoria("Varias categorías");
    setDetalle("");
    setError(null);
  };

  const buildWhatsAppUrl = (sub: B2BSubmission) => {
    const msg = [
      `Hola Llama Import, solicito cotización B2B.`,
      `Folio: ${sub.folio}`,
      `Empresa: ${sub.empresa} (RUT: ${sub.rut})`,
      `Contacto: ${sub.contacto} | ${sub.email}`,
      `Categoría: ${sub.categoria}`,
      `Detalle: ${sub.detalle}`,
    ].join("\n");
    return `https://wa.me/56937479835?text=${encodeURIComponent(msg)}`;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
      <div className="lg:col-span-2 bg-white dark:bg-[#0C1A2E] rounded-lg border border-slate-200 dark:border-blue-900/60 p-5 md:p-6">
        {submitted ? (
          <div className="space-y-5">
            <div className="flex items-start gap-3">
              <div className="h-11 w-11 rounded-full rounded-full-keep bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded bg-[#EBF2FA] text-[#163A6B] dark:bg-[#10213A] dark:text-[#F5C542] border border-slate-200 dark:border-blue-800/70">
                  Folio {submitted.folio}
                </span>
                <h2 className="text-xl font-black text-slate-900 dark:text-white">
                  Solicitud B2B registrada
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Descarga el resumen en TXT o envíalo directo por WhatsApp para agilizar tu cotización con un ejecutivo.
                </p>
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 dark:bg-[#10213A] border border-slate-200 dark:border-blue-800/70 p-4 space-y-2 text-sm">
              <div>
                <span className="text-slate-500 dark:text-slate-400">Empresa:</span>{" "}
                <strong className="text-slate-900 dark:text-white">{submitted.empresa}</strong> ({submitted.rut})
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400">Contacto:</span>{" "}
                <strong className="text-slate-900 dark:text-white">{submitted.contacto}</strong> · {submitted.email} · {submitted.telefono}
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400">Categoría:</span>{" "}
                <strong className="text-slate-900 dark:text-white">{submitted.categoria}</strong>
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-blue-900/50 whitespace-pre-wrap text-slate-700 dark:text-slate-200">
                {submitted.detalle}
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href={buildWhatsAppUrl(submitted)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="brand" className="gap-2">
                  <MessageCircle className="h-4 w-4" /> Enviar por WhatsApp
                </Button>
              </a>
              <Button variant="outline" className="gap-2" onClick={() => downloadTxt(submitted)}>
                <Download className="h-4 w-4" /> Descargar resumen TXT
              </Button>
              <Button variant="ghost" className="gap-2" onClick={resetForm}>
                <RotateCcw className="h-4 w-4" /> Nueva solicitud
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-blue-900/50">
              <Building2 className="h-5 w-5 text-[#1E4E8C] dark:text-[#F5C542] shrink-0" />
              <h2 className="text-lg font-black text-slate-900 dark:text-white">
                Solicitar cotización formal
              </h2>
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 px-4 py-3 text-sm font-medium">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="b2b-empresa" className="text-sm font-medium block">
                  Razón Social / Empresa *
                </label>
                <Input
                  id="b2b-empresa"
                  value={empresa}
                  onChange={(e) => setEmpresa(e.target.value)}
                  placeholder="Constructora Ejemplo SpA"
                  className="mt-1 bg-slate-50 dark:bg-[#10213A] border-slate-200 dark:border-blue-800/70"
                />
              </div>
              <div>
                <label htmlFor="b2b-rut" className="text-sm font-medium block">
                  RUT Empresa *
                </label>
                <Input
                  id="b2b-rut"
                  value={rut}
                  onChange={(e) => setRut(e.target.value)}
                  placeholder="76.123.456-7"
                  className="mt-1 bg-slate-50 dark:bg-[#10213A] border-slate-200 dark:border-blue-800/70"
                />
              </div>
              <div>
                <label htmlFor="b2b-contacto" className="text-sm font-medium block">
                  Nombre contacto *
                </label>
                <Input
                  id="b2b-contacto"
                  value={contacto}
                  onChange={(e) => setContacto(e.target.value)}
                  placeholder="María González"
                  className="mt-1 bg-slate-50 dark:bg-[#10213A] border-slate-200 dark:border-blue-800/70"
                />
              </div>
              <div>
                <label htmlFor="b2b-email" className="text-sm font-medium block">
                  Email corporativo *
                </label>
                <Input
                  id="b2b-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="compras@empresa.cl"
                  className="mt-1 bg-slate-50 dark:bg-[#10213A] border-slate-200 dark:border-blue-800/70"
                />
              </div>
              <div>
                <label htmlFor="b2b-telefono" className="text-sm font-medium block">
                  Teléfono / WhatsApp *
                </label>
                <Input
                  id="b2b-telefono"
                  value={telefono}
                  onChange={(e) => setTelefono(e.target.value)}
                  placeholder="+56 9 8765 4321"
                  className="mt-1 bg-slate-50 dark:bg-[#10213A] border-slate-200 dark:border-blue-800/70"
                />
              </div>
              <div>
                <label htmlFor="b2b-categoria" className="text-sm font-medium block">
                  Categoría principal
                </label>
                <select
                  id="b2b-categoria"
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value)}
                  className="mt-1 w-full min-w-0 max-w-full truncate border border-slate-200 dark:border-blue-800/70 rounded-md h-9 px-3 text-sm bg-slate-50 text-slate-900 dark:bg-[#10213A] dark:text-slate-100 [color-scheme:light] dark:[color-scheme:dark]"
                >
                  <option
                    value="Varias categorías"
                    className="bg-white text-slate-900 dark:bg-[#10213A] dark:text-slate-100"
                  >
                    Varias categorías
                  </option>
                  {superCategories.map((c) => (
                    <option
                      key={c.slug}
                      value={c.name}
                      className="bg-white text-slate-900 dark:bg-[#10213A] dark:text-slate-100"
                    >
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="b2b-detalle" className="text-sm font-medium block">
                Detalle de productos / SKU / cantidades *
              </label>
              <textarea
                id="b2b-detalle"
                rows={4}
                value={detalle}
                onChange={(e) => setDetalle(e.target.value)}
                placeholder="Ej.: 20x Foco LED Industrial 100W, 10x Multímetro Digital, despacho a Antofagasta..."
                className="mt-1 w-full rounded-md border border-slate-200 dark:border-blue-800/70 bg-slate-50 dark:bg-[#10213A] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4E8C] dark:focus-visible:ring-[#F5C542]"
              />
            </div>

            <Button type="submit" variant="brand" size="lg" className="w-full sm:w-auto gap-2">
              <Send className="h-4 w-4" /> Generar solicitud B2B
            </Button>
          </form>
        )}
      </div>

      {/* Tarjeta Cotizador Express */}
      <aside className="bg-white dark:bg-[#0C1A2E] rounded-lg border border-slate-200 dark:border-blue-900/60 p-5 md:p-6 space-y-4">
        <div className="h-10 w-10 rounded-lg bg-[#EBF2FA] text-[#163A6B] dark:bg-[#10213A] dark:text-[#F5C542] border border-slate-200 dark:border-blue-800/70 flex items-center justify-center">
          <ShoppingCart className="h-5 w-5" />
        </div>
        <h3 className="text-lg font-black text-slate-900 dark:text-white leading-snug">
          ¿Ya tienes productos en tu carrito?
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          Usa nuestro Cotizador Express para calcular subtotal neto, IVA 19% y descargar al instante una cotización desde tu carrito actual.
        </p>
        <Link href="/cotizacion" className="block">
          <Button variant="outline" className="w-full gap-2">
            Ir al Cotizador Express
          </Button>
        </Link>
        <div className="pt-4 border-t border-slate-100 dark:border-blue-900/50 text-sm text-slate-600 dark:text-slate-300 space-y-1">
          <div className="font-bold text-slate-900 dark:text-white">Atención directa empresas</div>
          <div>ventas@llamaimport.cl</div>
          <div>+56 9 3747 9835 (WhatsApp)</div>
          <div>Lun - Jue 10:00 - 18:00h · Vie 10:00 - 16:00h</div>
        </div>
      </aside>
    </div>
  );
}
