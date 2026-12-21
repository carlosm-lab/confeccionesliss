// ─────────────────────────────────────────────────────────────────────────────
// CHANGELOG DATA — src/data/changelog.ts
// ─────────────────────────────────────────────────────────────────────────────
// Fuente única de verdad del historial de cambios públicos del proyecto.
// Importado en updates/page.tsx y pasado como prop a UpdatesPageClient.
//
// ⚠ REGLA DE CONTENIDO — LEER ANTES DE AGREGAR ENTRADAS:
// Este historial es público y accesible para cualquier visitante.
// Las descripciones deben ser generales, limpias y enfocadas en la
// funcionalidad y experiencia de usuario, sin detalles técnicos internos.
// ─────────────────────────────────────────────────────────────────────────────

export type ChangeCategory =
  | "feat"
  | "fix"
  | "style"
  | "refactor"
  | "chore"
  | "docs"
  | "perf"
  | "security"
  | "seo"
  | "a11y";

export interface ChangeEntry {
  id: string;
  date: string; // ISO "YYYY-MM-DD"
  category: ChangeCategory;
  title: string;
  description: string;
  commit?: string;
  note?: string;
}

export interface VersionGroup {
  version: string;
  label: string;
  dateRange: string;
  entries: ChangeEntry[];
}

export const CHANGELOG: VersionGroup[] = [
  {
    version: "v1.8.0",
    label: "Control de Privacidad Reforzado · Monitoreo de Seguridad",
    dateRange: "20 de diciembre de 2026",
    entries: [
      {
        id: "e-198",
        date: "2026-12-20",
        category: "security",
        title: "Confirmación estricta de preferencias de privacidad",
        description:
          "Se reforzó el control de consentimiento para que las herramientas opcionales de medición permanezcan desactivadas hasta recibir aceptación explícita del visitante, realizando una limpieza completa de preferencias al revocar el permiso.",
      },
      {
        id: "e-197",
        date: "2026-12-20",
        category: "security",
        title: "Mejoras en la supervisión interna de seguridad",
        description:
          "Se optimizó el registro interno de incidencias de seguridad para filtrar ruido externo ajeno al sitio y mantener una visibilidad más clara y precisa.",
      },
    ],
  },
  {
    version: "v1.7.0",
    label: "Correo de Bienvenida · Mejoras en Contacto y Entrega de Imágenes",
    dateRange: "15 de diciembre de 2026",
    entries: [
      {
        id: "e-196",
        date: "2026-12-15",
        category: "feat",
        title: "Correo automático de bienvenida para nuevas cuentas",
        description:
          "Se incorporó el envío automático de un correo de bienvenida al crear una cuenta en el sitio, con un diseño sobrio adaptado a teléfonos móviles que detalla los canales oficiales de atención y cotización.",
      },
      {
        id: "e-195",
        date: "2026-12-15",
        category: "perf",
        title: "Entrega más rápida de fotografías bajo dominio propio",
        description:
          "Se optimizó la distribución de las fotografías públicas del catálogo directamente bajo el dominio oficial de Confecciones Liss, mejorando la velocidad de carga y la consistencia visual.",
      },
      {
        id: "e-194",
        date: "2026-12-15",
        category: "style",
        title: "Rediseño del aviso de notificaciones en Contacto",
        description:
          "Se renovó la presentación del aviso sobre correos informativos en la sección de Contacto con una estética limpia, plana y alineada con la paleta institucional.",
      },
      {
        id: "e-193",
        date: "2026-12-15",
        category: "chore",
        title: "Consolidación de correos corporativos oficiales",
        description:
          "Se habilitaron y organizaron las direcciones oficiales de correo para atención al cliente, alianzas corporativas y envío de notificaciones informativas.",
      },
    ],
  },
  {
    version: "v1.6.0",
    label: "Remediación Integral de Catálogo, Privacidad, Ayuda y Seguridad",
    dateRange: "14 de diciembre de 2026",
    entries: [
      {
        id: "e-192",
        date: "2026-12-14",
        category: "fix",
        title: "Corrección en la verificación de precios al agregar al carrito",
        description:
          "Se resolvió un inconveniente intermitente que podía detener la validación de precios al añadir prendas al carrito de compras.",
      },
      {
        id: "e-191",
        date: "2026-12-14",
        category: "feat",
        title: "Enfoque del catálogo en líneas principales activas",
        description:
          "Se concentró la navegación pública del catálogo en las líneas activas de uniformes médicos y universitarios para ofrecer una experiencia más clara y ordenada.",
      },
      {
        id: "e-190",
        date: "2026-12-14",
        category: "docs",
        title: "Renovación del Centro de Ayuda y contenido de portada",
        description:
          "Se depuraron las preguntas frecuentes del Centro de Ayuda para priorizar consultas reales de clientes y se actualizó la redacción de la portada con un enfoque más natural y directo.",
      },
      {
        id: "e-189",
        date: "2026-12-14",
        category: "a11y",
        title: "Lectura unificada de documentos legales",
        description:
          "Se eliminó la duplicación de contenido entre vistas en las políticas legales para brindar una lectura más fluida y accesible en cualquier dispositivo.",
      },
      {
        id: "e-188",
        date: "2026-12-14",
        category: "docs",
        title: "Actualización de horarios, reseñas y correos oficiales",
        description:
          "Se actualizó el horario de atención de los sábados de 8:00 a. m. a 12:00 p. m., se sincronizó el conteo real de 17 reseñas y se incorporaron los correos corporativos oficiales en todo el sitio.",
      },
      {
        id: "e-187",
        date: "2026-12-14",
        category: "feat",
        title: "Banner interactivo de preferencias de privacidad",
        description:
          "Se integró un panel de consentimiento para aceptar, rechazar o revocar preferencias opcionales de privacidad, junto con la actualización de las políticas de privacidad y cookies.",
      },
      {
        id: "e-186",
        date: "2026-12-14",
        category: "security",
        title: "Protección reforzada en formularios y navegación",
        description:
          "Se añadieron controles contra envíos automatizados en el formulario de contacto, validaciones más estrictas en las entradas y un endurecimiento general de la seguridad del sitio.",
      },
    ],
  },
  {
    version: "v1.5.0",
    label:
      "Carga Resiliente de Imágenes · Estabilidad Visual · Narrativa Institucional",
    dateRange: "10 de diciembre de 2026",
    entries: [
      {
        id: "e-185",
        date: "2026-12-10",
        category: "docs",
        title:
          "Actualización de narrativa institucional en secciones de Empresa",
        description:
          "Se renovaron los textos institucionales en las páginas de Empresa, historia, filosofía, equipo, certificaciones, responsabilidad social y transparencia para reflejar la identidad familiar y profesional de la marca.",
      },
      {
        id: "e-184",
        date: "2026-12-10",
        category: "fix",
        title: "Estado activo del botón Inicio en la barra de navegación",
        description:
          "Se corrigió el resaltado visual del botón Inicio al cargar el sitio por primera vez en escritorio, tableta y teléfono móvil.",
      },
      {
        id: "e-183",
        date: "2026-12-10",
        category: "fix",
        title: "Eliminación de parpadeo inicial al cargar páginas",
        description:
          "Se corrigió un destello en blanco que aparecía brevemente tras la carga inicial, logrando una visualización continua desde el primer instante.",
      },
      {
        id: "e-182",
        date: "2026-12-10",
        category: "perf",
        title: "Carga más rápida y resiliente de imágenes del catálogo",
        description:
          "Se mejoró el almacenamiento temporal y el respaldo automático de las fotografías del catálogo para asegurar que siempre se muestren correctamente incluso ante imprevistos de red.",
      },
    ],
  },
  {
    version: "v1.4.4",
    label: "Flujo de Pedidos · Validaciones del Carrito · Mejoras del Catálogo",
    dateRange: "Agosto – noviembre de 2026",
    entries: [
      {
        id: "e-181",
        date: "2026-11-11",
        category: "security",
        title: "Fortalecimiento general de la seguridad del sitio",
        description:
          "Se aplicaron mejoras de protección y validaciones adicionales para resguardar la integridad de la plataforma y los datos de los clientes.",
      },
      {
        id: "e-180",
        date: "2026-11-01",
        category: "fix",
        title:
          "Validación de dirección de envío y precios por talla en el carrito",
        description:
          "Se ajustaron las validaciones de dirección de entrega y la verificación de precios según la talla seleccionada al preparar un pedido.",
      },
      {
        id: "e-179",
        date: "2026-10-16",
        category: "seo",
        title:
          "Mejoras de visibilidad y organización en el catálogo universitario",
        description:
          "Se optimizaron la navegación y la presentación de las páginas de uniformes universitarios para facilitar su búsqueda y consulta.",
      },
      {
        id: "e-178",
        date: "2026-10-13",
        category: "chore",
        title: "Estabilización general de la plataforma",
        description:
          "Se consolidó la base operativa del sitio para asegurar un funcionamiento estable y consistente en todas sus secciones.",
      },
      {
        id: "e-177",
        date: "2026-08-06",
        category: "fix",
        title: "Limpieza de secciones no públicas en navegación",
        description:
          "Se ocultaron de la navegación pública las áreas en preparación para mantener el sitio enfocado en el contenido disponible para los clientes.",
      },
      {
        id: "e-176",
        date: "2026-08-03",
        category: "style",
        title: "Unificación de enlaces de ubicación en mapas",
        description:
          "Se estandarizaron los enlaces hacia el mapa de ubicación del taller para garantizar una apertura directa y consistente.",
      },
      {
        id: "e-175",
        date: "2026-08-03",
        category: "style",
        title: "Transición más fluida en la confirmación de pedidos",
        description:
          "Se suavizó la transición visual de la pantalla de confirmación tras enviar un pedido.",
      },
      {
        id: "e-174",
        date: "2026-08-02",
        category: "feat",
        title:
          "Campo opcional de correo para seguimiento post-compra en entregas",
        description:
          "Se agregó un campo opcional de correo electrónico en el formulario de entrega para facilitar la comunicación y el seguimiento posterior a la compra.",
      },
    ],
  },
  {
    version: "v1.4.3",
    label:
      "Animación de Cálculo Localizada · Reordenación de Campos · Enlaces de WhatsApp",
    dateRange: "19 de julio de 2026",
    entries: [
      {
        id: "e-169",
        date: "2026-07-19",
        category: "fix",
        title: "Restablecimiento de dirección al cambiar método de entrega",
        description:
          "Se configuró el selector de métodos para vaciar por completo el departamento y municipio al cambiar a entrega a domicilio, garantizando que el usuario deba seleccionar su ubicación manualmente sin cargar datos por defecto.",
      },
      {
        id: "e-170",
        date: "2026-07-19",
        category: "fix",
        title: "Animación de cálculo localizada y no invasiva",
        description:
          "Se implementó un indicador visual localizado dentro del bloque de costo de entrega que muestra el cálculo antes de revelar la tarifa, evitando la desaparición o recarga de los demás campos del formulario.",
      },
      {
        id: "e-171",
        date: "2026-07-19",
        category: "fix",
        title: "Reorganización estructural del formulario de entrega",
        description:
          "Se ordenaron los campos de forma secuencial: primero los datos del destinatario, segundo la dirección de envío y tercero el costo de entrega calculado, logrando un flujo de lectura más intuitivo.",
      },
      {
        id: "e-172",
        date: "2026-07-19",
        category: "fix",
        title:
          "Persistencia de tallas y enlaces de producto en pedido de WhatsApp",
        description:
          "Se corrigió la transferencia de la talla seleccionada al carrito de compras y se incorporó la generación automática de enlaces directos a cada prenda al final del mensaje de WhatsApp.",
      },
      {
        id: "e-173",
        date: "2026-07-19",
        category: "fix",
        title: "Inclusión de datos de entrega y destinatario en el pedido",
        description:
          "Se garantizó que el nombre del destinatario, números de teléfono y dirección completa (colonia, calle, polígono, número y punto de referencia) se adjunten correctamente al mensaje de WhatsApp cuando la orden se procesa desde el carrito.",
      },
    ],
  },
  {
    version: "v1.4.2",
    label:
      "Optimización de Datos de Entrega · Bloqueo de Desplazamiento en Modales",
    dateRange: "19 de julio de 2026",
    entries: [
      {
        id: "e-165",
        date: "2026-07-19",
        category: "fix",
        title: "Optimización lógica de la animación de tarifas",
        description:
          "Se ajustó el comportamiento de la animación de cálculo de tarifa de envío a domicilio para que no se dispare de forma prematura ni ilógica antes de seleccionar un departamento de destino.",
      },
      {
        id: "e-166",
        date: "2026-07-19",
        category: "fix",
        title: "Actualización de advertencia de variación de precios",
        description:
          "Se modificó el texto de advertencia sobre la vigencia de precios para mayor claridad y seriedad: 'Los precios se actualizan periódicamente. En caso de alguna variación, confirmaremos el precio antes de procesar tu pedido.'",
      },
      {
        id: "e-167",
        date: "2026-07-19",
        category: "a11y",
        title: "Bloqueo de desplazamiento de fondo en ventanas emergentes",
        description:
          "Se mejoró el comportamiento de las galerías de imágenes, formularios de entrega y ventanas de confirmación para evitar que la página de fondo se desplace al interactuar con ellos.",
      },
      {
        id: "e-168",
        date: "2026-07-19",
        category: "style",
        title: "Método de entrega sin selección por defecto",
        description:
          "Se configuró el modal de entrega del carrito para que se inicie sin ningún método de entrega preseleccionado por defecto, alineándose con el comportamiento del flujo de compra directa.",
      },
    ],
  },
  {
    version: "v1.4.1",
    label:
      "Mayor Velocidad en Móviles · Carga Rápida de Portada · Fluidez Visual",
    dateRange: "14 de julio de 2026",
    entries: [
      {
        id: "e-160",
        date: "2026-07-14",
        category: "perf",
        title: "Optimización integral de carga y fluidez en teléfonos móviles",
        description:
          "Se mejoró la estabilidad y rapidez de respuesta en dispositivos móviles priorizando el contenido visible y agilizando la interacción desde el primer segundo.",
      },
      {
        id: "e-161",
        date: "2026-07-14",
        category: "perf",
        title: "Carga simultánea de productos destacados y reseñas en portada",
        description:
          "Se optimizó la presentación inicial de productos destacados y reseñas de clientes para que aparezcan de forma simultánea y prácticamente instantánea al abrir la tienda.",
      },
      {
        id: "e-162",
        date: "2026-07-14",
        category: "perf",
        title: "Carga bajo demanda en el carrusel de portada",
        description:
          "Se optimizó el carrusel principal para cargar las imágenes secundarias únicamente cuando el visitante interactúa con ellas, ahorrando datos móviles y acelerando la apertura inicial.",
      },
      {
        id: "e-163",
        date: "2026-07-14",
        category: "perf",
        title: "Simplificación visual de estados de carga",
        description:
          "Se optimizaron las transiciones y pantallas de espera durante la carga para ofrecer una aparición más limpia, ligera y sin bloqueos visuales.",
      },
      {
        id: "e-164",
        date: "2026-07-14",
        category: "perf",
        title: "Priorización de imagen principal en móviles",
        description:
          "Se priorizó la descarga de la imagen de portada en teléfonos móviles para que el contenido principal se muestre de inmediato al ingresar al sitio.",
      },
    ],
  },
  {
    version: "v1.4.0",
    label: "Portada Instantánea · Optimización Móvil · Páginas Más Ligeras",
    dateRange: "13 de julio de 2026",
    entries: [
      {
        id: "e-155",
        date: "2026-07-13",
        category: "perf",
        title: "Visualización inmediata de la imagen de portada",
        description:
          "Se optimizó la presentación inicial de la portada para que la fotografía principal aparezca al instante en pantalla al abrir el sitio.",
      },
      {
        id: "e-156",
        date: "2026-07-13",
        category: "perf",
        title: "Carga progresiva de funciones complementarias",
        description:
          "Se priorizó la aparición del contenido principal de la tienda antes de activar avisos y funciones secundarias, haciendo la navegación inicial más ágil.",
      },
      {
        id: "e-157",
        date: "2026-07-13",
        category: "perf",
        title: "Página de inicio más ligera para conexiones móviles",
        description:
          "Se depuró la información mostrada inicialmente en la portada, manteniendo los testimonios más relevantes de clientes y acelerando la carga en redes móviles.",
      },
    ],
  },
  {
    version: "v1.3.5",
    label: "Catálogo Más Ágil · Actualización Instantánea · Mayor Protección",
    dateRange: "6 – 12 de julio de 2026",
    entries: [
      {
        id: "e-150",
        date: "2026-07-12",
        category: "perf",
        title: "Acceso más rápido al catálogo y opiniones de clientes",
        description:
          "Se optimizó la forma en que se muestran los productos y reseñas verificadas para reducir los tiempos de espera al navegar por la tienda.",
      },
      {
        id: "e-151",
        date: "2026-07-12",
        category: "feat",
        title: "Actualización inmediata de disponibilidad y novedades",
        description:
          "Se implementó un mecanismo de actualización automática para que los cambios en precios, inventario y nuevos productos se reflejen de forma inmediata en la tienda.",
      },
      {
        id: "e-152",
        date: "2026-07-06",
        category: "seo",
        title:
          "Información enriquecida en buscadores para el Hub de Universidades",
        description:
          "Se mejoraron los títulos, descripciones y fichas informativas de las secciones universitarias para facilitar que estudiantes y clientes encuentren su uniforme en buscadores.",
      },
      {
        id: "e-153",
        date: "2026-07-05",
        category: "security",
        title: "Refuerzo integral de seguridad y privacidad del sitio",
        description:
          "Se fortalecieron los controles de protección de navegación, carga segura de imágenes y resguardo de la plataforma para ofrecer una experiencia confiable a cada visitante.",
      },
    ],
  },
  {
    version: "v1.3.0",
    label: "Catálogo Universitario · Multicarreras · Analíticas · Carga Rápida",
    dateRange: "4 – 5 de julio de 2026",
    entries: [
      {
        id: "e-140",
        date: "2026-07-05",
        category: "feat",
        title: "Estructura dedicada de catálogo por universidad",
        description:
          "Se lanzó el nuevo centro de exploración universitario con vistas independientes para cada institución educativa (UNIVO, IEPROES, UGB, UNAB, UES, UMA). Permite filtrar scrubs clínicos y uniformes oficiales según los colores y bordados requeridos por cada facultad.",
      },
      {
        id: "e-141",
        date: "2026-07-05",
        category: "feat",
        title: "Soporte para carreras homónimas en múltiples universidades",
        description:
          "Se amplió la organización del catálogo universitario para diferenciar claramente cada carrera (como Enfermería, Medicina u Odontología) según su institución educativa y reglamento propio.",
      },
      {
        id: "e-142",
        date: "2026-07-05",
        category: "perf",
        title: "Carga prioritaria de imágenes principales del catálogo",
        description:
          "Se mejoró la velocidad de aparición de las portadas y fotografías principales en el catálogo y fichas de producto, especialmente en conexiones móviles.",
      },
      {
        id: "e-143",
        date: "2026-07-05",
        category: "seo",
        title: "Medición de experiencia de navegación y privacidad",
        description:
          "Se incorporaron herramientas de análisis anónimo de uso para comprender qué secciones ayudan más a nuestros clientes, respetando siempre sus preferencias de privacidad.",
      },
      {
        id: "e-144",
        date: "2026-07-05",
        category: "style",
        title: "Galería de portada continua e imágenes institucionales",
        description:
          "Se renovó la secuencia visual del carrusel principal en la página de inicio y se actualizaron las fotografías de las secciones sobre filosofía de trabajo, instalaciones y proceso de confección.",
      },
      {
        id: "e-145",
        date: "2026-07-05",
        category: "fix",
        title: "Mayor estabilidad en filtros y selectores del catálogo",
        description:
          "Se perfeccionó la respuesta de los menús desplegables y barras de filtrado para ofrecer una navegación más estable y sin interrupciones.",
      },
    ],
  },
  {
    version: "v1.2.5",
    label: "Páginas de Empresa · Buscador de Ayuda · Rediseño de Cabeceras",
    dateRange: "21 – 29 de junio de 2026",
    entries: [
      {
        id: "e-136",
        date: "2026-06-29",
        category: "feat",
        title:
          "Lanzamiento del directorio de páginas corporativas de la empresa",
        description:
          "Se crearon y organizaron las secciones de Sobre nosotros, Equipo de trabajo, Instalaciones, Proceso de Confección, Filosofía corporativa, Transparencia, Calidad y Certificaciones para detallar la experiencia e infraestructura de la empresa.",
      },
      {
        id: "e-137",
        date: "2026-06-23",
        category: "feat",
        title: "Página de ayuda interactiva con motor de búsqueda y filtros",
        description:
          "Se diseñó una nueva página de Ayuda y FAQs en `/ayuda` con un motor de búsqueda instantáneo con normalización de caracteres, junto a un panel dinámico de categorías y cajón de filtros para celulares.",
      },
      {
        id: "e-138",
        date: "2026-06-29",
        category: "style",
        title: "Unificación y estandarización visual de cabeceras de sección",
        description:
          "Se rediseñaron los componentes de encabezado de todas las páginas de servicios y empresa para reflejar la misma estructura visual, tipografías fluidas y espaciados simétricos de la portada principal.",
      },
      {
        id: "e-139",
        date: "2026-06-23",
        category: "refactor",
        title: "Renovación de la sección de perfil y acceso de clientes",
        description:
          "Se actualizó y simplificó el acceso a la sección `/cuenta` para que los clientes consulten su información con mayor comodidad y seguridad desde cualquier enlace.",
      },
    ],
  },
  {
    version: "v1.2.1",
    label:
      "Centro de Notificaciones · Gestos Táctiles Móviles · Protección Activa",
    dateRange: "19 – 20 de junio de 2026",
    entries: [
      {
        id: "e-134",
        date: "2026-06-20",
        category: "feat",
        title: "Buzón de notificaciones y avisos para visitantes",
        description:
          "Se incorporó una campana de avisos en la barra superior para consultar novedades, conservar el carrito y lista de favoritos en el dispositivo y recibir notificaciones visuales.",
      },
      {
        id: "e-135",
        date: "2026-06-20",
        category: "a11y",
        title: "Gestos de deslizamiento táctil para cerrar paneles",
        description:
          "Se añadió la opción de deslizar con el dedo para cerrar el carrito, la lista de favoritos, las notificaciones y el menú en teléfonos móviles de forma natural y cómoda.",
      },
      {
        id: "e-136",
        date: "2026-06-19",
        category: "security",
        title: "Monitoreo continuo y protección ante actividad inusual",
        description:
          "Se reforzaron las medidas preventivas de seguridad y monitoreo del sitio para resguardar la disponibilidad del catálogo y proteger la navegación de los clientes.",
      },
    ],
  },
  {
    version: "v1.2.0",
    label: "Mejoras en Ofertas · Calculadora de Envíos · Vista de Producto",
    dateRange: "18 de junio de 2026",
    entries: [
      {
        id: "e-130",
        date: "2026-06-18",
        category: "feat",
        title: "Refuerzo en la gestión y protección de cuentas",
        description:
          "Se mejoraron los controles de seguridad y confirmación en la gestión de accesos de la plataforma para resguardar la integridad de la información.",
      },
      {
        id: "e-131",
        date: "2026-06-18",
        category: "refactor",
        title: "Presentación más clara de ofertas y promociones",
        description:
          "Se simplificó la visualización de descuentos en cada prenda para mostrar con mayor claridad el precio promocional y sus condiciones directamente en el producto.",
      },
      {
        id: "e-132",
        date: "2026-06-18",
        category: "feat",
        title: "Calculadora de envíos y cotización por WhatsApp",
        description:
          "Se incorporó una herramienta para estimar costos de entrega según la zona del país y un sistema de cotización directa por WhatsApp con detalles de prenda, talla y ubicación.",
      },
      {
        id: "e-133",
        date: "2026-06-18",
        category: "feat",
        title: "Opción de confección a la medida",
        description:
          "Se habilitó la opción 'A la medida' en el selector de tallas para prendas que requieren medidas exactas antes de confeccionarse.",
      },
      {
        id: "e-134",
        date: "2026-06-18",
        category: "feat",
        title: "Asistente de compra rápida para visitantes",
        description:
          "Al agregar productos al carrito sin iniciar sesión, la plataforma ofrece opciones para ingresar a la cuenta o enviar el pedido por WhatsApp de forma directa.",
      },
      {
        id: "e-135",
        date: "2026-06-18",
        category: "a11y",
        title: "Mejoras de accesibilidad en formularios de envío",
        description:
          "Se optimizaron los campos de selección de ubicación para facilitar la navegación con lectores de pantalla y teclados.",
      },
    ],
  },
  {
    version: "v1.1.0",
    label: "SEO Avanzado · Estructura de Datos · Lector Legal Responsivo",
    dateRange: "17 de junio de 2026",
    entries: [
      {
        id: "e-118",
        date: "2026-06-17",
        category: "feat",
        title: "Hub central de documentos legales con lector adaptativo",
        description:
          "Se programó una sección unificada para las 16 políticas de privacidad, garantía y términos del sitio web, la cual presenta un visor de lectura cómodo y flotante en computadoras y un layout secuencial en móviles.",
      },
      {
        id: "e-119",
        date: "2026-06-17",
        category: "seo",
        title: "Optimización de metadatos de búsqueda por universidades",
        description:
          "Se actualizaron las descripciones y palabras clave principales para posicionar el catálogo en búsquedas de uniformes para instituciones de educación superior de El Salvador.",
      },
      {
        id: "e-120",
        date: "2026-06-17",
        category: "refactor",
        title: "Estandarización de datos estructurados para Google",
        description:
          "Se unificó la información de tienda física, catálogo y navegación para presentar a los buscadores datos detallados de ubicación, horarios y productos.",
      },
      {
        id: "e-121",
        date: "2026-06-17",
        category: "style",
        title: "Lector de documentos legales adaptativo",
        description:
          "Se diseñó una vista de lectura optimizada que ofrece una ventana modal en computadoras de escritorio y una vista de lectura fluida en teléfonos móviles.",
      },
      {
        id: "e-122",
        date: "2026-06-17",
        category: "fix",
        title: "Ajuste de espaciado en la vista de lectura legal",
        description:
          "Se mejoraron los márgenes y espacios de los documentos legales para evitar superposiciones con los bordes de la pantalla.",
      },
      {
        id: "e-123",
        date: "2026-06-17",
        category: "fix",
        title: "Navegación de migas de pan y numeración formal de secciones",
        description:
          "Se simplificó la ruta de navegación en la cabecera y se adoptó numeración romana para la presentación de cláusulas en los términos del sitio.",
      },
      {
        id: "e-124",
        date: "2026-06-17",
        category: "chore",
        title: "Actualización de contenido en la sección de términos",
        description:
          "Se reorganizaron los apartados de condiciones generales para ofrecer información más clara y directa a los clientes.",
      },
      {
        id: "e-125",
        date: "2026-06-17",
        category: "fix",
        title: "Alineación de controles de cierre en modales",
        description:
          "Se ajustó el posicionamiento de los botones de cierre para evitar interferencias con barras de desplazamiento o texto largo.",
      },
      {
        id: "e-126",
        date: "2026-06-17",
        category: "fix",
        title: "Alineación de indicadores numéricos en títulos de sección",
        description:
          "Se corrigió la altura de los distintivos de numeración para garantizar su centrado perfecto con los encabezados.",
      },
      {
        id: "e-127",
        date: "2026-06-17",
        category: "style",
        title: "Encabezado centrado para lectura en dispositivos móviles",
        description:
          "Se alinearon los títulos, fechas y tiempos estimados de lectura en la cabecera de artículos para pantallas pequeñas.",
      },
      {
        id: "e-128",
        date: "2026-06-17",
        category: "fix",
        title: "Adaptación de anchos de lectura en tabletas",
        description:
          "Se ajustó el ancho del contenedor de texto en pantallas medianas para aprovechar mejor el área de visualización.",
      },
      {
        id: "e-129",
        date: "2026-06-17",
        category: "fix",
        title: "Control de desplazamiento independiente en modales",
        description:
          "Se separó el control de cierre de la franja de desplazamiento para asegurar que permanezca accesible durante la lectura.",
      },
      {
        id: "e-133",
        date: "2026-06-17",
        category: "fix",
        title: "Enlaces interactivos en barra de migas de pan",
        description:
          "Se aseguró que todos los niveles de la ruta de navegación secundaria sean clickeables en todas las páginas públicas.",
      },
    ],
  },
  {
    version: "v1.0.0",
    label:
      "Animaciones de Interfaz · Cuadrícula de Novedades · Presentación de Imágenes",
    dateRange: "13 – 14 de junio de 2026",
    entries: [
      {
        id: "e-109",
        date: "2026-06-13",
        category: "style",
        title: "Animaciones suaves de entrada en la navegación",
        description:
          "Se incorporaron transiciones de entrada progresivas en las secciones principales para dar una sensación de fluidez al cargar la página.",
      },
      {
        id: "e-110",
        date: "2026-06-13",
        category: "style",
        title: "Respuesta táctil al presionar controles y tarjetas",
        description:
          "Se agregaron microanimaciones de presión al interactuar con botones y productos para confirmar la acción de forma visual.",
      },
      {
        id: "e-111",
        date: "2026-06-13",
        category: "style",
        title: "Cuadrícula unificada para productos destacados",
        description:
          "Se homologó la presentación visual de la sección de novedades en la portada con el formato de tarjetas del catálogo principal.",
      },
      {
        id: "e-112",
        date: "2026-06-13",
        category: "style",
        title: "Encuadre completo de imágenes de producto",
        description:
          "Se ajustó el escalado de fotografías para cubrir uniformemente el marco de las tarjetas, eliminando franjas o espacios vacíos.",
      },
      {
        id: "e-113",
        date: "2026-06-13",
        category: "fix",
        title: "Estabilidad en la sección de contacto",
        description:
          "Se corrigió la validación lógica en el mapeo de canales de atención al cliente en la página de contacto.",
      },
      {
        id: "e-118",
        date: "2026-06-13",
        category: "fix",
        title: "Presentación en una sola línea para mensajes de confirmación",
        description:
          "Se aseguró que los avisos emergentes al copiar enlaces o compartir productos no realicen saltos de línea desalineados.",
      },
    ],
  },
  {
    version: "v0.9.5",
    label: "Catálogo Completo · Filtros Múltiples · Detalle de Producto",
    dateRange: "12 – 13 de junio de 2026",
    entries: [
      {
        id: "e-114",
        date: "2026-06-13",
        category: "feat",
        title: "Navegación por catálogo y vista detallada de producto",
        description:
          "Se lanzaron las vistas completas de producto con galería fotográfica en proporción 4:5, opciones de personalización (talla, color, bordado) y recomendados del mismo sector.",
      },
      {
        id: "e-115",
        date: "2026-06-13",
        category: "feat",
        title: "Filtros de búsqueda múltiple y menú de ordenamiento",
        description:
          "Se implementó el sistema de filtrado con selección de múltiples criterios tanto en computadoras como en teléfonos móviles, junto a opciones para ordenar por precio y relevancia.",
      },
      {
        id: "e-116",
        date: "2026-06-13",
        category: "style",
        title: "Optimización de proporciones en galerías de imágenes",
        description:
          "Se ajustó la relación de aspecto de las miniaturas para alinear la altura de las fotografías con la información del producto.",
      },
      {
        id: "e-117",
        date: "2026-06-12",
        category: "chore",
        title: "Unificación del sistema de filtros del catálogo",
        description:
          "Se renovó y unificó la experiencia de filtrado para ofrecer resultados más rápidos, consistentes y precisos en toda la tienda.",
      },
    ],
  },
  {
    version: "v0.9.0",
    label: "Lanzamiento · Página de Novedades · Rediseño 404",
    dateRange: "10 – 12 de junio de 2026",
    entries: [
      {
        id: "e-108",
        date: "2026-06-12",
        category: "chore",
        title: "Apertura oficial de la plataforma web",
        description:
          "Publicación oficial del sitio web de Confecciones Liss en su dominio principal con catálogo y canales directos de atención.",
      },
      {
        id: "e-100",
        date: "2026-06-12",
        category: "seo",
        title: "Optimización de respuesta en página de enlace no encontrado",
        description:
          "Se aseguró el envío de códigos de estado correctos a los motores de búsqueda para páginas no encontradas, incluyendo metadatos de ayuda al usuario.",
      },
      {
        id: "e-101",
        date: "2026-06-10",
        category: "feat",
        title: "Sección de novedades y botón para compartir",
        description:
          "Se creó la página de historial de actualizaciones con la bitácora del sitio y la función para compartir productos en redes sociales.",
      },
      {
        id: "e-102",
        date: "2026-06-10",
        category: "fix",
        title: "Estandarización visual de rutas de navegación y márgenes",
        description:
          "Se unificó el diseño de las migas de pan y los márgenes laterales en todas las secciones del sitio.",
      },
      {
        id: "e-103",
        date: "2026-06-11",
        category: "style",
        title: "Presentación en cuadrícula para servicios",
        description:
          "Las tarjetas de la sección de servicios adoptaron el formato responsivo en cuadrícula idéntico al catálogo principal.",
      },
      {
        id: "e-104",
        date: "2026-06-11",
        category: "style",
        title: "Diseño compacto en tarjetas de servicios",
        description:
          "Se simplificaron los resúmenes informativos y se ajustó la relación de aspecto de las imágenes de servicios.",
      },
      {
        id: "e-105",
        date: "2026-06-11",
        category: "style",
        title: "Renovación de imágenes descriptivas de servicios",
        description:
          "Se actualizaron las fotos ilustrativas en las opciones de confección a la medida, bordados y sublimados.",
      },
      {
        id: "e-106",
        date: "2026-06-12",
        category: "style",
        title: "Rediseño completo de la página de error 404",
        description:
          "Se implementó una nueva pantalla de enlace no encontrado con tipografía limpia, opciones de retorno rápido y diseño minimalista.",
      },
      {
        id: "e-107",
        date: "2026-06-10",
        category: "style",
        title: "Indicadores visuales permanentes en tarjetas",
        description:
          "Los enlaces e íconos de interacción en tarjetas permanecen visibles constantemente para facilitar la navegación en dispositivos móviles.",
      },
    ],
  },
  {
    version: "v0.8.0",
    label: "Navegación Móvil Curva · Ajustes Visuales",
    dateRange: "10 de junio de 2026",
    entries: [
      {
        id: "e-001",
        date: "2026-06-10",
        category: "fix",
        title: "Mejora de contraste en tarjetas de redes sociales",
        description:
          "Se añadieron sombras de elevación en los accesos rápidos de la página de enlaces para mejorar la visibilidad sobre cualquier fondo.",
      },
      {
        id: "e-002",
        date: "2026-06-10",
        category: "fix",
        title: "Detección de ruta activa en barra inferior",
        description:
          "Se corrigió la indicación resaltada de la sección actual en la barra de navegación para teléfonos móviles.",
      },
      {
        id: "e-003",
        date: "2026-06-10",
        category: "feat",
        title: "Diseño curvo con botón flotante en navegación móvil",
        description:
          "Se incorporó un contorno curvo para el botón central de acceso rápido en la barra inferior de navegación.",
      },
      {
        id: "e-004",
        date: "2026-06-10",
        category: "fix",
        title: "Ajuste de profundidad y contraste en barra inferior",
        description:
          "Se afinó la opacidad y sombreado del fondo de la navegación móvil para integrarse limpiamente con la pantalla.",
      },
      {
        id: "e-005",
        date: "2026-06-10",
        category: "feat",
        title: "Burbuja indicadora animada en menú inferior",
        description:
          "Se añadió un indicador con transición suave que se desplaza hacia la pestaña seleccionada al navegar.",
      },
      {
        id: "e-006",
        date: "2026-06-10",
        category: "fix",
        title:
          "Protección de interactividad al reanudar la sesión del navegador",
        description:
          "Se implementó un mecanismo de verificación que asegura que la página responda al instante si el usuario regresa tras haber dejado la pestaña en segundo plano.",
      },
    ],
  },
  {
    version: "v0.7.0",
    label: "Página de Enlaces Directos · Accesos Rápidos",
    dateRange: "9 de junio de 2026",
    entries: [
      {
        id: "e-007",
        date: "2026-06-09",
        category: "feat",
        title: "Página de enlaces directos a redes sociales y atención",
        description:
          "Se lanzó la sección de enlaces centralizados para acceder a las cuentas oficiales de la empresa y abrir aplicaciones nativas al hacer clic.",
      },
      {
        id: "e-008",
        date: "2026-06-09",
        category: "feat",
        title: "Barra de navegación inferior para teléfonos móviles",
        description:
          "Se incorporó la barra fija en el borde inferior para cambiar rápidamente entre la portada, el catálogo y las opciones de contacto.",
      },
      {
        id: "e-009",
        date: "2026-06-09",
        category: "feat",
        title: "Integración de atención por WhatsApp en navegación",
        description:
          "Se integró el botón directo de consulta a la barra de menú inferior para mantener la pantalla limpia de elementos flotantes superpuestos.",
      },
      {
        id: "e-010",
        date: "2026-06-09",
        category: "style",
        title: "Isotipo compacto de marca en encabezado móvil",
        description:
          "En pantallas pequeñas, la cabecera muestra una versión compacta del logotipo para otorgar mayor espacio a los controles principales.",
      },
      {
        id: "e-011",
        date: "2026-06-09",
        category: "style",
        title: "Actualización de ícono oficial de Threads",
        description:
          "Se renovó el gráfico del enlace de Threads con la versión oficial de la marca.",
      },
      {
        id: "e-012",
        date: "2026-06-09",
        category: "fix",
        title: "Control de cierre de menús táctiles",
        description:
          "Se ajustó el comportamiento de cierre al tocar fuera del menú desplegable para evitar cierres involuntarios al desplazarse en móviles.",
      },
      {
        id: "e-013",
        date: "2026-06-09",
        category: "feat",
        title: "Sincronización de opciones en menú desplegable",
        description:
          "Se unificaron los enlaces presentados en el menú principal para ofrecer los mismos destinos en computadoras y móviles.",
      },
      {
        id: "e-014",
        date: "2026-06-09",
        category: "style",
        title: "Alineación justificada del eslogan corporativo",
        description:
          "Se calculó el espaciado de letras del subtítulo del logo para alinearse de forma precisa con el ancho del isotipo.",
      },
      {
        id: "e-015",
        date: "2026-06-09",
        category: "feat",
        title: "Adaptación del buscador según tamaño de pantalla",
        description:
          "El buscador muestra su caja de texto completa en pantallas medianas y se colapsa en un ícono discreto en dispositivos pequeños.",
      },
      {
        id: "e-016",
        date: "2026-06-09",
        category: "feat",
        title: "Rediseño de botón de menú principal",
        description:
          "Se implementó una animación de cambio de estado en el botón de navegación del encabezado.",
      },
      {
        id: "e-017",
        date: "2026-06-09",
        category: "feat",
        title: "Redirección directa a catálogo desde la portada",
        description:
          "El botón principal de llamado a la acción en la imagen de portada redirige al catálogo de productos.",
      },
    ],
  },
  {
    version: "v0.6.0",
    label: "Presencia en Buscadores · Lanzamiento Inicial",
    dateRange: "7 – 8 de junio de 2026",
    entries: [
      {
        id: "e-033",
        date: "2026-06-08",
        category: "chore",
        title: "Despliegue inicial de la versión web",
        description:
          "Puesta en marcha inicial del sitio web en línea con acceso a la página de presentación de la tienda.",
      },
      {
        id: "e-018",
        date: "2026-06-08",
        category: "fix",
        title: "Generación limpia de mapa del sitio (sitemap)",
        description:
          "Se aseguró que el mapa del sitio entregue únicamente URLs públicas únicas sin duplicados ni fragmentos vacíos.",
      },
      {
        id: "e-019",
        date: "2026-06-08",
        category: "fix",
        title: "Acceso libre para buscadores a archivos de rastreo",
        description:
          "Se configuraron excepciones para permitir que los motores de búsqueda lean las instrucciones de rastreo sin bloqueos.",
      },
      {
        id: "e-020",
        date: "2026-06-08",
        category: "seo",
        title: "Mejoras de metadatos globales y presencia social",
        description:
          "Se complementó la información de título, descripción y enlaces institucionales para mejorar la vista previa al compartir en redes sociales.",
      },
      {
        id: "e-021",
        date: "2026-06-07",
        category: "style",
        title: "Ajuste simétrico en foto de portada principal",
        description:
          "La imagen del encabezado se adaptó para cubrir el ancho de pantalla de forma equilibrada sin franjas laterales.",
      },
      {
        id: "e-022",
        date: "2026-06-07",
        category: "feat",
        title: "Navegación adaptativa según estado de publicación",
        description:
          "El menú superior adapta sus enlaces dinámicamente según la disponibilidad de secciones habilitadas.",
      },
    ],
  },
  {
    version: "v0.5.0",
    label: "Exploración Visual de Categorías",
    dateRange: "7 de junio de 2026",
    entries: [
      {
        id: "e-023",
        date: "2026-06-07",
        category: "feat",
        title: "Nuevas secciones en el centro de categorías",
        description:
          "Se agregaron tarjetas descriptivas y fotografías para los sectores de Lencería, Detallado, Ropa Casual, Sublimados y Tops.",
      },
      {
        id: "e-024",
        date: "2026-06-07",
        category: "style",
        title: "Cuadrícula responsiva de categorías",
        description:
          "Se definieron las proporciones de visualización del catálogo: 1 columna en teléfonos, 2 en pantallas medianas y hasta 4 en computadoras.",
      },
      {
        id: "e-025",
        date: "2026-06-07",
        category: "style",
        title: "Legibilidad de títulos sobre fondos fotográficos",
        description:
          "Se aplicaron sombras de contraste sobre las descripciones flotantes para garantizar lectura clara sobre cualquier fotografía.",
      },
    ],
  },
  {
    version: "v0.4.0",
    label: "Modal de Búsqueda · Centro de Categorías",
    dateRange: "12 de mayo de 2026",
    entries: [
      {
        id: "e-026",
        date: "2026-05-12",
        category: "feat",
        title: "Pantalla completa para búsqueda rápida de productos",
        description:
          "Se implementó la ventana de búsqueda a pantalla completa con sugerencias directas de categoría e interacción instantánea.",
      },
      {
        id: "e-027",
        date: "2026-05-12",
        category: "feat",
        title: "Página principal del catálogo como centro de departamentos",
        description:
          "Se transformó la portada del catálogo en una vista de portadas por departamento para una navegación más rápida e intuitiva.",
      },
      {
        id: "e-028",
        date: "2026-05-09",
        category: "refactor",
        title: "Estandarización de terminología médica a 'Scrubs'",
        description:
          "Se actualizó la denominación de uniformes médicos a la terminología comúnmente utilizada por clientes y estudiantes.",
      },
    ],
  },
  {
    version: "v0.3.0",
    label: "Búsqueda, Filtros y Paginación",
    dateRange: "7 – 8 de mayo de 2026",
    entries: [
      {
        id: "e-029",
        date: "2026-05-08",
        category: "feat",
        title: "Buscador de productos con filtros y paginación",
        description:
          "Se habilitó la búsqueda en tiempo real con filtros por categoría, ordenamiento por precio y división de resultados en páginas.",
      },
      {
        id: "e-030",
        date: "2026-05-08",
        category: "a11y",
        title: "Panel lateral de filtros adaptable para pantallas táctiles",
        description:
          "Los botones de filtrado en dispositivos móviles se ajustaron al tamaño mínimo recomendado para facilitar la selección con los dedos.",
      },
      {
        id: "e-031",
        date: "2026-05-08",
        category: "refactor",
        title: "Rutas dinámicas para la visualización del catálogo",
        description:
          "Se unificó la estructura de direcciones web para presentar automáticamente el contenido según el departamento seleccionado.",
      },
      {
        id: "e-032",
        date: "2026-05-08",
        category: "seo",
        title: "Estructura de datos y mapa de sitio dinámico",
        description:
          "Se agregaron formatos de lectura para motores de búsqueda y generación automática del mapa de productos.",
      },
      {
        id: "e-033",
        date: "2026-05-08",
        category: "fix",
        title: "Mejoras de contraste y navegación por teclado",
        description:
          "Se optimizaron los colores de texto y el enfoque visual de los botones en las listas de productos.",
      },
      {
        id: "e-034",
        date: "2026-05-08",
        category: "feat",
        title: "Centralización del inventario de productos",
        description:
          "Se organizó la estructura de datos del catálogo para gestionar la información de prendas desde un único origen.",
      },
      {
        id: "e-035",
        date: "2026-05-07",
        category: "security",
        title: "Políticas de protección de datos y velocidad",
        description:
          "Se implementaron configuraciones de protección en la entrega de contenidos y optimización en la carga de imágenes.",
      },
    ],
  },
  {
    version: "v0.2.0",
    label: "Diseño Mobile-First · Presencia en Motores de Búsqueda",
    dateRange: "26 – 27 de abril de 2026",
    entries: [
      {
        id: "e-036",
        date: "2026-04-27",
        category: "seo",
        title: "Vistas previas optimizadas para redes sociales",
        description:
          "Se incorporaron fotografías oficiales del sitio para generar tarjetas descriptivas al compartir enlaces.",
      },
      {
        id: "e-037",
        date: "2026-04-27",
        category: "seo",
        title: "Generación dinámica de portadas para compartición de enlaces",
        description:
          "Se configuró la creación automática de imágenes de vista previa adaptadas para cada red social.",
      },
      {
        id: "e-038",
        date: "2026-04-27",
        category: "seo",
        title: "Ajuste de descripciones para buscadores",
        description:
          "Se refinaron los textos resumen de la tienda para ofrecer información concisa y útil a los usuarios en Google.",
      },
      {
        id: "e-039",
        date: "2026-04-27",
        category: "a11y",
        title: "Mejora de contraste de íconos informativos",
        description:
          "Se aumentaron las diferencias de tono en los íconos del encabezado para facilitar su visibilidad.",
      },
      {
        id: "e-040",
        date: "2026-04-26",
        category: "feat",
        title: "Diseño centrado en teléfonos móviles de la portada",
        description:
          "Rediseño completo de la página de inicio priorizando la velocidad, usabilidad táctil e información sobre servicios de confección.",
      },
      {
        id: "e-041",
        date: "2026-04-26",
        category: "chore",
        title: "Organización y limpieza general de la tienda",
        description:
          "Se retiraron elementos temporales de prueba para dejar disponibles únicamente las secciones finales para los clientes.",
      },
      {
        id: "e-042",
        date: "2026-04-26",
        category: "feat",
        title: "Ícono oficial de la marca en pestañas del navegador",
        description:
          "Se incorporó el isotipo oficial de Confecciones Liss como distintivo en las pestañas y marcadores.",
      },
    ],
  },
  {
    version: "v0.1.0",
    label: "Fundación de la Plataforma Web",
    dateRange: "8 – 25 de abril de 2026",
    entries: [
      {
        id: "e-043",
        date: "2026-04-25",
        category: "security",
        title: "Configuración inicial de protección y estructura",
        description:
          "Se establecieron las bases de seguridad y confiabilidad para el funcionamiento del sitio.",
      },
      {
        id: "e-044",
        date: "2026-04-24",
        category: "feat",
        title: "Mensaje de bienvenida al visitante",
        description:
          "Se añadió una pantalla de presentación inicial para informar sobre la tienda y recordar las vías de atención directas.",
      },
      {
        id: "e-045",
        date: "2026-04-23",
        category: "feat",
        title: "Catálogo en línea y sincronización de productos",
        description:
          "Se habilitó la gestión y actualización centralizada del catálogo de prendas y categorías de la tienda.",
      },
      {
        id: "e-046",
        date: "2026-04-23",
        category: "feat",
        title: "Estructura inicial de páginas y navegación",
        description:
          "Se organizó el mapa de secciones y navegación de la tienda en línea.",
      },
      {
        id: "e-047",
        date: "2026-04-08",
        category: "chore",
        title: "Inicio y diseño base de la plataforma",
        description:
          "Se definió la identidad visual, tipografía, paleta de colores y estructura inicial del sitio web de Confecciones Liss.",
      },
    ],
  },
];
