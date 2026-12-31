# Requirements: Ejercicios y circuitos por tiempo

**Status:** Approved (2026-12-31)
**Last updated:** 2026-12-31

## Summary

El profesor puede cargar circuitos y ejercicios que se hacen **por tiempo**
(trabajo, pausa, series y descanso entre series) y el alumno los hace siguiendo un
reloj que avanza solo, en vez de leer los tiempos como si fueran repeticiones y kilos.

Pedido del cliente (audios del 2026-12-30, transcripción automática retocada): *"40
segundos de jumping jacks y descansás 20, después 40 de escaladores y descansás
20… Eso debería ser un segundero: los 40 en verde y los 20 de descanso en amarillo.
Terminás esa serie de 5 minutos, te da 60 segundos de descanso y empieza de nuevo."*

Pedido del equipo: que se adapte lo más posible a cada profesor; no siempre son 5
minutos, y toda la vuelta puede ser de un mismo ejercicio.

## Cómo funciona hoy

- El planificador no tiene dónde cargar "40 s de trabajo y 20 s de pausa". Se
  escribe en Reps y Carga, y el alumno lee "40" repeticiones" y "20" kg".
- Hay un reloj de cardio, pero solo cuenta minutos corridos, sin separar trabajo de
  pausa, y solo aparece en ejercicios sueltos: dentro de un circuito no se ve.
- Por eso los profesores escriben los intervalos en las notas o en el nombre del
  ejercicio, y el alumno los tiene que contar solo.

## Casos relevados

Salen de los planes cargados (consulta de solo lectura, 2026-12-31). De 653
ejercicios de cardio, unos 450 describen un intervalo en texto (estimación
automática; cuenta también los planes copiados).

| # | Caso | Ejemplo real | Se cubre en |
|---|---|---|---|
| C1 | Circuito con varios ejercicios, mismos tiempos | 5 ejercicios de 40"/20", 2 series, 60" entre series | US-1 |
| C2 | Circuito con tiempos distintos en algún ejercicio | sin ejemplo claro; previsto por flexibilidad | US-1 |
| C3 | Un mismo ejercicio que alterna trabajo y pausa | Elíptico: 2 series de 5' de 20" x 40" | US-2 |
| C4 | La "pausa" es seguir más suave, no parar | "30" máx. y 30" de descanso activo" | US-3 |
| C5 | Empieza por la parte suave | "30" lento x 30" en velocidad" | US-3 |
| C6 | Varios tramos seguidos en una serie (unos 60) | (20" x 10") 3' + (30" x 30") 3' | US-4 |
| C7 | Cada serie con tiempos distintos (12) | serie 1: 10" x 20"; serie 2: 30" x 30" | US-4 |
| C8 | Intervalo dentro de un circuito de fuerza (unos 90) | 2 ejercicios de fuerza + bici 15" x 15" 2' | US-6 |
| C9 | Tiempo corrido, sin pausas | Cinta 15'; bici 10' | US-6 |
| C10 | Trabajo sin pausa entre ejercicios | sin ejemplo claro; previsto | US-1 |
| C11 | Tiempos en minutos | "1' rápido, 1' lento"; "5' trote x 5' caminata" | US-1, US-2 |
| C12 | Series vacías o en 0 (36) | "Bicicleta fija", 0 series, 10' | US-6 |

## Goals

- Cargar cualquiera de estos casos sin escribir tiempos en Reps, Carga o notas.
- Que el caso más común se cargue una sola vez para todo el circuito.
- Que el alumno no tenga que contar ni tocar la pantalla mientras entrena.

## Non-goals

- Circuito de duración fija que repite la lista hasta completar el tiempo. Se
  decidió **una vuelta por serie**; repetir la vuelta se logra con más series.
- Convertir automáticamente los planes ya cargados: las notas están escritas de
  muchas formas y una lectura errada cambiaría el entrenamiento de un alumno.
- Series de fuerza con tiempos combinados en Reps (`5+3"+5`, `8x5"`, plancha 30").
- Guardar plantillas de intervalos, pulsaciones, distancia o velocidad.
- Sonar con el teléfono bloqueado o la app cerrada: el navegador no lo garantiza.

## User stories

### US-1: Cargar un circuito por tiempo

As a profesor, I want marcar un circuito como "por tiempo" y cargar sus tiempos una
sola vez, so that no tenga que repetirlos en cada ejercicio.

**Acceptance criteria:**

- THE SYSTEM SHALL permitir elegir en cada circuito entre "Por repeticiones" (como
  hoy, valor inicial) y "Por tiempo", sea cual sea la etapa de sus ejercicios.
- WHILE el circuito es por tiempo THE SYSTEM SHALL pedir trabajo, pausa, series y
  descanso entre series en el encabezado, y SHALL aplicarlos a todos sus ejercicios.
- THE SYSTEM SHALL permitir cambiar el trabajo o la pausa de un ejercicio puntual.
- WHEN cambia un tiempo o la cantidad de ejercicios THE SYSTEM SHALL mostrar la
  duración de cada serie y la total (5 ejercicios de 40"/20" = 5 min por serie).
- THE SYSTEM SHALL aceptar segundos o minutos (`40`, `40"`, `1'`, `1:30`) y SHALL
  mostrarlos siempre con el mismo formato.
- THE SYSTEM SHALL aceptar pausa 0 y descanso entre series 0.
- IF falta el trabajo o un tiempo no se entiende THEN THE SYSTEM SHALL marcar el
  campo y SHALL NOT guardar el plan hasta corregirlo.
- WHEN un circuito pasa a "Por tiempo" y sus Reps y Carga son tiempos (`40"` y
  `20"`) THE SYSTEM SHALL proponerlos como trabajo y pausa, y SHALL quitarlos de
  Reps y Carga.
- WHEN el profesor vuelve a "Por repeticiones" antes de guardar THE SYSTEM SHALL
  recuperar lo que tenían Reps y Carga.
- WHILE el circuito es por tiempo THE SYSTEM SHALL ocultar Reps y SHALL mantener
  Carga, para ejercicios con peso.

### US-2: Cargar intervalos en un solo ejercicio

As a profesor, I want que un ejercicio alterne trabajo y pausa durante toda la
serie, so that pueda armar intervalos en bici, cinta o cualquier otro.

**Acceptance criteria:**

- THE SYSTEM SHALL permitir marcar un ejercicio suelto como "por tiempo", con
  trabajo, pausa, series y descanso entre series, sea cual sea su etapa.
- THE SYSTEM SHALL permitir definir el largo de la serie por minutos o por cantidad
  de repeticiones, y SHALL calcular el otro dato.
- IF los minutos no dan una cantidad entera de repeticiones THEN THE SYSTEM SHALL
  usar la más cercana (mínimo 1) y SHALL mostrar la duración que queda.

### US-3: Elegir qué es la pausa y con qué se empieza

As a profesor, I want indicar si la pausa es descanso o ritmo suave, so that el
alumno sepa si tiene que parar o seguir.

**Acceptance criteria:**

- THE SYSTEM SHALL permitir elegir entre "Pausa" (valor inicial) y "Suave".
- THE SYSTEM SHALL permitir que un ejercicio por tiempo empiece por el trabajo
  (valor inicial) o por la parte suave o pausa.
- THE SYSTEM SHALL mostrarle al alumno, en palabras comunes, lo que eligió el
  profesor: descansar, o seguir más suave.

### US-4: Combinar tramos con tiempos distintos

As a profesor, I want encadenar tramos distintos en una serie, so that pueda armar
"3 min de 20x10 y 3 min de 30x30".

**Acceptance criteria:**

- THE SYSTEM SHALL permitir agregar a un ejercicio por tiempo más de un tramo, cada
  uno con su trabajo, pausa y largo, en el orden que elija el profesor.
- WHEN termina un tramo THE SYSTEM SHALL seguir con el próximo sin descanso extra.
- THE SYSTEM SHALL permitir que los tramos sean series distintas, con el descanso
  entre series en el medio (serie 1: 10" x 20"; serie 2: 30" x 30").
- WHILE hay un solo tramo THE SYSTEM SHALL mostrar solo los campos de US-2, sin
  opciones de tramos más que el botón para agregar otro.

### US-5: Entrenar con el reloj

As a alumno, I want un reloj que me lleve por todo el circuito, so that no tenga que
contar ni tocar el teléfono.

**Acceptance criteria:**

- WHEN el alumno abre un circuito o ejercicio por tiempo THE SYSTEM SHALL mostrar un
  explicación en pasos, escrita para quien nunca fue a un gimnasio (qué hacer, cuánto
  descansar, cuántas vueltas y cuánto dura), y un
  botón "Iniciar", y SHALL NOT mostrar repeticiones ni los tiempos como kilos.
- WHEN toca "Iniciar" THE SYSTEM SHALL hacer una cuenta previa de 10 segundos.
- WHEN termina una etapa THE SYSTEM SHALL pasar sola a la siguiente: trabajo, pausa,
  próximo ejercicio, descanso entre series y próxima serie.
- THE SYSTEM SHALL mostrar el trabajo en verde, la pausa o suave en amarillo y el
  descanso entre series en otro color, siempre con el nombre de la etapa escrito.
- THE SYSTEM SHALL mostrar el tiempo restante, el ejercicio actual, el que sigue y
  la vuelta ("Vuelta 2 de 5"), con una instrucción en palabras comunes de qué hacer
  en cada etapa.
- WHILE dura una pausa o un descanso THE SYSTEM SHALL mostrar qué ejercicio viene.
- THE SYSTEM SHALL cumplir la pausa del último ejercicio antes del descanso entre
  series (40" + 20" y después 60"); IF es la última serie THEN THE SYSTEM SHALL
  terminar al completar el último trabajo, salvo que la pausa sea "Suave", que se
  cumple entera (ajustado en la fase de diseño).
- WHEN faltan 3 segundos y WHEN cambia la etapa THE SYSTEM SHALL avisar con sonido, y
  con vibración donde el teléfono lo permita.
- THE SYSTEM SHALL permitir silenciar, pausar, reanudar, saltar una etapa y terminar
  antes. IF termina antes THEN THE SYSTEM SHALL pedir confirmación.
- WHILE el reloj corre THE SYSTEM SHALL evitar que se apague la pantalla, donde el
  teléfono lo permita.
- WHEN el alumno vuelve a la app después de salir THE SYSTEM SHALL mostrar la etapa
  que corresponde al tiempo real transcurrido.
- WHEN la app se recarga con el reloj en marcha o en pausa THE SYSTEM SHALL conservar
  el avance.
- WHILE el reloj corre THE SYSTEM SHALL funcionar sin conexión.
- WHEN termina una serie THE SYSTEM SHALL marcarla como hecha en todos los ejercicios
  del circuito, y WHEN terminan todas SHALL ofrecer seguir con lo próximo del día.
- THE SYSTEM SHALL permitir ver el video y las notas de cada ejercicio sin perder el
  avance.
- IF un ejercicio tiene "Escribir peso" THEN THE SYSTEM SHALL permitir anotarlo en
  los descansos y al terminar.

### US-6: Tiempo dentro de circuitos de fuerza y tiempo corrido

As a alumno, I want el mismo reloj cuando el tiempo es parte de un circuito de
fuerza, so that sepa cuánto falta también ahí.

**Acceptance criteria:**

- THE SYSTEM SHALL permitir que un ejercicio por tiempo sea parte de un circuito por
  repeticiones: el resto se marca a mano como hoy.
- WHEN llega ese ejercicio THE SYSTEM SHALL mostrar su reloj y, al terminar, SHALL
  marcar la serie y seguir el recorrido normal del circuito.
- WHEN un ejercicio de cardio con minutos corridos está en un circuito THE SYSTEM
  SHALL mostrar su duración y su reloj, no "repeticiones".
- THE SYSTEM SHALL mantener el cardio de minutos corridos en ejercicios sueltos.
- IF un ejercicio por tiempo tiene series vacías o en 0 THEN THE SYSTEM SHALL
  tratarlo como 1 serie.

### US-7: Verlo igual en todos lados

As a profesor, I want que los tiempos se vean y se copien bien en todo el sistema,
so that no tenga que volver a cargarlos.

**Acceptance criteria:**

- THE SYSTEM SHALL conservar todos los tiempos al guardar, editar, duplicar el plan,
  copiar un día, copiar un circuito, deshacer y rehacer.
- THE SYSTEM SHALL mostrar los tiempos en la lista del día del alumno, la vista
  previa del plan y el PDF, con el mismo formato.
- THE SYSTEM SHALL incluir los tiempos en las consultas del asistente y del conector
  de planes (MCP).

### US-8: No romper lo que ya está cargado

As a alumno con un plan en curso, I want que mi plan siga funcionando, so that el
cambio no me interrumpa.

**Acceptance criteria:**

- THE SYSTEM SHALL mostrar los planes ya cargados como hoy hasta que un profesor los
  cambie, salvo las mejoras de este documento para cardio dentro de circuitos.
- IF la Carga de un plan viejo es un tiempo (`20"`) THEN THE SYSTEM SHALL mostrarla
  sin agregarle "kg".
- IF un alumno tiene abierta una versión anterior de la app THEN THE SYSTEM SHALL
  dejarle ver el ejercicio y sus tiempos en texto, sin errores.

## Constraints

- La carga tiene que ser cómoda: el caso C1 se resuelve con cuatro datos en el
  encabezado del circuito.
- Hacen falta campos nuevos en la base. La migración agrega sin modificar ni borrar
  datos existentes, con su rollback, según `rendimiento-stability`.
- Se respetan los presupuestos y reglas de `rendimiento-stability`.
- Usable en celular, en modo claro y oscuro; el color nunca es la única señal.

## Decisiones

- **Una vuelta por serie** (confirmado): la duración sale de la cantidad de
  ejercicios.

Confirmadas con la aprobación de este documento:

1. **Tramos (US-4):** se incluyen en esta versión, porque ya se usan en unos 70
   ejercicios. Quedan escondidos detrás de un botón para no complicar el caso común.
2. **Cuenta previa:** 10 segundos antes de arrancar, para acomodarse.
3. **Planes ya cargados:** no se convierten solos; el profesor los pasa a "Por
   tiempo" cuando los edita.

## Cambios después de aprobar

- **2026-12-31, lenguaje del alumno:** al probarlo, el equipo pidió que se entienda sin
  haber ido nunca al gimnasio. El alumno ya no lee `15" x 10"`, "trabajo" ni "series"
  en las pantallas por tiempo: lee instrucciones y "vueltas". El profesor sigue
  viendo la forma corta. Cambia 3.3, 5.1, 5.4, 5.5 y 7.2.
- **2026-12-31, relojes iguales:** el equipo pidió que el reloj nuevo y el de cardio se
  vean como uno solo, con el aro del de cardio y los colores del nuevo: verde al hacer,
  amarillo al descansar y azul entre vueltas. El cardio suelto (6.4) cambia de colores,
  no de funcionamiento.
