# Atiende: panel web

Atiende es un asistente de WhatsApp para negocios de servicios, como clínicas, veterinarias, centros de estética o talleres. Responde con la información del negocio, agenda citas con disponibilidad real y pasa la conversación a una persona cuando hace falta.

Este repositorio es el **panel web**: desde aquí el negocio supervisa al asistente, atiende a sus clientes, maneja la agenda y configura todo sin escribir código. La API y el asistente están en el [repositorio del backend](https://github.com/7Steng7/Asistente-y-agenda-por-whatsapp-Backend.).

> Las imágenes muestran un negocio ficticio, "Clínica Dental Ejemplo", con datos de prueba.

![Conversaciones en tiempo real](docs/screenshots/conversaciones.png)

## Qué puede hacer el negocio

### Atender conversaciones en tiempo real

Las conversaciones de WhatsApp llegan al instante. Cada respuesta del asistente muestra de dónde sacó la información o si no la encontró. Cuando el asistente pasa una conversación a una persona, alguien del equipo la toma, responde y luego la devuelve al asistente. Al lado está la ficha del cliente: próxima cita, historial y consentimiento de datos.

### Manejar la agenda

Vista semanal con las citas, quién las agendó (el asistente o una persona) y acciones para moverlas o cancelarlas. Las citas nuevas se agendan desde la conversación del cliente, con los horarios libres según el servicio y el horario del negocio.

![Agenda semanal](docs/screenshots/citas.png)

### Probar el asistente antes de conectar WhatsApp

El simulador funciona igual que un chat de WhatsApp. Junto a cada respuesta muestra qué hizo el asistente: las fuentes que consultó, las herramientas que usó, el modelo, los tokens y el costo.

![Simulador con la traza del asistente](docs/screenshots/simulador.png)

### Configurar el negocio y enseñarle al asistente

- Servicios con duración y precio, horario por día y reglas para agendar.
- Preguntas frecuentes, y las preguntas que el asistente no supo responder, listas para convertirlas en nuevas respuestas.
- Base de conocimiento: se pegan textos (políticas, cuidados, preguntas comunes) y el asistente responde a partir de ellos.

| Configuración | Base de conocimiento |
| --- | --- |
| ![Configuración del negocio](docs/screenshots/configuracion.png) | ![Base de conocimiento](docs/screenshots/conocimiento.png) |

### Controlar el equipo y el gasto

- Invitaciones por enlace y dos roles: el dueño ve y cambia todo, la recepción atiende sin tocar la configuración.
- Gasto de IA del mes frente al presupuesto, con aviso al 80 %. Al llegar al 100 %, el asistente pasa las conversaciones al equipo en lugar de seguir gastando.

| Equipo | Consumo de IA |
| --- | --- |
| ![Equipo y permisos](docs/screenshots/equipo.png) | ![Consumo de IA](docs/screenshots/consumo.png) |

### Desde el celular

Todas las pantallas se adaptan al celular, para atender desde cualquier lugar.

<img src="docs/screenshots/movil-conversacion.png" alt="Conversación en el celular" width="320">

## Tecnología

- **React 19 y TypeScript**, compilado con Vite y con estilos en Tailwind CSS 4.
- **TanStack Query** para los datos del servidor y **WebSockets** para las actualizaciones en tiempo real, con reconexión y resincronización al volver.
- **React Router 7** con rutas protegidas por rol.
- **MSW** para la demo sin backend: una API simulada con el mismo contrato que la real, que no entra en la versión conectada.

## Calidad y seguridad

- 52 pruebas unitarias y de componentes con Vitest y Testing Library.
- Pruebas de punta a punta con Playwright, en escritorio y celular, que recorren todas las pantallas y verifican que no haya errores ni desbordes.
- TypeScript estricto y ESLint.
- La sesión vive en una cookie `HttpOnly` que ningún script de la página puede leer. Los mensajes de los clientes siempre se muestran como texto plano, nunca como HTML.
- Los errores de la API se muestran en español, marcando el campo que hay que corregir.

## Correrlo en local

Requiere Node 22.12 o superior.

```bash
npm install
cp .env.example .env.local
npm run dev
```

El panel queda en http://localhost:5173.

La variable `VITE_DEMO` elige la versión, también al compilar con `npm run build`:

- **Demo, sin backend:** `VITE_DEMO=true`. Los datos de acceso ya vienen puestos; para ver el panel de la recepción, entra con `recepcion@ejemplo.com`. Los cambios se borran al recargar la página.
- **Con el backend:** `VITE_DEMO=false`. Levanta la API en el puerto 8000; Vite le pasa las peticiones de `/api`.

| Comando | Qué hace |
| --- | --- |
| `npm test` | Pruebas unitarias |
| `npm run test:e2e` | Pruebas de punta a punta (la primera vez: `npx playwright install chromium`) |
| `npm run lint` · `npm run typecheck` | Revisión de estilo y tipos |
| `npm run build` | Compilación de producción |

Las imágenes de este README se regeneran con `CAPTURE_SCREENSHOTS=1 npx playwright test readme-screenshots`.
