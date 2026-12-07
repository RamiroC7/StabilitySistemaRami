import type { ComponentType } from "react";
import type { SlideProps } from "../parts";
import { Slide01, Slide02, Slide03, Slide04 } from "./SlidesA";
import { Slide05, Slide06, Slide07 } from "./SlidesB";
import { Slide08, Slide09, Slide10 } from "./SlidesC";
import { Slide11, Slide12, Slide13 } from "./SlidesD";

/** Slide n → componente. La visibilidad la decide `parseWrapped` (visibleSlides). */
export const SLIDES: Record<number, ComponentType<SlideProps>> = {
  1: Slide01,
  2: Slide02,
  3: Slide03,
  4: Slide04,
  5: Slide05,
  6: Slide06,
  7: Slide07,
  8: Slide08,
  9: Slide09,
  10: Slide10,
  11: Slide11,
  12: Slide12,
  13: Slide13,
};

/** Fondo de cada slide: para el marco del reproductor y la barra de progreso. */
export const SLIDE_IS_LIGHT: Record<number, boolean> = { 4: true, 6: true, 9: true };
