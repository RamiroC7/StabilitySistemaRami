# Requirements: Stability Wrapped 2026

**Status:** Approved (2026-12-05, con las decisiones de "Decisiones tomadas")
**Last updated:** 2026-12-05

## Decisiones tomadas (2026-12-05)

| Tema | Decisión |
|---|---|
| Año anterior | La app salió en marzo 2026: **no hay ninguna comparación contra otro año** en ninguna slide (se quita el "+38 que en 2025" del diseño de la slide 02). |
| Duración de sesiones | Las sesiones con duración **vacía o fuera de rango** (menos de 10 min o más de 240 min) cuentan como **60 min** (el promedio). Se suman junto con las válidas y se muestra **un solo dato** de horas totales y minutos por sesión. |
| Repeticiones | `actual_reps` se convierte de texto a número (ver US-2). |
| Slides variables | Ánimo (11) y Horario (06) tienen versiones distintas que se eligen **por alumno** según su dato. |
| Poca actividad | Los alumnos con pocas sesiones **sí reciben Wrapped** (con el mínimo de 8): se les ocultan las slides sin datos suficientes y el cierre los desafía a superarse en 2027. |
| Compartir | Igual que el flujo de Spotify Wrapped (ver US-5). |
| Disponibilidad | Del **lunes 7/12/2026 al domingo 20/12/2026** (2 semanas). |
| Fecha de corte | Datos hasta el **5/12/2026** inclusive. |
| Mínimo | **8 sesiones** en el período. |
| Archivados | Quedan afuera. |
| Vista previa del coach | Sí: el coach ve el Wrapped de cualquier alumno desde su perfil, también antes del 7/12. |
| Control previo | Antes de habilitarlo se renderiza el Wrapped real de **cada** alumno habilitado y se revisa que ninguna slide se rompa (ver US-8). |

## Summary

Un resumen anual animado, estilo "Spotify Wrapped", que cada alumno ve automáticamente la próxima vez que entra a Stability: 13 slides con sus propios datos del año (entrenamientos, tiempo, racha, horario, ejercicios, progreso, récords, esfuerzo, ánimo, personalidad) y una tarjeta final pensada para subir a historias de Instagram/WhatsApp.

Diseño visual aprobado: canvas "Stability Wrapped — 5 direcciones de diseño", página **Wrapped final — 1B** (estilo Póster Impacto, 13 slides).

## Goals

- Que cada alumno activo vea **su** Wrapped, con datos reales y correctos, sin tener que buscarlo.
- Que se sienta como el de Spotify: pantalla completa, avance tipo historias, animaciones en todas las slides.
- Que compartirlo sea tan fácil que el alumno lo suba a su historia (difusión orgánica de la marca).
- Que **nunca se rompa** con datos reales: nombres largos, números raros, datos faltantes o alumnos con poca actividad.
- Cero impacto en la carga inicial de la app para quien no esté viendo el Wrapped.

## Non-goals

- Slides de **Planes** y **Comunidad** (descartadas en el diseño).
- Comparaciones contra otros alumnos ("top X%"): fuera de esta versión.
- Comparación contra 2025 (no hay datos: el registro arranca en marzo 2026).
- Wrapped para coaches o métricas del gimnasio.
- Edición de las slides por parte del coach o del alumno.
- Subir la imagen a un servidor o generar links públicos: la imagen se genera en el teléfono y se comparte desde ahí.
- Notificaciones push o mails avisando que el Wrapped está disponible.

## Hallazgos sobre los datos reales (relevados 2026-12-05, solo lectura)

Estos hallazgos condicionan varios criterios de aceptación de abajo.

| Dato | Lo que hay | Qué implica |
|---|---|---|
| Período con datos | `workout_completions` desde **2026-03-01**; `exercise_weight_logs` desde 2026-03-02 | El "año" real son ~9 meses. No hay 2025 para comparar. |
| Volumen | 1.602 sesiones, 2.072 registros de cargas, 41 alumnos con sesiones (27 perfiles activos) | Calcular en SQL es trivial en costo; no hace falta infraestructura extra. |
| Actividad por alumno | mín 1 · mediana 24 · máx 152 sesiones; **12 de 41 tienen menos de 10** | Hace falta un mínimo para mostrar el Wrapped y slides que se oculten si no hay datos. |
| `duration_minutes` | **36% nulo**; 132 sesiones < 10 min; 25 > 180 min; máximo **3.987 min** (timer olvidado) | Filtrar valores fuera de rango. Las horas totales no pueden sumar crudo. |
| `rpe`, `mood`, `initial_mood` | Sin nulos | Confiables. |
| `initial_mood = 'sad'` | Solo 64 en total; **20 de 41 alumnos nunca llegaron "triste"**; mediana 1 | La slide de ánimo necesita una variante para quien no tiene "bajones". |
| Horario | <9 h: 9% · 9–14 h: 27% · 14–19 h: 30% · 19 h+: 33% | "Madrugador" es minoría: el texto de la slide 6 tiene que salir del dato (madrugador / mediodía / tarde / noche). |
| `sets_detail.kg` | Número o `null` (3%); 0 a 195 kg; 67 con decimales; 11 en 0 | Ignorar `null` y `0`; formatear decimales con coma. |
| `sets_detail.actual_reps` | **Texto**; casi siempre dígitos, pero aparecen `""`, `"9.5"`, `"11.10"` | Parsear con cuidado; nunca mostrar `NaN`. |
| `target_reps` | Texto libre muy variado (`"8-10"`, `"RIR 2"`, `"MAX"`, `"30\""`, `"12 lado"`, …) | **No usarlo** para cálculos. |
| `exercise_name` | Texto libre de 7 a **51 caracteres** (ej. "Remo unilateral con mancuerna (posición de plancha)"); 25 nombres con paréntesis, `+`, `/`; 135 variantes que se reducen a 132 al normalizar mayúsculas/espacios | Normalizar para agrupar; el diseño tiene que aguantar nombres de 2 líneas largas. |
| `series_log` | Objeto `{ "<id_ejercicio>-<n_serie>": { done, kg, reps } }`, siempre presente | Sirve para contar series hechas (`done = true`). |
| Permisos (RLS) | Un alumno ya puede leer sus propias filas de `workout_completions`, `exercise_weight_logs`, `training_plan_assignments` y `profiles` | El cálculo puede correr con los permisos del alumno (sin `SECURITY DEFINER`). |

## User stories

### US-1: Aparece solo la próxima vez que entro

As a alumno, I want que el Wrapped aparezca solo al entrar a la app, so that no tenga que buscarlo.

**Acceptance criteria:**

- WHEN un alumno con Wrapped disponible y no visto abre la app (sesión iniciada, rol `student`) THE SYSTEM SHALL mostrar una pantalla de carga de marca ("Armando tu 2026…") y, cuando los datos estén listos, arrancar la slide 1 automáticamente.
- WHILE se cargan los datos THE SYSTEM SHALL mostrar una animación de carga de al menos 1,2 s y como máximo el tiempo real de la carga más 0,5 s, para que la transición no se sienta como un parpadeo.
- WHEN el alumno ve el Wrapped hasta la slide 13 o lo cierra THE SYSTEM SHALL recordarlo como visto y SHALL NOT volver a abrirlo solo en los siguientes ingresos (ni en otro dispositivo).
- WHILE el Wrapped esté disponible THE SYSTEM SHALL mostrar en el inicio del alumno un acceso para volver a verlo cuando quiera.
- IF la carga de datos falla o tarda más de 8 s THEN THE SYSTEM SHALL cerrar la pantalla de carga sin bloquear la app y SHALL mostrar el acceso en el inicio para reintentar.
- IF el alumno no tiene Wrapped (no cumple el mínimo de US-3) THEN THE SYSTEM SHALL NOT mostrar la pantalla de carga ni el acceso.
- THE SYSTEM SHALL abrir el Wrapped solo fuera de un entrenamiento en curso (nunca interrumpir `/entrenamiento/dia/...`).

### US-2: Mis datos, correctos y de una sola vez

As a alumno, I want que los números sean míos y estén bien calculados, so that confíe en lo que veo y quiera compartirlo.

**Acceptance criteria:**

- THE SYSTEM SHALL calcular todos los datos del Wrapped en la base (una sola llamada) y devolver un único objeto ya resumido, sin bajar tablas enteras al teléfono (regla R20).
- THE SYSTEM SHALL calcular solo con datos del alumno que está logueado; IF alguien intenta pedir el Wrapped de otro alumno THEN THE SYSTEM SHALL devolver vacío.
- THE SYSTEM SHALL usar la zona horaria `America/Argentina/Cordoba` para días, semanas, meses y horarios.
- THE SYSTEM SHALL tomar el período desde el lanzamiento de la app (1/3/2026) hasta la fecha de corte, 5/12/2026 inclusive.
- THE SYSTEM SHALL contar como 60 min toda sesión con duración vacía, menor a 10 min o mayor a 240 min, y sumar esas sesiones junto con las de duración válida para obtener un único total de horas y un único promedio de minutos por sesión.
- THE SYSTEM SHALL convertir `actual_reps` de texto a número así: quitar espacios; aceptar un entero (`"10"`); con decimal (`"9.5"`, `"11.10"`) tomar la parte entera; descartar vacíos, textos sin número y valores fuera de 1–100.
- THE SYSTEM SHALL ignorar cargas nulas o en 0 y considerar válidas solo cargas entre 0,5 y 400 kg.
- THE SYSTEM SHALL agrupar ejercicios por nombre normalizado (sin diferencias de mayúsculas ni espacios) y mostrar el nombre tal como lo escribió el coach en su versión más usada.
- THE SYSTEM SHALL mostrar los mismos números cada vez que el alumno vuelve a ver su Wrapped dentro de la ventana de disponibilidad (los datos quedan "congelados" en la fecha de corte).

### US-3: Las slides se adaptan a lo que hice

As a alumno con poca o mucha actividad, I want ver solo slides que tengan sentido para mí, so that ninguna aparezca vacía, en cero o con un dato que no me representa.

**Acceptance criteria:**

- IF el alumno tiene menos de 8 sesiones en el período o está archivado THEN THE SYSTEM SHALL NOT generarle Wrapped.
- THE SYSTEM SHALL mostrar cada slide solo si cumple su condición mínima:

| Slide | Se muestra si… | Si no… |
|---|---|---|
| 01 Intro | siempre | — |
| 02 Entrenamientos | siempre (chips: promedio por semana y semanas activas desde marzo; nunca comparación con otro año) | — |
| 03 Tiempo y volumen | siempre (las duraciones faltantes cuentan 60 min) | — |
| 04 Mes más fuerte | hay al menos 1 mes con ≥ 4 sesiones | se oculta |
| 05 Racha | racha ≥ 2 semanas | se oculta |
| 06 Horario | siempre | — |
| 07 Top ejercicios | ≥ 3 ejercicios con carga registrada | se muestran los que haya si son ≥ 1; con 0 se oculta |
| 08 Antes / después | hay un ejercicio con ≥ 2 registros y subida de carga | se oculta |
| 09 Récords | ≥ 1 ejercicio con RM estimable | se muestran hasta 4; con 0 se oculta |
| 10 Esfuerzo | siempre (hay RPE en todas las sesiones) | — |
| 11 Ánimo | ≥ 3 llegadas "triste" para la versión "llegaste bajón / te fuiste encendido" | versión alternativa: cuántas veces terminó "excelente" |
| 12 Personalidad | siempre | — |
| 13 Resumen | siempre | — |

- THE SYSTEM SHALL dibujar la barra de progreso con tantos segmentos como slides visibles (entre 7 y 13).
- THE SYSTEM SHALL elegir los textos que dependen del dato a partir del dato y nunca fijos: franja horaria (madrugador / mediodía / tarde / noche), día favorito, mes, arquetipo de personalidad.
- THE SYSTEM SHALL elegir la versión de la slide 06 según la franja donde cae la mayoría de las sesiones del alumno: madrugada (antes de 9 h), mañana/mediodía (9–14 h), tarde (14–19 h) o noche (19 h en adelante), cada una con su título, ícono y texto propios dentro del mismo diseño.
- THE SYSTEM SHALL elegir la versión de la slide 11 según el alumno: "llegaste bajón X veces / te fuiste encendido" si tiene ≥ 3 llegadas tristes, o "terminaste excelente X veces" si no.
- IF el alumno tiene menos de 10 sesiones THEN THE SYSTEM SHALL cerrar la slide 13 con un desafío para 2027 (por ejemplo, la meta de duplicar sus entrenamientos) en lugar del cierre estándar.
- THE SYSTEM SHALL calcular la personalidad con reglas fijas y documentadas sobre los datos del propio alumno (sin compararlo con otros), con un arquetipo por defecto si ninguna regla aplica.
- IF un dato de una slide visible queda en 0 o vacío THEN THE SYSTEM SHALL omitir ese elemento puntual (chip, fila, frase) en vez de mostrar "0", "—" o un hueco.

### US-4: Nunca se rompe con datos reales

As a alumno, I want que todo se vea prolijo con mis datos, so that el Wrapped no se vea roto ni amateur.

**Acceptance criteria:**

- THE SYSTEM SHALL formatear todos los números en español argentino: miles con punto (186.400), decimales con coma (62,5), como máximo 1 decimal, sin ceros de más (62,5 y no 62,50; 60 y no 60,0).
- THE SYSTEM SHALL NOT mostrar nunca los textos `NaN`, `undefined`, `null`, `Infinity`, `[object Object]` ni números negativos donde no corresponda.
- THE SYSTEM SHALL ajustar el tamaño de cada cifra o título grande a su espacio disponible (achicar hasta un mínimo legible y, si aun así no entra, recortar con "…") sin que nada se salga de la slide ni se superponga con otro elemento.
- THE SYSTEM SHALL mostrar los nombres de ejercicio en hasta 2 líneas en los lugares destacados y 1 línea con "…" en las listas, con el nombre completo accesible para lectores de pantalla.
- THE SYSTEM SHALL escapar todo texto que venga de la base (nombres, ejercicios): nunca se interpreta como HTML.
- THE SYSTEM SHALL validar la forma del objeto que devuelve la base antes de mostrarlo; IF falta un campo o tiene un tipo inesperado THEN THE SYSTEM SHALL ocultar solo la slide afectada y seguir con las demás.
- THE SYSTEM SHALL tener pruebas automáticas que rendericen las 13 slides con datos extremos (nombre de ejercicio de 60 caracteres, nombre de alumno largo, cifras de 1 a 6 dígitos, decimales, ceros, alumno con 8 sesiones, alumno con 150) y fallen si algún texto desborda su contenedor.

### US-5: Lo comparto en mi historia

As a alumno, I want subir mi Wrapped a la historia de Instagram o WhatsApp en dos toques, so that lo muestre como hacen con el de Spotify.

**Acceptance criteria:**

- THE SYSTEM SHALL copiar el flujo de compartir de Spotify Wrapped: cada slide tiene un botón "Compartir" abajo; al tocarlo se pausa la historia y sube una hoja de compartir con la vista previa de la imagen en formato historia y una fila de destinos: **Historias de Instagram**, **WhatsApp**, **Guardar imagen** y **Más** (menú nativo).
- WHEN el alumno toca "Compartir en historias" en la slide de resumen THE SYSTEM SHALL abrir esa misma hoja con su tarjeta resumen (logo, nombre, cifras principales, arquetipo y @stability.ar) en 1080 × 1920 px.
- WHEN el alumno elige Instagram o WhatsApp THE SYSTEM SHALL abrir el menú nativo de compartir del teléfono con la imagen ya cargada (en la web no se puede saltar directo al editor de historias de Instagram como hace la app nativa de Spotify: el alumno elige Instagram → Historia en el menú del teléfono; es un toque más).
- WHEN el alumno elige "Guardar imagen" THE SYSTEM SHALL descargarla y mostrar "Imagen guardada: subila a tu historia".
- THE SYSTEM SHALL generar la imagen idéntica en diseño a la slide (mismas fuentes, colores y textos ya formateados), nítida y sin recortes, sin depender de la red.
- IF el navegador no permite compartir archivos THEN THE SYSTEM SHALL descargar la imagen y mostrar un aviso breve "Imagen guardada: subila a tu historia".
- WHILE se genera la imagen THE SYSTEM SHALL mostrar un estado de carga en el botón y SHALL pausar el avance automático de las slides.
- IF el alumno cancela el menú de compartir THEN THE SYSTEM SHALL volver a la slide sin mostrar errores.
- THE SYSTEM SHALL generar la imagen en menos de 2 s en un teléfono de gama media.

### US-6: Se siente como historias

As a alumno, I want navegar el Wrapped como una historia de Instagram, so that sea natural y entretenido.

**Acceptance criteria:**

- THE SYSTEM SHALL mostrar el Wrapped a pantalla completa, por encima de la navegación de la app.
- THE SYSTEM SHALL avanzar solo cada 6,5 s; WHEN el alumno toca el 65% derecho THE SYSTEM SHALL avanzar; WHEN toca el 35% izquierdo THE SYSTEM SHALL retroceder.
- WHILE el alumno mantiene el dedo apoyado THE SYSTEM SHALL pausar el avance y las animaciones.
- WHEN el alumno toca la X o desliza hacia abajo THE SYSTEM SHALL cerrar el Wrapped.
- WHILE la pestaña o la app está en segundo plano THE SYSTEM SHALL pausar el avance (regla R17).
- IF el sistema tiene activado "reducir movimiento" THEN THE SYSTEM SHALL mostrar las slides sin animaciones y con avance manual.
- THE SYSTEM SHALL animar todas las slides (al menos una microanimación continua por slide), como en el diseño aprobado.
- WHEN termina la slide 13 THE SYSTEM SHALL quedarse en ella (sin cerrar sola) con "Compartir" y "Volver a ver".

### US-7: No pesa para el resto de la app

As a alumno que solo quiere entrenar, I want que el Wrapped no haga más lenta la app, so that todo siga igual de rápido.

**Acceptance criteria:**

- THE SYSTEM SHALL cargar el código del Wrapped, sus fuentes (Anton) y lo que genere la imagen para compartir solo cuando se va a mostrar (carga diferida, reglas R1, R2 y R5).
- THE SYSTEM SHALL cumplir los presupuestos de `npm run check:perf` sin subir ningún límite.
- THE SYSTEM SHALL averiguar si hay Wrapped disponible con una consulta liviana, sin bajar los datos completos hasta que se vaya a mostrar.

### US-8: El coach lo controla antes de lanzarlo

As a coach, I want ver el Wrapped de cada alumno desde su perfil antes del 7/12, so that pueda controlar que todo se vea bien antes de que lo vean ellos.

**Acceptance criteria:**

- THE SYSTEM SHALL mostrar en el perfil del alumno (solo para coaches) un botón "Ver Wrapped 2026" que abre el mismo reproductor con los datos de ese alumno, en cualquier fecha.
- IF el alumno no cumple el mínimo THEN THE SYSTEM SHALL mostrarle al coach el motivo ("tiene N sesiones, el mínimo es 8") en lugar del botón.
- THE SYSTEM SHALL NOT marcar el Wrapped como visto para el alumno cuando lo abre el coach.
- IF quien pide el Wrapped de otro alumno no es coach THEN THE SYSTEM SHALL devolver vacío.
- Antes del 7/12/2026, THE SYSTEM SHALL pasar una revisión de lanzamiento: renderizar las slides de **todos** los alumnos habilitados con sus datos reales y fallar si algún texto desborda; además, revisión visual a mano de cada alumno con la vista previa del coach.

## Constraints

- Frontend actual: Vite + React + Supabase + PWA. Todo cambio cumple la skill `rendimiento-stability` (R1–R35), en especial R1, R2, R5, R17, R18, R20, R26–R30 y R32.
- El cálculo usa los permisos del alumno (RLS existentes); funciones nuevas `SECURITY INVOKER`, `search_path = public`, `EXECUTE` solo para `authenticated` (R30).
- Cambios en la base versionados en `supabase/migrations/`, con advisors en 0 y sin pruebas de escritura sobre producción.
- Las respuestas de Supabase nunca se cachean en el Service Worker (R32).
- Fiel al diseño aprobado (tipografías Anton + Inter, paleta navy/negro/rojo/crema, componentes compartidos).
- Textos en español rioplatense (voseo), consistentes con la app.

## Open questions

Ninguna. Las 5 preguntas quedaron respondidas el 5/12/2026 (ver "Decisiones tomadas" al inicio).
