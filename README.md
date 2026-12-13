# Atiende: panel web

Atiende es un asistente de WhatsApp para negocios de servicios, como clínicas, veterinarias, centros de estética o talleres. Responde con la información del negocio, agenda citas y pasa la conversación a una persona cuando hace falta.

Este es el panel web desde el que el negocio supervisa al asistente y atiende a sus clientes.

## Qué permite

- Ver las conversaciones de WhatsApp en tiempo real, con filtros y búsqueda.
- Tomar una conversación, responder y devolverla al asistente.
- Saber de dónde sacó el asistente cada respuesta y cuándo no encontró una.
- Consultar la ficha de cada cliente: próxima cita, historial y consentimiento de datos.
- Ver, mover y cancelar citas, y agendar desde la conversación del cliente.
- Configurar el negocio: servicios, horarios, reglas para agendar y preguntas frecuentes.
- Alimentar la base de conocimiento y responder las preguntas que el asistente no supo contestar.
- Invitar al equipo y dar accesos distintos al dueño y a la recepción.
- Seguir el gasto de IA del mes frente al presupuesto.
- Probar el asistente en un simulador, sin conectar un número.
- Trabajar desde el computador o el celular.

Funciona contra la API del backend o, en desarrollo, con datos de ejemplo (`VITE_API_MOCKS=true`).

## Tecnología

Aplicación en React y TypeScript, compilada con Vite y con estilos en Tailwind CSS. TanStack Query maneja los datos del servidor y los WebSockets, las actualizaciones en tiempo real. Se prueba con Vitest, Testing Library y Playwright.

La sesión está diseñada para no guardar credenciales al alcance de otros scripts de la página, y los mensajes de los clientes se muestran siempre como texto plano.
