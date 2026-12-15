import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { buildWebPageSchema, buildBreadcrumbSchema } from "@/lib/schemas";
import LegalArticleReader from "@/components/legal/LegalArticleReader";
import { CookiePreferencesPanel } from "@/components/legal/CookiePreferencesPanel";
import Link from "next/link";
import {
  Section,
  Hr,
  P,
  Ul,
  LegalFootnote,
} from "@/components/legal/LegalContent";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Política de Cookies y Tecnologías de Rastreo",
  description:
    "Política de Cookies de Confecciones Liss: uso de cookies funcionales, localStorage, tecnologías de rastreo, gestión y derechos del usuario sobre su uso.",
  keywords:
    "política de cookies de confecciones liss, cookies de confecciones liss, rastreo digital de confecciones liss, privacidad liss cookies",
  alternates: { canonical: `${siteConfig.url}/legal/cookies` },
  openGraph: {
    title: "Política de Cookies y Tecnologías de Rastreo | Confecciones Liss",
    description:
      "Política de Cookies de Confecciones Liss: uso de cookies funcionales, localStorage, tecnologías de rastreo, gestión y derechos del usuario sobre su uso.",
    url: `${siteConfig.url}/legal/cookies`,
    siteName: siteConfig.name,
    locale: "es_SV",
    type: "article",
  },
  twitter: {
    card: "summary_large_image",
    title: "Política de Cookies y Tecnologías de Rastreo | Confecciones Liss",
    description:
      "Política de Cookies de Confecciones Liss: uso de cookies funcionales, localStorage, tecnologías de rastreo, gestión y derechos del usuario sobre su uso.",
    creator: siteConfig.twitterHandle,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  other: {
    publisher: siteConfig.name,
  },
};

export default function PoliticaCookiesPage() {
  const PAGE_URL = `${siteConfig.url}/legal/cookies`;
  const PAGE_TITLE = "Política de Cookies";

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        ...buildWebPageSchema({
          url: PAGE_URL,
          name: "Política de Uso de Cookies y Tecnologías de Rastreo — Políticas Oficiales | Confecciones Liss",
          description:
            "Política de Cookies de Confecciones Liss: uso de cookies funcionales, localStorage, tecnologías de rastreo, gestión y derechos del usuario sobre su uso.",
        }),
        "@type": "Article",
        author: { "@id": `${siteConfig.url}/#business` },
        datePublished: "2026-07-01",
      },
      buildBreadcrumbSchema([
        { name: "Inicio", item: siteConfig.url },
        { name: "Legal", item: `${siteConfig.url}/legal` },
        { name: PAGE_TITLE, item: PAGE_URL },
      ]),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <LegalArticleReader
        title="Política de Uso de Cookies y Tecnologías de Rastreo"
        category="Políticas de uso de cookies funcionales, analítica opcional, marketing con consentimiento y gestión de preferencias."
        date="01 Jul, 2026"
        readingTime={18}
      >
        <P>
          La presente Política de Uso de Cookies y Tecnologías de Rastreo (en
          adelante &quot;la Política&quot;) regula de manera integral,
          exhaustiva y vinculante la forma en que Confecciones Liss (en adelante
          &quot;el Taller&quot;) utiliza, gestiona e informa sobre el uso de
          cookies, almacenamiento local del navegador, tokens de sesión y
          cualquier otra tecnología de almacenamiento o acceso a información en
          el dispositivo del usuario en el marco del funcionamiento de su
          plataforma web oficial (
          <Link
            href="https://www.confeccionesliss.com/"
            className="text-blue-600 hover:underline"
          >
            https://www.confeccionesliss.com/
          </Link>
          , en adelante &quot;la Plataforma&quot;).
        </P>
        <P>
          Las cookies, scripts y tecnologías no esenciales (analítica,
          experiencia de compra opcional y medición de conversiones){" "}
          <strong>
            no se cargan ni ejecutan por la mera navegación o acceso a la
            Plataforma
          </strong>
          . Dichas herramientas permanecen bloqueadas de forma predeterminada y
          requieren el{" "}
          <strong>consentimiento explícito y previo del Usuario</strong>{" "}
          otorgado mediante el banner de configuración o el panel de
          preferencias, consentimiento que puede ser modificado o revocado en
          cualquier momento sin restricciones.
        </P>
        <P>
          Únicamente las tecnologías estrictamente necesarias para la operación
          básica del carrito, favoritos, preferencia visual, autenticación
          voluntaria y registro de su propia decisión de consentimiento operan
          para posibilitar el servicio solicitado por el Usuario.
        </P>
        <P>
          La presente Política debe leerse en conjunto con la Política de
          Privacidad del Taller, disponible en{" "}
          <Link
            href="/legal/privacidad"
            className="text-blue-600 hover:underline"
          >
            https://www.confeccionesliss.com/legal/privacidad
          </Link>
          , y con los Términos y Condiciones de Uso, disponibles en{" "}
          <Link
            href="/legal/terminos"
            className="text-blue-600 hover:underline"
          >
            https://www.confeccionesliss.com/legal/terminos
          </Link>
          , con los cuales forma un marco jurídico integral y coherente que rige
          la relación entre el Taller y el Usuario.
        </P>
        <div className="my-5">
          <CookiePreferencesPanel />
        </div>
        <Hr />

        <Section n={1} title="Definiciones">
          <P>
            1.1 A los efectos de la presente Política, y sin perjuicio de otras
            definiciones que puedan establecerse en las demás políticas del
            Taller, se entenderá por:
          </P>
          <div style={{ paddingLeft: "1.5rem" }}>
            <P>
              a) <strong>&quot;Cookie&quot;:</strong> archivo de texto de
              pequeño tamaño que un sitio web deposita y almacena en el
              navegador del dispositivo del Usuario cuando este visita dicho
              sitio, con el propósito de recordar información sobre su visita,
              sus preferencias, su sesión o su comportamiento de navegación,
              para facilitar su experiencia en visitas posteriores o para
              habilitar determinadas funcionalidades del sitio.
            </P>
            <P>
              b){" "}
              <strong>
                &quot;Almacenamiento local&quot; o &quot;localStorage&quot;:
              </strong>{" "}
              mecanismo de almacenamiento de datos del navegador web que permite
              a las aplicaciones web guardar información directamente en el
              dispositivo del Usuario de forma persistente, sin fecha de
              expiración automática, de manera que los datos persistan entre
              distintas sesiones de navegación hasta que sean eliminados de
              forma manual por el Usuario o por la propia Plataforma mediante
              instrucción programática. A diferencia de las cookies
              tradicionales, los datos en localStorage no se transmiten
              automáticamente al servidor en cada solicitud HTTP, sino que
              permanecen en el dispositivo y son accedidos únicamente por el
              código de la propia Plataforma que los generó.
            </P>
            <P>
              c) <strong>&quot;Token de sesión&quot;:</strong> cadena de
              caracteres cifrada, generada de forma automática por el sistema de
              autenticación de la Plataforma cuando el Usuario inicia sesión,
              que permite al sistema verificar la identidad del Usuario durante
              el tiempo que dure su sesión activa, sin necesidad de que el
              Usuario ingrese sus credenciales repetidamente en cada página. Los
              tokens de sesión son de naturaleza estrictamente funcional y
              temporal, y expiran automáticamente al cerrar la sesión o
              transcurrido el período de vigencia establecido por el sistema.
            </P>
            <P>
              d) <strong>&quot;Tecnologías de rastreo&quot;:</strong> término
              genérico que comprende el conjunto de mecanismos técnicos
              utilizados para identificar, registrar, seguir o recordar
              información sobre el Usuario o su comportamiento en la Plataforma,
              incluyendo cookies, localStorage, tokens de sesión, píxeles de
              rastreo y cualquier otro mecanismo análogo.
            </P>
            <P>
              e){" "}
              <strong>
                &quot;Proveedores terceros&quot; o &quot;terceros&quot;:
              </strong>{" "}
              empresas y organizaciones externas al Taller cuyos servicios
              tecnológicos son utilizados por la Plataforma para funciones
              específicas, tales como alojamiento, base de datos, autenticación
              o distribución de contenido, y que como consecuencia de dicha
              integración pueden acceder a o generar datos técnicos en el
              dispositivo del Usuario o en sus propios sistemas.
            </P>
            <P>
              f) <strong>&quot;Cookie de primera parte&quot;:</strong> cookie o
              mecanismo de almacenamiento generado y gestionado directamente por
              la Plataforma del Taller, sin intervención de terceros.
            </P>
            <P>
              g) <strong>&quot;Cookie de terceros&quot;:</strong> cookie o
              mecanismo de almacenamiento generado por un dominio distinto al de
              la Plataforma del Taller, normalmente asociado a servicios
              externos integrados en la Plataforma.
            </P>
            <P>
              h){" "}
              <strong>
                &quot;Cookie funcional&quot; o &quot;cookie estrictamente
                necesaria&quot;:
              </strong>{" "}
              mecanismo de almacenamiento cuyo uso es imprescindible para el
              correcto funcionamiento de las funcionalidades básicas de la
              Plataforma, sin el cual ciertas características esenciales del
              servicio no podrían operar.
            </P>
            <P>
              i){" "}
              <strong>
                &quot;Cookie analítica&quot; o &quot;cookie de rastreo de
                comportamiento&quot;:
              </strong>{" "}
              mecanismo destinado a registrar y analizar el comportamiento del
              Usuario dentro de la Plataforma, con el fin de obtener
              estadísticas de uso, rendimiento o patrones de navegación.
            </P>
            <P>
              j){" "}
              <strong>
                &quot;Cookie publicitaria&quot; o &quot;cookie de
                segmentación&quot;:
              </strong>{" "}
              mecanismo destinado a rastrear los intereses del Usuario con el
              propósito de mostrarle publicidad personalizada dentro o fuera de
              la Plataforma.
            </P>
          </div>
        </Section>
        <Hr />

        <Section
          n={2}
          title="Principio general: mínima recopilación y bloqueo previo"
        >
          <P>
            2.1 Confecciones Liss opera la Plataforma bajo el principio de
            mínima recopilación de datos y privacidad por defecto, entendido
            como el compromiso de no recopilar, almacenar ni procesar
            información no esencial del Usuario sin su autorización previa e
            informada.
          </P>
          <P>
            2.2 En coherencia con este principio, a partir de julio de 2026, la
            Plataforma únicamente cargará las herramientas opcionales de
            analítica, experiencia de compra y marketing (Google Analytics 4,
            Google Merchant / Store Quality Widget, Google Customer Reviews
            Opt-In y Meta Pixel) cuando el Usuario haya otorgado de forma{" "}
            <strong>explícita y previa</strong> su consentimiento por categoría
            a través del banner de cookies o del panel de preferencias. En
            ausencia de dicho consentimiento, dichas tecnologías se mantienen
            completamente bloqueadas y desactivadas.
          </P>
          <P>
            De forma predeterminada (o cuando el Usuario selecciona &quot;Solo
            esenciales&quot; o revoca su consentimiento), la Plataforma NO carga
            ni activa:
          </P>
          <Ul
            items={[
              "Cookies o píxeles publicitarios y de medición de conversiones (Meta Pixel).",
              "Herramientas de analítica web (Google Analytics 4) ni módulos opcionales de calidad o encuestas post-compra (Google Merchant / Store Quality Widget y Google Customer Reviews Opt-In).",
              "Cookies de terceros con fines de seguimiento entre sitios web o construcción de perfiles sin autorización explícita.",
              "Scripts externos no esenciales que impliquen seguimiento automático por la mera visita.",
            ]}
          />
          <P>
            2.3 El Taller declara que la ausencia de las tecnologías enumeradas
            en el numeral anterior no limita en modo alguno la funcionalidad
            esencial de la Plataforma, la cual opera íntegramente sin depender
            de mecanismos de rastreo publicitario o analítico externo.
          </P>
          <P>
            2.4 Si en el futuro el Taller incorporara nuevas tecnologías no
            esenciales adicionales a las ya declaradas para julio de 2026, la
            presente Política será actualizada antes de su despliegue y su
            activación requerirá igualmente consentimiento explícito previo del
            Usuario; en ningún caso la mera navegación implicará aceptación
            tácita.
          </P>
        </Section>
        <Hr />

        <Section n={3} title="Categorías de cookies y tecnologías utilizadas">
          <P>
            3.1 Confecciones Liss clasifica todas las tecnologías de
            almacenamiento, cookies y scripts externos en tres categorías
            claramente diferenciadas:
          </P>

          <div style={{ paddingLeft: "1.5rem" }}>
            <P>
              <strong>
                1) CATEGORÍA ESTRICTAMENTE NECESARIA / FUNCIONAL (siempre
                activas, sin consentimiento previo):
              </strong>
            </P>
            <P>
              <strong>
                A) ALMACENAMIENTO LOCAL (localStorage) — CARRITO DE COMPRAS:
              </strong>{" "}
              almacena los identificadores de productos, cantidades, notas y
              marca de tiempo de última modificación para conservar el carrito
              entre páginas y sesiones. Los datos se eliminan automáticamente
              tras siete (7) días calendario de inactividad o al vaciar el
              carrito manualmente.
            </P>
            <P>
              <strong>
                B) ALMACENAMIENTO LOCAL (localStorage) — PRODUCTOS FAVORITOS:
              </strong>{" "}
              conserva los identificadores de productos marcados como favoritos
              entre sesiones (y se sincroniza con la base de datos si el Usuario
              inicia sesión voluntariamente).
            </P>
            <P>
              <strong>
                C) ALMACENAMIENTO LOCAL (localStorage) — PREFERENCIA DE MODO
                VISUAL:
              </strong>{" "}
              recuerda la elección de interfaz clara u oscura del Usuario sin
              transmitirse a servidores externos.
            </P>
            <P>
              <strong>
                D) ALMACENAMIENTO LOCAL (localStorage) — REGISTRO DE PREFERENCIA
                Y CONSENTIMIENTO (<code>__liss_cookie_consent__</code>
                ):
              </strong>{" "}
              almacena la configuración granular elegida por el Usuario en el
              banner o panel de cookies (esenciales, analítica/experiencia y
              marketing, junto con su fecha de registro) para hacer efectivo el
              bloqueo o la carga autorizada de scripts y evitar mostrar el
              banner repetidamente en cada visita.
            </P>
            <P>
              <strong>
                E) TOKENS DE SESIÓN — AUTENTICACIÓN MEDIANTE GOOGLE OAUTH Y
                SUPABASE:
              </strong>{" "}
              cuando el Usuario inicia sesión voluntariamente con Google OAuth,
              Supabase genera un token cifrado estrictamente funcional para
              mantener la sesión activa mientras navega y que expira al cerrar
              sesión o concluir su vigencia.
            </P>

            <P>
              <strong>
                2) CATEGORÍA DE ANALÍTICA Y EXPERIENCIA DE COMPRA (bloqueadas
                por defecto; activas solo con consentimiento explícito desde
                julio de 2026):
              </strong>
            </P>
            <P>
              <strong>
                F) GOOGLE ANALYTICS 4 (<code>_ga</code>, <code>_ga_*</code> —{" "}
                <code>googletagmanager.com/gtag/js</code>):
              </strong>{" "}
              analítica web agregada para medir visitas, páginas consultadas y
              rendimiento técnico de la Plataforma, configurada con
              anonimización de dirección IP (<code>anonymize_ip: true</code>).
            </P>
            <P>
              <strong>
                G) GOOGLE MERCHANT / STORE QUALITY WIDGET (
                <code>merchantwidget.js</code>, Merchant ID{" "}
                <code>5773588467</code>):
              </strong>{" "}
              despliega la insignia oficial de calidad de tienda y reputación
              comercial de Google vinculada al comercio <code>5773588467</code>.
            </P>
            <P>
              <strong>
                H) GOOGLE CUSTOMER REVIEWS OPT-IN (
                <code>apis.google.com/js/platform.js</code>):
              </strong>{" "}
              módulo de encuesta opcional post-compra ejecutado únicamente en la
              ruta <code>/confirmacion-pedido</code>. Solo cuando el Usuario
              otorgó consentimiento previo a analítica y experiencia, transmite{" "}
              <code>order_id</code>, <code>email</code>, país y fecha estimada
              de entrega para invitarle a calificar su compra.
            </P>

            <P>
              <strong>
                3) CATEGORÍA DE MARKETING Y MEDICIÓN DE CONVERSIONES (bloqueadas
                por defecto; activas solo con consentimiento explícito desde
                julio de 2026):
              </strong>
            </P>
            <P>
              <strong>
                I) META PIXEL (<code>_fbp</code>, <code>_fbc</code> —{" "}
                <code>connect.facebook.net</code>):
              </strong>{" "}
              permite la medición de conversiones y el registro de eventos
              publicitarios estándar (<code>PageView</code>) para evaluar la
              efectividad de campañas informativas y anuncios de Confecciones
              Liss.
            </P>
          </div>

          <P>
            3.2 Para mayor claridad, la Plataforma no deposita tecnologías no
            declaradas en este artículo, y ninguna herramienta de las Categorías
            2 o 3 se descarga ni ejecuta antes de que el Usuario otorgue su
            consentimiento explícito.
          </P>
        </Section>
        <Hr />

        <Section n={4} title="Finalidad del uso de cada tecnología">
          <P>
            4.1 La finalidad específica de cada grupo de tecnologías descritas
            en el Artículo 3 responde estrictamente a su categoría y al nivel de
            autorización otorgado por el Usuario:
          </P>
          <div style={{ paddingLeft: "1.5rem" }}>
            <P>
              <strong>
                Estrictamente necesarias (carrito, favoritos, modo visual,
                registro <code>__liss_cookie_consent__</code> y token
                OAuth/Supabase):
              </strong>{" "}
              habilitar funciones básicas solicitadas por el Usuario, recordar
              su decisión de privacidad y sostener sesiones autenticadas.
            </P>
            <P>
              <strong>
                Analítica y experiencia de compra (Google Analytics 4, Google
                Merchant / Store Quality Widget y Google Customer Reviews
                Opt-In):
              </strong>{" "}
              solo con consentimiento explícito previo, obtener métricas
              agregadas de tráfico con IP anonimizada, mostrar la insignia de
              calidad de tienda e invitar de forma opcional a evaluar la
              experiencia de pedido tras la confirmación.
            </P>
            <P>
              <strong>
                Marketing y medición de conversiones (Meta Pixel):
              </strong>{" "}
              solo con consentimiento explícito previo, medir conversiones y
              eventos <code>PageView</code> vinculados a campañas publicitarias
              del Taller.
            </P>
          </div>
          <P>
            4.2 El Taller no vende, no cede, no arrienda ni comercializa en
            forma alguna los datos personales de sus Usuarios.
          </P>
          <P>
            4.3 Los datos almacenados en localStorage son accesibles únicamente
            desde el código de la propia Plataforma, en el dominio{" "}
            <Link
              href="https://www.confeccionesliss.com/"
              className="text-blue-600 hover:underline"
            >
              https://www.confeccionesliss.com/
            </Link>
            , conforme a la Same-Origin Policy del navegador.
          </P>
        </Section>
        <Hr />

        <Section
          n={5}
          title="Proveedores terceros: tecnologías e implicaciones"
        >
          <P>
            5.1 La Plataforma integra servicios de terceros que, como parte de
            su funcionamiento técnico, pueden generar o acceder a datos de
            conexión del Usuario en sus propios sistemas. El Taller no tiene
            control directo sobre el tratamiento de datos que dichos terceros
            realicen en sus propias infraestructuras, los cuales se rigen por
            sus respectivas políticas de privacidad. A continuación se detalla
            cada proveedor:
          </P>
          <div style={{ paddingLeft: "1.5rem" }}>
            <P>
              <strong>A) SUPABASE:</strong> proveedor de base de datos
              relacional y sistema de autenticación de la Plataforma. Cuando el
              Usuario crea una cuenta, inicia sesión o realiza operaciones que
              requieren persistencia de datos (como la sincronización de
              favoritos o el historial de pedidos), los datos son almacenados en
              la base de datos gestionada por Supabase. Como parte del
              funcionamiento normal de su servicio, Supabase puede registrar
              datos técnicos de conexión tales como dirección IP, marcas de
              tiempo de las solicitudes y metadatos de las operaciones
              realizadas. Política de privacidad:{" "}
              <Link
                href="https://supabase.com/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline"
              >
                https://supabase.com/privacy
              </Link>
              . Categoría de uso: funcional. Finalidad publicitaria: no aplica.
            </P>
            <P>
              <strong>B) GOOGLE — OAUTH 2.0:</strong> la Plataforma ofrece al
              Usuario la opción de iniciar sesión mediante su cuenta de Google a
              través del protocolo OAuth 2.0. Cuando el Usuario elige esta
              opción, Google procesa los datos de autenticación necesarios para
              verificar la identidad del Usuario y devolver al sistema de la
              Plataforma el identificador único y el correo electrónico
              vinculado a la cuenta de Google del Usuario. Este proceso es
              voluntario y estrictamente funcional para autenticación. Política
              de privacidad:{" "}
              <Link
                href="https://policies.google.com/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline"
              >
                https://policies.google.com/privacy
              </Link>
              . Categoría de uso: funcional — autenticación. Base legal:
              solicitud voluntaria del Usuario al iniciar sesión.
            </P>
            <P>
              <strong>C) VERCEL:</strong> proveedor de servicios de hosting y
              red de distribución de contenido (CDN) de la Plataforma. Vercel
              registra automáticamente datos técnicos de cada solicitud
              realizada a la Plataforma, incluyendo la dirección IP, el tipo y
              versión del navegador (user agent), las rutas o páginas
              solicitadas, los tiempos de respuesta del servidor y los códigos
              de estado HTTP. Estos datos se utilizan con fines operativos, de
              seguridad y de rendimiento de la infraestructura, y no son
              compartidos con el Taller en forma individual ni identificada.
              Política de privacidad:{" "}
              <Link
                href="https://vercel.com/legal/privacy-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline"
              >
                https://vercel.com/legal/privacy-policy
              </Link>
              . Categoría de uso: infraestructura esencial. Finalidad
              publicitaria: no aplica.
            </P>
            <P>
              <strong>
                D) GOOGLE ANALYTICS 4 (Google LLC —{" "}
                <code>googletagmanager.com/gtag/js</code>):
              </strong>{" "}
              servicio de analítica web activado únicamente tras consentimiento
              explícito en la categoría de analítica y experiencia.{" "}
              <strong>Finalidad:</strong> recopilar estadísticas agregadas de
              tráfico, rutas visitadas y rendimiento técnico con dirección IP
              anonimizada (<code>anonymize_ip: true</code>).{" "}
              <strong>Base legal:</strong> consentimiento explícito previo del
              Usuario. <strong>Datos/cookies principales:</strong>{" "}
              <code>_ga</code>, <code>_ga_*</code> e identificadores pseudónimos
              de sesión. <strong>Política de privacidad:</strong>{" "}
              <Link
                href="https://policies.google.com/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline"
              >
                https://policies.google.com/privacy
              </Link>
              . <strong>Cómo desactivarlo o revocarlo:</strong> desmarque
              &quot;Analítica y experiencia&quot; o pulse &quot;Solo
              esenciales&quot; en el panel de preferencias de esta página o de{" "}
              <code>/legal/privacidad</code> (lo que limpia cookies/scripts en
              la sesión activa), o utilice la configuración de su navegador /
              complemento de inhabilitación de Google Analytics.
            </P>
            <P>
              <strong>
                E) GOOGLE MERCHANT / STORE QUALITY WIDGET (Google LLC —{" "}
                <code>merchantwidget.js</code>, Merchant ID{" "}
                <code>5773588467</code>):
              </strong>{" "}
              módulo opcional activado únicamente tras consentimiento explícito
              en la categoría de analítica y experiencia.{" "}
              <strong>Finalidad:</strong> mostrar la insignia de calidad de
              tienda y reputación comercial de Confecciones Liss.{" "}
              <strong>Base legal:</strong> consentimiento explícito previo del
              Usuario. <strong>Datos principales:</strong> identificador de
              comercio (<code>5773588467</code>) y parámetros técnicos de carga
              del widget. <strong>Política de privacidad:</strong>{" "}
              <Link
                href="https://policies.google.com/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline"
              >
                https://policies.google.com/privacy
              </Link>
              . <strong>Cómo desactivarlo o revocarlo:</strong> revoque el
              consentimiento de analítica y experiencia desde el panel de
              preferencias (con limpieza inmediata del módulo en sesión) o
              bloquee scripts de terceros en su navegador.
            </P>
            <P>
              <strong>
                F) GOOGLE CUSTOMER REVIEWS OPT-IN (Google LLC —{" "}
                <code>apis.google.com/js/platform.js</code>):
              </strong>{" "}
              módulo opcional cargado exclusivamente en la página{" "}
              <code>/confirmacion-pedido</code> cuando el Usuario ha otorgado
              consentimiento explícito en la categoría de analítica y
              experiencia. <strong>Finalidad:</strong> presentar una invitación
              opcional de encuesta post-compra sobre la satisfacción con el
              pedido. <strong>Base legal:</strong> consentimiento explícito
              previo del Usuario. <strong>Datos tratados:</strong>{" "}
              <code>order_id</code>, <code>email</code>, código de país y fecha
              estimada de entrega. <strong>Política de privacidad:</strong>{" "}
              <Link
                href="https://policies.google.com/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline"
              >
                https://policies.google.com/privacy
              </Link>
              . <strong>Cómo desactivarlo o revocarlo:</strong> desactive
              &quot;Analítica y experiencia&quot; en el panel de preferencias
              antes o después de completar su pedido, o rechace el cuadro de
              invitación mostrado en pantalla.
            </P>
            <P>
              <strong>
                G) META PIXEL (Meta Platforms, Inc. —{" "}
                <code>connect.facebook.net</code>):
              </strong>{" "}
              herramienta de medición activada únicamente tras consentimiento
              explícito en la categoría de marketing y medición de conversiones.{" "}
              <strong>Finalidad:</strong> medir conversiones y eventos
              publicitarios estándar (<code>PageView</code>) vinculados a
              campañas de difusión del Taller. <strong>Base legal:</strong>{" "}
              consentimiento explícito previo del Usuario.{" "}
              <strong>Datos/cookies principales:</strong> <code>_fbp</code>,{" "}
              <code>_fbc</code>, eventos de navegación y metadatos técnicos del
              navegador. <strong>Política de privacidad:</strong>{" "}
              <Link
                href="https://www.facebook.com/privacy/policy/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline"
              >
                https://www.facebook.com/privacy/policy/
              </Link>
              . <strong>Cómo desactivarlo o revocarlo:</strong> desmarque
              &quot;Marketing&quot; o pulse &quot;Solo esenciales&quot; en el
              panel de preferencias de esta página o de{" "}
              <code>/legal/privacidad</code> (ejecutando limpieza de cookies y
              scripts en la sesión), ajuste sus preferencias de anuncios en Meta
              o elimine las cookies desde su navegador.
            </P>
          </div>
          <P>
            5.2 El Taller selecciona sus proveedores tecnológicos evaluando,
            entre otros criterios, las garantías que ofrecen en materia de
            protección de datos y privacidad. Sin embargo, el Taller no asume
            responsabilidad por el tratamiento de datos que dichos terceros
            realicen en sus propias infraestructuras conforme a sus propias
            políticas, más allá del rol del Taller como responsable del
            tratamiento de los datos que gestiona directamente a través de la
            Plataforma.
          </P>
          <P>
            5.3 El Usuario que tenga dudas o inquietudes sobre el tratamiento de
            sus datos por parte de los proveedores terceros mencionados en este
            artículo puede dirigirse directamente a dichos proveedores a través
            de los canales indicados en sus respectivas políticas de privacidad.
          </P>
        </Section>
        <Hr />

        <Section
          n={6}
          title="Base jurídica del uso de cookies y tecnologías de almacenamiento"
        >
          <P>
            6.1 La base jurídica que fundamenta el uso de las tecnologías
            estrictamente necesarias y funcionales (Categoría 1 del Artículo 3,
            incluidos carrito, favoritos, tema visual y el registro{" "}
            <code>__liss_cookie_consent__</code>) es el interés legítimo del
            Taller y la necesidad técnica indispensable para prestar las
            funcionalidades solicitadas por el Usuario.
          </P>
          <P>
            6.2 Por el contrario, todas las tecnologías de la{" "}
            <strong>Categoría 2 (Analítica y experiencia de compra)</strong>{" "}
            —Google Analytics 4, Google Merchant / Store Quality Widget y Google
            Customer Reviews Opt-In— y de la{" "}
            <strong>Categoría 3 (Marketing y medición de conversiones)</strong>{" "}
            —Meta Pixel— tienen como única base jurídica el{" "}
            <strong>
              consentimiento explícito, previo, libre y granular del Usuario
            </strong>
            . En ausencia de una acción afirmativa del Usuario, estas
            tecnologías no se cargan ni procesan dato alguno.
          </P>
          <P>
            6.3 El token de sesión descrito en el Artículo 3, literal E, se
            genera exclusivamente como consecuencia de una acción activa y
            voluntaria del Usuario (iniciar sesión mediante Google OAuth), por
            lo que su base jurídica es la ejecución de dicha solicitud y su
            consentimiento expreso al autenticarse.
          </P>
          <P>
            6.4 El Usuario puede revocar su consentimiento respecto a las
            Categorías 2 y 3 en cualquier momento desde el panel de preferencias
            disponible en esta misma página y en{" "}
            <Link
              href="/legal/privacidad"
              className="text-blue-600 hover:underline"
            >
              /legal/privacidad
            </Link>
            , con efecto inmediato sobre la sesión y futuras visitas.
          </P>
        </Section>
        <Hr />

        <Section
          n={7}
          title="Gestión de preferencias, revocación de consentimiento y eliminación de datos locales"
        >
          <P>
            7.1 El Usuario puede en todo momento otorgar, ajustar o revocar su
            consentimiento de cookies no esenciales, así como limitar o eliminar
            los datos almacenados en su dispositivo, mediante los siguientes
            mecanismos:
          </P>
          <div style={{ paddingLeft: "1.5rem" }}>
            <P>
              <strong>
                A) PANEL INTERACTIVO DE PREFERENCIAS DE COOKIES (ACCIÓN
                INMEDIATA):
              </strong>{" "}
              tanto al inicio de esta Política como en el Artículo 9 de la{" "}
              <Link
                href="/legal/privacidad"
                className="text-blue-600 hover:underline"
              >
                Política de Privacidad
              </Link>
              , se encuentra disponible el panel interactivo de preferencias. Al
              desactivar una categoría o seleccionar &quot;Solo
              esenciales&quot;, la Plataforma actualiza inmediatamente{" "}
              <code>__liss_cookie_consent__</code>, bloquea futuras cargas de
              los scripts revocados y ejecuta la limpieza de las cookies y
              scripts no esenciales activos en la sesión.
            </P>
            <P>
              <strong>
                B) ELIMINACIÓN DE COOKIES Y LOCALSTORAGE DESDE EL NAVEGADOR:
              </strong>{" "}
              el Usuario puede eliminar todas las cookies (<code>_ga</code>,{" "}
              <code>_ga_*</code>, <code>_fbp</code>, <code>_fbc</code>, entre
              otras) y los datos de <code>localStorage</code> accediendo a la
              configuración de privacidad de su navegador o a las herramientas
              de desarrollo (F12 / Ctrl+Shift+I → Aplicación → Almacenamiento
              local / Cookies para el dominio{" "}
              <Link
                href="https://www.confeccionesliss.com/"
                className="text-blue-600 hover:underline"
              >
                https://www.confeccionesliss.com/
              </Link>
              ). Esta limpieza restablecerá también las preferencias locales y
              hará reaparecer el banner de consentimiento en la siguiente
              visita.
            </P>
            <P>
              <strong>C) CIERRE DE SESIÓN Y REVOCACIÓN DEL TOKEN:</strong> el
              Usuario puede revocar el token de sesión activo cerrando sesión en
              la Plataforma desde su perfil, invalidando el token de Supabase y
              eliminando los datos locales de autenticación.
            </P>
            <P>
              <strong>D) REVOCACIÓN DEL ACCESO DE GOOGLE OAUTH:</strong> el
              Usuario puede revocar el acceso de Google OAuth desde{" "}
              <Link
                href="https://myaccount.google.com/permissions"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline"
              >
                https://myaccount.google.com/permissions
              </Link>{" "}
              eliminando a Confecciones Liss.
            </P>
            <P>
              <strong>E) NAVEGACIÓN EN MODO INCÓGNITO O PRIVADO:</strong> el
              Usuario puede navegar en modo privado para que las cookies y
              almacenamientos locales se eliminen automáticamente al cerrar la
              ventana, teniendo en cuenta que ello impide conservar el carrito y
              favoritos no sincronizados entre sesiones.
            </P>
          </div>
          <P>
            7.2 El Taller no asume responsabilidad por pérdida de datos del
            carrito, favoritos o preferencias visuales derivada de limpiezas
            manuales ejecutadas por el Usuario, configuraciones restrictivas del
            navegador o navegación en modo incógnito.
          </P>
        </Section>
        <Hr />

        <Section
          n={8}
          title="Banner de consentimiento de cookies en la Plataforma"
        >
          <P>
            8.1 En su primera visita (o cuando no exista una decisión válida
            almacenada en <code>__liss_cookie_consent__</code>), la Plataforma
            presenta un banner de consentimiento de cookies con bloqueo previo
            efectivo. Mientras el Usuario no elija una opción, no se ejecuta
            ningún script ni cookie de analítica, experiencia de compra opcional
            ni marketing.
          </P>
          <P>
            8.2 El banner ofrece al Usuario tres acciones claras y simétricas:
          </P>
          <Ul
            items={[
              '"Solo esenciales": rechaza todas las categorías no esenciales (analítica/experiencia y marketing) y mantiene activos únicamente los mecanismos estrictamente funcionales.',
              '"Configurar": abre los controles granulares por categoría para activar o desactivar de forma independiente "Analítica y experiencia" y "Marketing y medición de conversiones".',
              '"Aceptar todo": otorga consentimiento explícito para habilitar ambas categorías opcionales (Google Analytics 4, Google Merchant / Store Quality Widget, Google Customer Reviews Opt-In y Meta Pixel).',
            ]}
          />
          <P>
            8.3 La decisión del Usuario se registra localmente en la clave{" "}
            <code>__liss_cookie_consent__</code>. Ignorar o cerrar el sitio sin
            aceptar mantiene bloqueadas todas las tecnologías no esenciales.
          </P>
          <P>
            8.4 El Usuario conserva en todo momento el derecho de revocar o
            modificar la decisión registrada en el banner mediante el panel
            interactivo disponible en{" "}
            <Link
              href="/legal/cookies"
              className="text-blue-600 hover:underline"
            >
              /legal/cookies
            </Link>{" "}
            y en{" "}
            <Link
              href="/legal/privacidad"
              className="text-blue-600 hover:underline"
            >
              /legal/privacidad
            </Link>
            .
          </P>
        </Section>
        <Hr />

        <Section n={9} title="Exención de responsabilidad del Taller">
          <P>
            9.1 En la máxima medida permitida por la legislación de la República
            de El Salvador, Confecciones Liss queda expresamente eximido de toda
            responsabilidad civil, comercial o de cualquier otra naturaleza,
            derivada de los siguientes supuestos, sin que esta enumeración sea
            limitativa:
          </P>
          <div style={{ paddingLeft: "1.5rem" }}>
            <P>
              a) El procesamiento autónomo de datos realizado por los
              proveedores terceros descritos en el Artículo 5 (Supabase, Google
              y Vercel en operación esencial, así como Google Analytics 4,
              Google Merchant / Store Quality Widget, Google Customer Reviews
              Opt-In y Meta Platforms únicamente cuando hayan sido autorizados
              previamente por el Usuario), conforme a sus propias políticas de
              privacidad y fuera del control directo del Taller.
            </P>
            <P>
              b) La pérdida de datos del carrito, favoritos, preferencias u otra
              información almacenada en localStorage, derivada de la limpieza
              manual del localStorage por parte del Usuario, del uso del modo
              incógnito o privado del navegador, de la configuración de
              privacidad del navegador del Usuario, o de la expiración
              automática de los datos conforme a los plazos establecidos por la
              Plataforma.
            </P>
            <P>
              c) Incompatibilidades entre la Plataforma y determinados
              navegadores, versiones de navegador, sistemas operativos,
              extensiones de privacidad, bloqueadores de scripts o
              configuraciones de seguridad que impidan el correcto
              almacenamiento o recuperación de datos en el localStorage,
              afectando el funcionamiento de las funcionalidades dependientes de
              dicho almacenamiento.
            </P>
            <P>
              d) El uso de extensiones de bloqueo de cookies o de almacenamiento
              local por parte del Usuario, y las consecuencias funcionales que
              dicho bloqueo pueda tener sobre la experiencia de uso de la
              Plataforma, incluyendo la imposibilidad de usar el carrito de
              compras, la lista de favoritos o la persistencia de la preferencia
              visual.
            </P>
            <P>
              e) Interrupciones, caídas o fallos técnicos en los servicios de
              Supabase, Google, Vercel o Meta Platforms que impidan
              temporalmente el acceso a la Plataforma o el funcionamiento de sus
              módulos, dado que dichos servicios dependen de infraestructuras
              externas sobre las que el Taller no tiene control.
            </P>
            <P>
              f) La pérdida o el acceso no autorizado a datos almacenados en el
              dispositivo del Usuario como consecuencia de vulnerabilidades de
              seguridad en el propio dispositivo, navegador o sistema operativo
              del Usuario, situaciones que son ajenas al ámbito de control del
              Taller.
            </P>
            <P>
              g) Datos o cookies residuales que permanezcan en la memoria caché
              del navegador o en sesiones externas de terceros cuando el Usuario
              haya interactuado con dichos terceros fuera de la Plataforma, sin
              perjuicio de la limpieza inmediata de cookies y scripts ejecutada
              por el Taller al revocar el consentimiento desde el panel de
              preferencias.
            </P>
          </div>
        </Section>
        <Hr />

        <Section n={10} title="Relación con otras políticas del Taller">
          <P>
            10.1 La presente Política forma parte integral del marco jurídico y
            comercial de Confecciones Liss y debe interpretarse de forma
            complementaria y consistente con las demás políticas del Taller, en
            particular:
          </P>
          <div
            style={{
              paddingLeft: "1.5rem",
              display: "flex",
              flexDirection: "column",
              gap: "0.4rem",
              marginBottom: "0.75rem",
            }}
          >
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <span>—</span>
              <div>
                <strong>Política de Privacidad:</strong>{" "}
                <Link
                  href="/legal/privacidad"
                  className="text-blue-600 hover:underline"
                >
                  https://www.confeccionesliss.com/legal/privacidad
                </Link>
              </div>
            </div>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <span>—</span>
              <div>
                <strong>Términos y Condiciones de Uso:</strong>{" "}
                <Link
                  href="/legal/terminos"
                  className="text-blue-600 hover:underline"
                >
                  https://www.confeccionesliss.com/legal/terminos
                </Link>
              </div>
            </div>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <span>—</span>
              <div>
                <strong>Política de Deberes del Usuario:</strong>{" "}
                <Link
                  href="/legal/deberes"
                  className="text-blue-600 hover:underline"
                >
                  https://www.confeccionesliss.com/legal/deberes
                </Link>
              </div>
            </div>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <span>—</span>
              <div>
                <strong>Política de Derechos del Usuario:</strong>{" "}
                <Link
                  href="/legal/derechos"
                  className="text-blue-600 hover:underline"
                >
                  https://www.confeccionesliss.com/legal/derechos
                </Link>
              </div>
            </div>
          </div>
          <P>
            10.2 En caso de aparente conflicto entre la presente Política y la
            Política de Privacidad del Taller respecto a los supuestos regulados
            en este documento —concretamente, el uso de tecnologías de
            almacenamiento local—, prevalecerán las disposiciones de la presente
            Política como instrumento específico en la materia.
          </P>
        </Section>
        <Hr />

        <Section n={11} title="Canales oficiales de comunicación">
          <P>
            11.1 Toda consulta, duda o reclamación relacionada con la presente
            Política, incluyendo solicitudes de información sobre los datos
            almacenados en el dispositivo del Usuario o sobre el ejercicio de
            revocación de consentimiento, podrá realizarse a través del correo
            oficial{" "}
            <a
              href="mailto:soporte@confeccionesliss.com"
              className="text-blue-600 hover:underline"
            >
              soporte@confeccionesliss.com
            </a>{" "}
            o de los canales oficiales disponibles en:{" "}
            <Link href="/links" className="text-blue-600 hover:underline">
              https://www.confeccionesliss.com/links
            </Link>
            . La dirección <strong>notificaciones@confeccionesliss.com</strong>{" "}
            se utiliza exclusivamente para envíos automáticos (no-reply) y no
            admite respuestas; toda consulta debe dirigirse a{" "}
            <a
              href="mailto:soporte@confeccionesliss.com"
              className="text-blue-600 hover:underline"
            >
              soporte@confeccionesliss.com
            </a>
            .
          </P>
          <P>
            11.2 El Taller no reconocerá consultas ni reclamaciones realizadas a
            través de canales no oficiales, personas no autorizadas ni medios
            distintos a los establecidos en el numeral anterior.
          </P>
        </Section>
        <Hr />

        <Section n={12} title="Modificaciones a la Política">
          <P>
            12.1 Confecciones Liss se reserva el derecho de modificar,
            actualizar o ampliar la presente Política en cualquier momento,
            publicando la versión actualizada en:{" "}
            <Link
              href="/legal/cookies"
              className="text-blue-600 hover:underline"
            >
              https://www.confeccionesliss.com/legal/cookies
            </Link>
          </P>
          <P>
            12.2 Las modificaciones informativas entrarán en vigencia desde su
            publicación. Sin embargo, si una actualización incorporara nuevas
            categorías o proveedores de cookies o rastreo no esenciales, su
            activación requerirá siempre un nuevo consentimiento explícito y
            previo del Usuario; la mera navegación posterior no constituirá en
            ningún caso aceptación tácita de tecnologías opcionales no
            autorizadas.
          </P>
          <P>
            12.3 El Taller realizará esfuerzos razonables por comunicar cambios
            significativos mediante un aviso visible en la Plataforma durante un
            período prudencial tras la actualización.
          </P>
        </Section>
        <Hr />

        <Section n={13} title="Divisibilidad">
          <P>
            13.1 Si alguna disposición de la presente Política fuera declarada
            inválida, ilegal o inaplicable por un tribunal competente de la
            República de El Salvador, las restantes disposiciones continuarán en
            plena vigencia y efecto, sin que la invalidez parcial afecte la
            validez del conjunto del documento.
          </P>
          <P>
            13.2 En tal caso, la disposición declarada inválida será
            interpretada o sustituida, en la medida de lo posible, por una
            disposición válida que se aproxime al máximo a la intención original
            de la disposición invalidada.
          </P>
        </Section>
        <Hr />

        <Section n={14} title="Jurisdicción aplicable">
          <P>
            14.1 La presente Política se rige e interpreta de conformidad con
            las leyes vigentes de la República de El Salvador. Toda controversia
            que surja de su aplicación, interpretación o incumplimiento se
            someterá a la jurisdicción exclusiva de los tribunales competentes
            del departamento de San Miguel, República de El Salvador.
          </P>
          <P>
            14.2 La legislación salvadoreña vigente es la única aplicable a la
            presente Política, con exclusión de cualquier normativa extranjera,
            salvo los compromisos contractuales que el Taller mantenga con sus
            proveedores tecnológicos terceros conforme a los términos de dichos
            proveedores.
          </P>
        </Section>

        <LegalFootnote>
          <div style={{ fontWeight: "700", marginBottom: "0.5rem" }}>
            CONFECCIONES LISS — CONTACTO OFICIAL
          </div>
          <div style={{ marginBottom: "0.5rem" }}>
            Toda gestión exclusivamente a través de:{" "}
            <Link href="/links" className="text-blue-600 hover:underline">
              https://www.confeccionesliss.com/links
            </Link>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "auto 1fr",
              gap: "0.25rem 1rem",
              marginBottom: "0.5rem",
            }}
          >
            <span style={{ fontWeight: "600" }}>Política de Privacidad:</span>
            <Link
              href="/legal/privacidad"
              className="text-blue-600 hover:underline"
            >
              https://www.confeccionesliss.com/legal/privacidad
            </Link>

            <span style={{ fontWeight: "600" }}>Términos y Condiciones:</span>
            <Link
              href="/legal/terminos"
              className="text-blue-600 hover:underline"
            >
              https://www.confeccionesliss.com/legal/terminos
            </Link>

            <span style={{ fontWeight: "600" }}>Política de Cookies:</span>
            <Link
              href="/legal/cookies"
              className="text-blue-600 hover:underline"
            >
              https://www.confeccionesliss.com/legal/cookies
            </Link>

            <span style={{ fontWeight: "600" }}>Política de Deberes:</span>
            <Link
              href="/legal/deberes"
              className="text-blue-600 hover:underline"
            >
              https://www.confeccionesliss.com/legal/deberes
            </Link>

            <span style={{ fontWeight: "600" }}>Política de Derechos:</span>
            <Link
              href="/legal/derechos"
              className="text-blue-600 hover:underline"
            >
              https://www.confeccionesliss.com/legal/derechos
            </Link>
          </div>
          <div
            style={{
              fontSize: "0.8rem",
              marginTop: "0.5rem",
              lineHeight: "1.4",
            }}
          >
            <strong>Dirección:</strong> Barrio La Merced, 5ª Calle Poniente y 1ª
            Avenida Sur, Casa #402, San Miguel, El Salvador.
            <br />
            <strong>Horario:</strong> Lunes a Viernes, 8:00 a.m. – 5:00 p.m. ·
            Sábados, 8:00 a.m. – 12:00 p.m.
            <br />
            <strong>Correo de soporte y privacidad:</strong>{" "}
            <a
              href="mailto:soporte@confeccionesliss.com"
              className="text-blue-600 hover:underline"
            >
              soporte@confeccionesliss.com
            </a>{" "}
            · <strong>Notificaciones (no-reply):</strong>{" "}
            notificaciones@confeccionesliss.com (canal oficial solo de envío, no
            admite respuestas; redirigir cualquier consulta a
            soporte@confeccionesliss.com).
            <br />
            <strong>Encargado de Comunicaciones:</strong> Carlos José Molina
            Villacorta
            <br />
            <strong>Vigente desde su publicación — Versión:</strong> Julio 2026
          </div>
        </LegalFootnote>
      </LegalArticleReader>
    </>
  );
}
