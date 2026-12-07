import { createContext } from "react";

/**
 * Alto (px de diseño) que el reproductor reserva abajo, DENTRO de la slide,
 * para el botón "Compartir": el fondo de la slide sigue y el contenido no
 * entra ahí. 0 en la imagen para compartir y en las slides sin botón.
 */
export const FrameFootContext = createContext(0);
