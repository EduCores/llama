"use client";
import { useState } from "react";
import { Award, Truck, FileText, BadgeCheck, Phone, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { toast } from "@/store/toast";

export function B2BBanner() {
  const [rut, setRut] = useState("");
  const [email, setEmail] = useState("");
  const [telefono, setTelefono] = useState("");

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!rut.trim() && !email.trim() && !telefono.trim()) {
      toast("Completa al menos un dato de contacto", {
        variant: "info",
        description: "Ingresa RUT, email corporativo o teléfono.",
      });
      return;
    }
    toast("Solicitud B2B enviada", {
      variant: "success",
      description: "Un ejecutivo te contactará en menos de 2h hábiles.",
    });
    setRut("");
    setEmail("");
    setTelefono("");
  };

  return (
    <section id="b2b" className="container px-4">
      <Reveal>
        <div className="rounded-2xl overflow-hidden bg-gradient-to-br from-[#E62E04] via-[#EE3B17] to-[#FF6A3D] text-white relative shadow-lg">
          <div
            className="absolute inset-0 opacity-10"
            style={{
              backgroundImage: "radial-gradient(circle at 2px 2px, white 1px, transparent 0)",
              backgroundSize: "24px 24px",
            }}
          />
          <div className="relative grid md:grid-cols-2 gap-6 p-6 md:p-8 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-[#F5C542] text-[#0B172A] text-xs font-black px-3 py-1 rounded-full rounded-full-keep">
                <Award className="h-4 w-4" /> VENTA MAYORISTA B2B
              </div>
              <h2 className="text-2xl md:text-3xl font-black mt-3 leading-tight">
                Precios especiales para
                <br />
                <span className="text-[#F5C542]">contratistas e industrias</span>
              </h2>
              <p className="text-sm text-white/85 mt-3 max-w-lg">
                Abastece tu obra, taller o empresa con descuentos por volumen, facturación inmediata y despacho prioritario a todo Chile. Únete a más de 8.500 empresas que ya confían en Llama Import.
              </p>
              <div className="grid grid-cols-3 gap-3 mt-5">
                {[
                  { icon: FileText, title: "Cotización 2h", desc: "Respuesta express" },
                  { icon: Truck, title: "Despacho 24h", desc: "En RM y V Región" },
                  { icon: BadgeCheck, title: "Crédito 30d", desc: "Para empresas" },
                ].map((b) => (
                  <div
                    key={b.title}
                    className="bg-white/10 backdrop-blur rounded-lg p-3 text-center border border-white/15 transition-transform duration-200 hover:scale-105 hover:bg-white/15"
                  >
                    <b.icon className="h-6 w-6 mx-auto text-[#F5C542]" />
                    <div className="text-xs font-bold mt-1">{b.title}</div>
                    <div className="text-[11px] text-white/75">{b.desc}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white text-slate-900 rounded-xl p-6 shadow-2xl">
              <h3 className="font-black text-lg">Solicita tu cuenta empresa</h3>
              <p className="text-sm text-slate-600 mt-1">
                Obtén lista de precios mayorista y ejecutivo asignado.
              </p>
              <form className="mt-4 space-y-3" onSubmit={handleSubmit}>
                <input
                  value={rut}
                  onChange={(e) => setRut(e.target.value)}
                  placeholder="RUT Empresa"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white text-slate-900 focus:ring-2 focus:ring-[#E62E04] outline-none"
                />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email corporativo"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white text-slate-900 focus:ring-2 focus:ring-[#E62E04] outline-none"
                />
                <input
                  value={telefono}
                  onChange={(e) => setTelefono(e.target.value)}
                  placeholder="Teléfono"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white text-slate-900 focus:ring-2 focus:ring-[#E62E04] outline-none"
                />
                <Button
                  type="submit"
                  className="w-full bg-[#E62E04] hover:bg-[#C92603] text-white font-bold gap-2 shimmer"
                >
                  Solicitar acceso B2B <ArrowRight className="h-4 w-4" />
                </Button>
              </form>
              <div className="flex flex-col items-center gap-1 mt-3 text-xs text-slate-500">
                <span className="flex items-center gap-1.5">
                  <Phone className="h-3 w-3" /> 22 345 6789 | +56 9 3747 9835
                </span>
                <a href="mailto:ventas@llamaimport.cl" className="hover:text-[#E62E04] hover:underline">
                  ventas@llamaimport.cl
                </a>
                <span className="flex items-center gap-1 text-[11px]">
                  🕒 Lun-Jue 10:00-18:00h | Vie 10:00-16:00h
                </span>
              </div>
              <p className="text-[11px] text-slate-400 text-center mt-2">
                Aprobación en 24h hábiles • Sin costo
              </p>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
