import Link from "next/link";
import { Icon } from "@/components/ui/icons/Icon";

const coverageZones = [
  {
    icon: "storefront",
    title: "Zona Oriental",
    badge: "Entrega rápida y retiro en taller",
    departments:
      "San Miguel (taller central en Barrio La Merced), Usulután, La Unión y Morazán.",
    details:
      "Tarifa de envío $3.00 USD (2 a 5 días hábiles) o retiro directo sin costo en nuestro taller.",
  },
  {
    icon: "local_shipping",
    title: "Zona Central",
    badge: "Envío nacional",
    departments:
      "San Salvador, La Libertad, Cuscatlán, La Paz, San Vicente, Cabañas y Chalatenango.",
    details:
      "Tarifa nacional $6.00 USD (2 a 9 días hábiles), con pago al recibir o transferencia bancaria.",
  },
  {
    icon: "map",
    title: "Zona Occidental",
    badge: "Envío nacional",
    departments: "Santa Ana, Sonsonate y Ahuachapán.",
    details:
      "Tarifa nacional $6.00 USD (2 a 9 días hábiles), con pago al recibir o transferencia bancaria.",
  },
] as const;

export function CoberturaNacional() {
  return (
    <section
      aria-labelledby="cobertura-heading"
      className="bg-surface-container-low lazy-section px-5 py-14 md:px-8 md:py-16"
    >
      <div className="mx-auto max-w-screen-2xl">
        <h2
          id="cobertura-heading"
          className="text-primary mb-4 text-center font-serif text-2xl md:text-3xl"
        >
          Enviamos uniformes y scrubs a todo El Salvador
        </h2>
        <p className="text-on-surface-variant mx-auto mb-10 max-w-2xl text-left text-sm leading-relaxed md:text-center md:text-base">
          Desde nuestro taller en <strong>San Miguel</strong>, enviamos a los 14
          departamentos del país con opción de retiro en taller, pago al recibir
          o transferencia bancaria.
        </p>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {coverageZones.map((zone) => (
            <article
              key={zone.title}
              className="bg-surface-container-lowest border-surface-variant ambient-shadow flex flex-col rounded-xl border p-6"
            >
              <div className="mb-4 flex items-center gap-3">
                <div className="bg-primary/10 text-primary flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
                  <Icon name={zone.icon} size={22} />
                </div>
                <div>
                  <h3 className="text-primary font-serif text-lg font-bold">
                    {zone.title}
                  </h3>
                  <span className="text-secondary text-xs font-semibold">
                    {zone.badge}
                  </span>
                </div>
              </div>

              <p className="text-on-surface mb-3 text-sm leading-relaxed font-medium">
                {zone.departments}
              </p>
              <p className="text-on-surface-variant mt-auto text-sm leading-relaxed">
                {zone.details}
              </p>
            </article>
          ))}
        </div>

        <div className="mt-8 flex flex-col items-center justify-center gap-2 text-center text-sm">
          <p className="text-on-surface-variant">
            Envío gratis a todo el país en pedidos superiores a{" "}
            <strong className="text-on-surface">$350.00 USD</strong>.
          </p>
          <Link
            href="/legal/envios"
            className="text-primary inline-flex items-center gap-1.5 font-semibold transition-opacity hover:underline"
          >
            Consultar condiciones y plazos de envío
            <Icon name="arrow_right_alt" size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}
