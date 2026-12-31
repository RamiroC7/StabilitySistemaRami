interface OptionToggleProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

/** Dos o más opciones excluyentes, todas a la vista. */
export default function OptionToggle<T extends string>({ label, value, options, onChange }: OptionToggleProps<T>) {
  return (
    <div role="group" aria-label={label} className="inline-flex h-8 rounded-md border border-blue-200 dark:border-blue-900 overflow-hidden shadow-sm">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => option.value !== value && onChange(option.value)}
          className={`px-3 text-xs font-bold whitespace-nowrap transition-colors ${
            option.value === value
              ? "bg-primary text-white"
              : "bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-blue-900/40"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
