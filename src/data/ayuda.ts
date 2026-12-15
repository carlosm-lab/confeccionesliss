export interface QuestionItem {
  id: string;
  n: number;
  question: string;
  answer: string;
}

export interface AyudaCategory {
  id: string;
  title: string;
  icon: string;
  questions: QuestionItem[];
}

export const AYUDA_CATEGORIES: AyudaCategory[] = [
  {
    id: "sobre-taller-y-atencion",
    title: "Sobre el Taller y Atención",
    icon: "store",
    questions: [
      {
        id: "faq-1",
        n: 1,
        question: "¿Qué confecciona Confecciones Liss?",
        answer:
          "Somos un taller de confección directa en San Miguel, El Salvador, especializado en scrubs médicos y uniformes universitarios para carreras de salud, además de uniformes escolares, corporativos y deportivos bajo pedido. Cada prenda se corta, cose y personaliza en nuestro propio taller.",
      },
      {
        id: "faq-2",
        n: 2,
        question: "¿Dónde están ubicados y tienen tienda física?",
        answer:
          "Nuestro taller y tienda física están ubicados en Barrio La Merced, 5A Calle Poniente y 1A Avenida Sur, San Miguel, El Salvador, a la par del edificio anexo de la UNAB, sobre la misma calle de la Corte de Cuentas. Puedes visitarnos para tomarte medidas, ver telas, probarte modelos y retirar pedidos.",
      },
      {
        id: "faq-3",
        n: 3,
        question: "¿Cuál es el horario de atención?",
        answer:
          "Atendemos de lunes a viernes de 8:00 a.m. a 5:00 p.m., y los sábados de 8:00 a.m. a 12:00 p.m. Si nos escribes por WhatsApp fuera de ese horario o en domingo, respondemos en cuanto abrimos.",
      },
      {
        id: "faq-4",
        n: 4,
        question: "¿Por cuáles canales puedo contactar a Confecciones Liss?",
        answer:
          "El canal más rápido es WhatsApp al +503 7331-7181. También puedes escribirnos desde la página /contacto, consultar nuestro directorio de redes oficiales en /links o visitarnos directamente en el taller en San Miguel.",
      },
    ],
  },
  {
    id: "scrubs-y-universitarios",
    title: "Scrubs y Uniformes Universitarios",
    icon: "medical_services",
    questions: [
      {
        id: "faq-5",
        n: 5,
        question: "¿Qué prendas médicas confeccionan además de scrubs?",
        answer:
          "Confeccionamos scrubs (camisola y pantalón), filipinas médicas, gabachas y gabachones manga corta o larga, batas de laboratorio, chaquetas clínicas y gorros quirúrgicos o cofias para médicos, personal de enfermería, odontología, laboratorio clínico, fisioterapia y estudiantes en prácticas.",
      },
      {
        id: "faq-6",
        n: 6,
        question:
          "¿Confeccionan los colores oficiales para UNIVO, IEPROES, UGB, UNAB, UES y UMA?",
        answer:
          "Sí. Trabajamos con los colores y especificaciones oficiales de UNIVO, IEPROES, UGB, UNAB, UES, UMA y otras universidades o institutos del país. Si tu facultad o carrera tiene un lineamiento particular, también podemos replicarlo con exactitud.",
      },
      {
        id: "faq-7",
        n: 7,
        question: "¿Puedo personalizar el color y el modelo de mi uniforme?",
        answer:
          "Sí. En scrubs clínicos de uso particular puedes elegir el color, cuello y corte que prefieras dentro de nuestra disponibilidad de telas. En uniformes universitarios o institucionales respetamos el color y diseño oficial que exige tu carrera o centro de trabajo.",
      },
      {
        id: "faq-8",
        n: 8,
        question: "¿Qué telas utilizan para los scrubs médicos?",
        answer:
          "Trabajamos principalmente con tela Sincatex antifluidos —resistente a fluidos, transpirable y de fácil lavado— y Lino Oxford, fresco y duradero para jornadas largas en clima cálido. También contamos con otras telas de catálogo según el tipo de uniforme.",
      },
      {
        id: "faq-9",
        n: 9,
        question:
          "¿Confeccionan otras líneas como uniformes deportivos, escolares o corporativos?",
        answer:
          "Sí. Además de nuestra línea principal de salud y universidades, confeccionamos uniformes escolares, ropa corporativa (polos, camisas, chalecos y gabachas con logo) y uniformes deportivos sublimados bajo cotización.",
      },
    ],
  },
  {
    id: "tallas-medidas-y-bordados",
    title: "Tallas, Medidas y Bordados",
    icon: "straighten",
    questions: [
      {
        id: "faq-10",
        n: 10,
        question: "¿Manejan tallas estándar o confección a la medida?",
        answer:
          "Ofrecemos ambas modalidades: tallas estándar (S, M, L, XL y XXL) ideales para envíos nacionales o pedidos por talla habitual, y confección a la medida con toma de medidas presencial realizada por nuestro personal en el taller de San Miguel.",
      },
      {
        id: "faq-11",
        n: 11,
        question:
          "¿Cómo elijo mi talla si vivo fuera de San Miguel y no puedo ir al taller?",
        answer:
          "Al pedir desde otro departamento, te compartimos nuestra guía de tallas por WhatsApp para que compares tus medidas en casa y elijas la talla estándar correspondiente. Ten en cuenta que la garantía de ajuste a la medida aplica únicamente cuando las medidas son tomadas presencialmente en el taller.",
      },
      {
        id: "faq-12",
        n: 12,
        question: "¿Confeccionan tallas especiales sin recargo injustificado?",
        answer:
          "Sí. Al confeccionar cada prenda en nuestro taller, adaptamos el corte a tus medidas sin depender de lotes importados. Los pedidos a la medida se cotizan al precio equivalente a la talla estándar correspondiente según tus medidas.",
      },
      {
        id: "faq-13",
        n: 13,
        question:
          "¿Realizan bordados de nombre, carrera o logotipo institucional?",
        answer:
          "Sí. Bordamos nombre, especialidad, carrera universitaria y digitalizamos logotipos de clínicas, hospitales, universidades o empresas. Para uniformes deportivos o diseños a todo color también ofrecemos sublimación y estampado.",
      },
      {
        id: "faq-14",
        n: 14,
        question:
          "¿El bordado está incluido en el precio del uniforme o se cotiza aparte?",
        answer:
          "Depende del modelo y la línea: varios uniformes universitarios y modelos seleccionados ya incluyen bordado en su precio base, mientras que bordados adicionales o logotipos personalizados se detallan y confirman en tu cotización.",
      },
    ],
  },
  {
    id: "precios-pagos-y-grupales",
    title: "Precios, Pagos y Pedidos Grupales",
    icon: "payments",
    questions: [
      {
        id: "faq-15",
        n: 15,
        question:
          "¿Cuánto cuestan los scrubs médicos y los uniformes universitarios?",
        answer:
          "Los scrubs médicos parten desde $35.00 USD, y en uniformes universitarios el precio varía según el modelo, la talla, la tela y el bordado requerido. Puedes consultar los precios por talla directamente en cada producto del catálogo o pedir una cotización por WhatsApp.",
      },
      {
        id: "faq-16",
        n: 16,
        question: "¿Qué formas de pago aceptan?",
        answer:
          "Aceptamos efectivo al retirar en el taller, pago contra entrega al recibir pedidos con envío nacional y transferencia o depósito bancario.",
      },
      {
        id: "faq-17",
        n: 17,
        question:
          "¿Cuál es la política de anticipo para pedidos individuales y grupales?",
        answer:
          "Para pedidos a la medida, personalizados, grupales o institucionales se solicita un anticipo del 25% al 50% para iniciar producción. En pedidos individuales estándar seleccionados puede coordinarse pago al retirar o contra entrega según el detalle de tu pedido.",
      },
      {
        id: "faq-18",
        n: 18,
        question:
          "¿Tienen descuentos grupales o institucionales y cómo se coordinan?",
        answer:
          "Sí. Aplicamos tarifa preferencial desde 6 uniformes escolares o de grupo estudiantil, y desde 12 piezas o conjuntos por modelo para empresas, clínicas o instituciones. Todo pedido grupal debe gestionarse a través de un representante del grupo encargado de coordinar medidas, pagos y entrega.",
      },
      {
        id: "faq-19",
        n: 19,
        question:
          "¿Cómo solicito una cotización y entregan comprobante de compra?",
        answer:
          "Escríbenos al WhatsApp +503 7331-7181 o mediante /contacto indicando modelo, tela, cantidad y personalización para enviarte una cotización formal. En pedidos individuales y compras institucionales coordinamos la entrega del comprobante correspondiente según el caso.",
      },
    ],
  },
  {
    id: "proceso-y-tiempos",
    title: "Proceso de Pedido y Tiempos de Confección",
    icon: "schedule",
    questions: [
      {
        id: "faq-20",
        n: 20,
        question: "¿Cómo realizo un pedido paso a paso?",
        answer:
          "1) Elige el modelo en nuestro catálogo o escríbenos por WhatsApp al +503 7331-7181 con el tipo de prenda, tela, color y cantidad. 2) Recibe tu cotización y confirma tu talla estándar o agenda tu toma de medidas en el taller. 3) Realiza el anticipo si aplica y coordina si retirarás en taller o recibirás por envío nacional.",
      },
      {
        id: "faq-21",
        n: 21,
        question: "¿Necesito cita previa para visitar el taller?",
        answer:
          "No es obligatoria, pero te recomendamos avisarnos antes por WhatsApp para confirmar disponibilidad y atenderte sin esperas dentro del horario de atención.",
      },
      {
        id: "faq-22",
        n: 22,
        question: "¿Cuáles son los tiempos estimados de confección?",
        answer:
          "Los pedidos individuales tardan de 3 a 7 días hábiles; los pedidos grupales (5 a 20 prendas), de 7 a 15 días hábiles; y los pedidos institucionales grandes, de 15 a 30 días hábiles. En temporada alta de inicio de año escolar o universitario los plazos pueden extenderse y siempre se confirman al cotizar.",
      },
      {
        id: "faq-23",
        n: 23,
        question: "¿Cómo doy seguimiento a mi pedido una vez confirmado?",
        answer:
          "Puedes consultar el avance de confección y despacho en cualquier momento escribiendo al mismo hilo de WhatsApp (+503 7331-7181) donde registraste tu pedido.",
      },
    ],
  },
  {
    id: "envios-y-retiro",
    title: "Envíos y Retiro en Taller",
    icon: "local_shipping",
    questions: [
      {
        id: "faq-24",
        n: 24,
        question:
          "¿Cuál es la cobertura de envíos en El Salvador y sus tarifas?",
        answer:
          "Enviamos a los 14 departamentos del país mediante mensajería externa: Zona Oriental (San Miguel, Usulután, La Unión y Morazán) $3.00 USD; Zona Central y Zona Occidental $6.00 USD. Los pedidos mayores a $350.00 USD en una sola compra tienen envío gratis.",
      },
      {
        id: "faq-25",
        n: 25,
        question: "¿Cuánto tarda en llegar un envío nacional?",
        answer:
          "El taller prepara y despacha pedidos en 1 a 2 días hábiles (de lunes a sábado, con hora de corte diaria a las 5:00 p.m. GMT-06:00). Sumando el transporte, el tiempo total estimado es de 2 a 5 días hábiles en Zona Oriental y de 2 a 9 días hábiles en Zona Central y Zona Occidental.",
      },
      {
        id: "faq-26",
        n: 26,
        question: "¿Puedo retirar mi pedido en el taller sin costo?",
        answer:
          "Sí. Si estás en San Miguel o puedes acercarte a Barrio La Merced, el retiro en taller no tiene ningún costo adicional y puedes probarte la prenda al recibirla.",
      },
      {
        id: "faq-27",
        n: 27,
        question:
          "¿Qué pasa si no hay nadie disponible cuando llega la mensajería?",
        answer:
          "El servicio de mensajería no maneja horarios exactos de entrega, por lo que debe haber una persona o contacto alternativo disponible durante el día hábil acordado. Si no se logra entregar y el paquete regresa al taller, todo reenvío se gestiona y cobra como un envío nuevo.",
      },
    ],
  },
  {
    id: "garantia-cambios-y-cuidado",
    title: "Garantía, Cambios y Cuidado",
    icon: "verified",
    questions: [
      {
        id: "faq-28",
        n: 28,
        question:
          "¿Qué cubre la garantía y cuál es el plazo para reportar un inconveniente?",
        answer:
          "La garantía cubre defectos objetivos de fabricación (costuras, confección o bordado mal ejecutado) y ajustes de talla cuando las medidas fueron tomadas presencialmente en nuestro taller. Cuentas con 5 días hábiles desde la recepción para reportar defectos de fabricación con fotos o video claros, o al momento del retiro presencial para ajustes a la medida.",
      },
      {
        id: "faq-29",
        n: 29,
        question:
          "¿Aceptan cambios o devoluciones en prendas confeccionadas a pedido?",
        answer:
          "Al tratarse de prendas confeccionadas bajo pedido y especificaciones aprobadas por el cliente, no aplican devoluciones ni cambios por cambio de opinión o preferencia una vez iniciada la producción. Te recomendamos revisar tallas, color y detalles antes de confirmar y consultar /legal/garantia y /legal/devoluciones.",
      },
      {
        id: "faq-30",
        n: 30,
        question:
          "¿Cómo debo lavar y cuidar mis scrubs y bordados para prolongar su vida útil?",
        answer:
          "Lava tus prendas en ciclo regular con detergente suave, evita aplicar cloro o blanqueadores directamente sobre la tela o los bordados, no planches directamente sobre bordados o sublimados y sécalos a la sombra para conservar intactos el color y el acabado antifluidos.",
      },
    ],
  },
];

export const TOTAL_AYUDA_QUESTIONS = AYUDA_CATEGORIES.reduce(
  (acc, cat) => acc + cat.questions.length,
  0
);
