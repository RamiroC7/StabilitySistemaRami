import { useState } from "react";
import { formatSeconds, parseSeconds } from "@/lib/exerciseTiming";

interface TimeFieldProps {
  label: string;
  /** Segundos. null = falta o no se entiende. */
  value: number | null;
  /** `text` es lo escrito tal cual, por si no se entiende. */
  onChange: (seconds: number | null, text: string) => void;
  /** Si vacío equivale a 0 (una pausa) o es un dato que falta (el trabajo). */
  required?: boolean;
  parse?: (text: string) => number | null;
  format?: (value: number) => string;
  className?: string;
  placeholder?: string;
  title?: string;
}

/** Campo de tiempo: acepta `40`, `40"`, `1'` o `1:30`, y al salir lo muestra siempre igual. */
export default function TimeField({
  label,
  value,
  onChange,
  required = false,
  parse = parseSeconds,
  format = formatSeconds,
  className = "",
  placeholder,
  title,
}: TimeFieldProps) {
  const read = (text: string): number | null => (!required && text.trim() === "" ? 0 : parse(text));
  const show = (seconds: number | null): string => (seconds === null ? "" : format(seconds));

  const [text, setText] = useState(() => show(value));
  // Si el valor cambió por otro lado (deshacer, encabezado), manda el valor.
  const shown = read(text) === value ? text : show(value);
  const isInvalid = value === null || (required && value === 0);

  return (
    <input
      type="text"
      aria-label={label}
      aria-invalid={isInvalid}
      title={title}
      placeholder={placeholder}
      value={shown}
      onChange={(e) => {
        setText(e.target.value);
        onChange(read(e.target.value), e.target.value);
      }}
      onBlur={() => value !== null && setText(show(value))}
      className={`h-8 text-center text-sm font-semibold rounded border focus:ring-1 p-0 shadow-sm dark:text-white ${
        isInvalid
          ? "border-red-400 bg-red-50 focus:ring-red-400 focus:border-red-400 dark:bg-red-900/20"
          : "border-blue-200 bg-white focus:ring-primary dark:border-blue-900 dark:bg-gray-800"
      } ${className}`}
    />
  );
}
