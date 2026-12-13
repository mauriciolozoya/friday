# F.R.I.D.A.Y. — Plan de asistente personal

## Dirección confirmada
F.R.I.D.A.Y. será un asistente privado para un solo propietario, inspirado en J.A.R.V.I.S. y F.R.I.D.A.Y. No será un SaaS público.

- Un asistente central coordina modelos, herramientas y servicios.
- Puede investigar, analizar, planificar y preparar tareas sin pedir permiso en cada paso.
- Requiere aprobación explícita antes de enviar mensajes, comprar, pagar, publicar, modificar archivos/configuraciones importantes o conceder acceso.
- Memoria persistente con curación automática, revisión, corrección y borrado por el propietario. No guardar credenciales ni categorías sensibles automáticamente.
- Voz femenina como objetivo de identidad, español mexicano primero e inglés disponible.
- Uso principal desde iPhone. Presupuesto inicial: $0.
- Sin registro público, multiusuario SaaS ni publicación pública.

## Límites reales de plataforma
- Una PWA no puede garantizar escucha de palabra de activación en segundo plano en iOS. Safari puede suspender ejecución y micrófono al bloquear o enviar la app al fondo.
- La implementación inicial ofrece escucha iniciada por el usuario, mientras la página está visible, si el navegador soporta Web Speech Recognition.
- La voz disponible depende de las voces instaladas en iOS/navegador. El código prioriza voces españolas que parezcan femeninas por nombre, pero no puede garantizar género ni una voz exacta.
- El reconocimiento puede depender de servicios de voz del navegador/dispositivo. Se requiere permiso explícito del micrófono.
- Una escucha fiable en segundo plano requiere evaluar una app nativa y las APIs permitidas por iOS.
- No hay proveedor de IA configurado todavía. Los planes de chat gratis no implican API gratis. No se habilitará facturación ni fallback de pago.

## Arquitectura objetivo
1. Interfaz PWA privada e instalable.
2. Orquestador central: interpreta intención, crea plan, selecciona modelos/herramientas y sintetiza una respuesta.
3. Adaptadores de GPT, Gemini, Claude, Perplexity y DeepSeek del lado servidor. Solo proveedores con acceso $0 verificado y habilitación explícita.
4. Memoria estructurada: categoría, origen, fecha, confianza, sensibilidad, estado de revisión y controles del propietario.
5. Gestor de permisos: clasifica acciones como lectura, reversibles o trascendentes; aprobación clara para acciones trascendentes y registro de resultado.
6. Herramientas externas añadidas una por una, con mínimo privilegio y revocación.
7. Voz en primer plano primero; solución nativa para wake word después.
8. Investigación con fuentes, citas y distinción entre hechos, inferencias y desconocido.

## Base existente verificada
- Repositorio mauriciolozoya/friday; rama de desarrollo friday-foundation; PR borrador #1 sin fusionar.
- Supabase FRIDAY está ACTIVE_HEALTHY.
- Auth, conversaciones/mensajes, RLS de propietario y Edge Function friday-chat v7 ya existen.
- La función valida JWT y propiedad de conversación, limita entradas/historial/salida y 10 solicitudes por usuario cada 10 minutos.
- La revisión actual de Supabase no devolvió alertas de nivel warning.
- No hay credenciales de proveedor IA configuradas.
- No existen aún memoria personal estructurada, orquestador multi-IA, gestor de aprobaciones ni integraciones de acciones externas.

## Fases
### 1. Base personal
- Mantener acceso de un propietario; retirar supuestos de SaaS.
- Voz con inicio/parada explícitos y respuestas habladas.
- Esquema de memoria, CRUD privado y después curación automática probada.
- Revisión de seguridad, respaldo/exportación y recuperación de cuenta.

### 2. Inteligencia central
- Contrato de adaptadores, registro de disponibilidad/costo, enrutamiento y roles especializados acotados.
- Evidencia, citas, crítica/verificación y resolución de contradicciones.
- Límites duros, cuotas, timeouts y reporte de uso.

### 3. Herramientas con permisos
- Gestor de aprobación y bitácora.
- Calendario, correo, archivos y recordatorios solo con autorización explícita.
- Acceso de solo lectura antes de permisos de escritura.

### 4. Voz nativa
- Evaluar app iOS nativa para palabra de activación y funcionamiento en segundo plano.
- No prometer esa capacidad desde la PWA.

## Salvaguardas
- Presupuesto $0 salvo aprobación separada de un costo concreto.
- Nunca exponer claves, contraseñas, service-role ni tokens en chat o frontend.
- Nunca ejecutar acciones externas trascendentes sin aprobación explícita.
- No fusionar a main, publicar ni cambiar producción sin autorización separada.
- Informar por separado qué está implementado, desplegado, probado y publicado.
