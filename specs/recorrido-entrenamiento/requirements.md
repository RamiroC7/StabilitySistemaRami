# Requirements: recorrido del entrenamiento sin trabas

**Status:** Approved (2026-12-31): el equipo pidió buscar y corregir los errores de
navegación de la pantalla del alumno, empezando por la última serie.

Datos reales de los últimos 60 días (403 entrenamientos): en ejercicios sueltos se
marcó 1.442 veces la primera serie y 370 la última, porque la última no tenía botón.
Hay 84 ejercicios de cardio con varias
series sin pausa, que se trababan después de la primera.

Hay 283 series con kilos y ninguna repetición, que podían no llegar al progreso. El
equipo decidió completarlas con las planeadas: mejor una estimación que nada.

## 1. Marcar series
- 1.1 WHEN el alumno marca la última serie de un ejercicio suelto THE SYSTEM SHALL pasar al siguiente.
- 1.2 WHEN marca lo último que faltaba de un circuito THE SYSTEM SHALL pasar a lo que sigue del circuito.
- 1.3 IF en el circuito quedó algo sin marcar THEN THE SYSTEM SHALL ir a eso antes de salir.
- 1.4 WHEN marca la última serie del último ejercicio THE SYSTEM SHALL ir a la pantalla final.
- 1.5 THE SYSTEM SHALL permitir marcar todas las series, aunque el ejercicio no tenga pausa.
- 1.6 WHEN pasa de ejercicio con un descanso en curso THE SYSTEM SHALL mostrarlo arriba del siguiente, con el mismo aro que los demás relojes.

## 2. Moverse
- 2.1 "Siguiente", "Anterior" y "Finalizar" SHALL responder al primer toque.
- 2.2 "Continuar rutina" SHALL llevar a donde quedó, no al primer ejercicio.
- 2.3 La lista del día SHALL mostrar qué está hecho.
- 2.4 WHEN llega a la pantalla final THE SYSTEM SHALL avisar cuántas series quedaron sin marcar y permitir volver sin perder nada.
- 2.5 IF no hay entrenamiento en curso THEN el día y el ejercicio SHALL llevar al inicio: ni pantallas de carga eternas ni un entrenamiento que después no se guarda.
- 2.6 WHEN vuelve atrás desde la lista THE SYSTEM SHALL ir al inicio, sin pasar por el estado de ánimo, que reiniciaba el entrenamiento.
- 2.7 "Siguiente" SHALL destacarse recién cuando no queda nada por marcar.

## 3. Cardio
- 3.1 Cada serie de cardio terminada SHALL quedar marcada.
- 3.2 WHEN no hay pausa entre series THE SYSTEM SHALL dejar iniciar la siguiente.
- 3.3 WHILE el reloj corre, bloquear el teléfono o ir a la lista SHALL NOT frenarlo ni reiniciarlo.

## 4. Pesos
- 4.1 Los pesos cargados en la lista y en el ejercicio SHALL ser los mismos, y el guardado rápido SHALL incluirlos.
- 4.2 Los kilos con coma (12,5) SHALL guardarse enteros.
- 4.3 WHEN no hay conexión el guardado rápido SHALL encolar también los pesos.
- 4.4 WHEN anota los kilos y no las repeticiones THE SYSTEM SHALL guardar los kilos con las repeticiones planeadas. De un rango toma el menor, para no inflar la fuerza.
- 4.5 IF lo planeado no es una cantidad clara ("Max", "RIR 2", `15"`) THEN THE SYSTEM SHALL guardar los kilos sin repeticiones.
