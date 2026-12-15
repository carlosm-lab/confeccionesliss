import Link from "next/link";
import { Icon } from "@/components/ui/icons/Icon";

const specialties = [
  {
    icon: "medical_services",
    title: "Medicina y Especialidades Clínicas",
    description:
      "Scrubs, chaquetas clínicas y gabachas confeccionadas a la medida o por tallas estándar en tela Sincatex antifluido y Lino Oxford.",
    href: "/catalogo/scrubs",
    linkLabel: "Ver scrubs y gabachas",
  },
  {
    icon: "local_hospital",
    title: "Enfermería y Atención Hospitalaria",
    description:
      "Filipinas, conjuntos cómodos de dos piezas y cofias resistentes a jornadas intensivas y lavado frecuente, con bordado de nombre y especialidad.",
    href: "/catalogo/scrubs",
    linkLabel: "Explorar catálogo de scrubs",
  },
  {
    icon: "school",
    title: "Odontología, Laboratorio y Estudiantes",
    description:
      "Trajes de turno, batas de laboratorio y uniformes con colores oficiales para las principales universidades de la zona oriental.",
    href: "/catalogo/universidades",
    linkLabel: "Ver uniformes universitarios",
  },
] as const;

export function ProfesionesMedicas() {
  return (
    <section
      aria-labelledby="profesiones-heading"
      className="bg-surface lazy-section px-5 py-14 md:px-8 md:py-16"
    >
      <div className="mx-auto max-w-screen-2xl">
        <h2
          id="profesiones-heading"
          className="text-primary mb-4 text-center font-serif text-2xl md:text-3xl"
        >
          Uniformes y scrubs para cada profesión del sector salud
        </h2>
        <p className="text-on-surface-variant mx-auto mb-10 w-full max-w-2xl text-left text-sm leading-relaxed md:text-center md:text-base">
          En Confecciones Liss confeccionamos prendas adaptadas a las exigencias
          diarias de médicos, personal de enfermería, odontólogos,
          laboratoristas y estudiantes universitarios.
        </p>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {specialties.map((item) => (
            <article
              key={item.title}
              className="bg-surface-container-lowest border-surface-variant ambient-shadow flex flex-col rounded-xl border p-6"
            >
              <div className="bg-primary/10 text-primary mb-4 flex h-11 w-11 items-center justify-center rounded-full">
                <Icon name={item.icon} size={22} />
              </div>
              <h3 className="text-primary mb-2 font-serif text-lg font-bold">
                {item.title}
              </h3>
              <p className="text-on-surface-variant mb-5 text-sm leading-relaxed">
                {item.description}
              </p>
              <Link
                href={item.href}
                className="text-primary mt-auto inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
              >
                {item.linkLabel}
                <Icon name="arrow_right_alt" size={16} />
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
