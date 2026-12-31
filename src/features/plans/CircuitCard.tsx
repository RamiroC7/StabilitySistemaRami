import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { PlanExercise } from "@/lib/types";
import { pauseText } from "@/lib/exerciseTiming";
import CircuitTimingFields from "./CircuitTimingFields";
import OptionToggle from "./OptionToggle";
import TimeField from "./TimeField";
import { circuitRestSeconds, isTimedCircuit, setCircuitTimed } from "./planTiming";

interface CircuitCardProps {
    id: string;
    circuitGroup: string;
    exercises: PlanExercise[];
    updateExercises: (updater: (prev: PlanExercise[]) => PlanExercise[]) => void;
    series: string | number;
    onUpdateSeries: (value: string | number) => void;
    restBetweenRounds: string | number;
    onUpdateRestBetweenRounds: (value: string) => void;
    onCopy: () => void;
    children: React.ReactNode;
}

export default function CircuitCard({ 
    id, 
    circuitGroup, 
    exercises,
    updateExercises,
    series, 
    onUpdateSeries, 
    restBetweenRounds,
    onUpdateRestBetweenRounds,
    onCopy,
    children 
}: CircuitCardProps) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 10 : 1,
        boxShadow: isDragging ? "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)" : "none",
    };

    const isTimed = isTimedCircuit(exercises);

    return (
        <div
            ref={setNodeRef}
            id={id}
            style={style}
            className={`border-2 border-blue-200 dark:border-blue-900 rounded-lg my-4 overflow-hidden bg-blue-50/5 dark:bg-blue-950/5 shadow-sm transition-shadow ${
                isDragging ? "bg-white dark:bg-gray-800 opacity-90 border-primary" : ""
            }`}
        >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-2.5 bg-blue-50/30 dark:bg-blue-950/30 border-b border-blue-100 dark:border-blue-900/60">
                <div className="flex items-center gap-2">
                    <div
                        className="flex items-center justify-center text-gray-400 cursor-grab active:cursor-grabbing hover:text-primary outline-none"
                        {...attributes}
                        {...listeners}
                    >
                        <span className="material-symbols-outlined text-lg pointer-events-none">
                            drag_indicator
                        </span>
                    </div>
                    <span className="font-bold text-sm text-[#0056b3] dark:text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-lg">layers</span>
                        Circuito {circuitGroup}
                    </span>
                </div>
                <div className="flex items-center gap-4">
                    <OptionToggle
                        label={`Cómo se hace el circuito ${circuitGroup}`}
                        value={isTimed ? "time" : "reps"}
                        options={[
                            { value: "reps", label: "Por repeticiones" },
                            { value: "time", label: "Por tiempo" },
                        ]}
                        onChange={(mode) =>
                            updateExercises((prev) =>
                                setCircuitTimed(prev, exercises.map((ex) => ex.id), mode === "time"),
                            )
                        }
                    />
                    <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                            Series:
                        </span>
                        <input
                            className="w-12 h-8 text-center text-sm font-semibold bg-white dark:bg-gray-800 rounded border border-blue-200 dark:border-blue-900 focus:ring-1 focus:ring-primary p-0 shadow-sm"
                            type="text"
                            inputMode="numeric"
                            value={series !== undefined && series !== null ? series : ""}
                            onChange={(e) => {
                                const val = e.target.value;
                                onUpdateSeries(val === "" ? "" : parseInt(val) || 0);
                            }}
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide" title="Descanso al terminar una vuelta completa del circuito">
                            {isTimed ? "Descanso entre series:" : "Descanso entre series (s):"}
                        </span>
                        {isTimed ? (
                            <TimeField
                                label="Descanso entre series"
                                value={circuitRestSeconds(String(restBetweenRounds ?? ""))}
                                placeholder={'60"'}
                                onChange={(seconds, text) =>
                                    onUpdateRestBetweenRounds(seconds === null ? text : pauseText(seconds))
                                }
                                className="w-16"
                            />
                        ) : (
                            <input
                                className="w-16 h-8 text-center text-sm font-semibold bg-white dark:bg-gray-800 rounded border border-blue-200 dark:border-blue-900 focus:ring-1 focus:ring-primary p-0 shadow-sm text-center"
                                type="text"
                                placeholder="ej: 90"
                                value={restBetweenRounds !== undefined && restBetweenRounds !== null ? restBetweenRounds : ""}
                                onChange={(e) => {
                                    onUpdateRestBetweenRounds(e.target.value);
                                }}
                            />
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={onCopy}
                        aria-label={`Copiar circuito ${circuitGroup}`}
                        title="Copiar este circuito para pegarlo en otro día o en otro plan"
                        className="flex items-center gap-1.5 h-8 px-3 text-xs font-bold rounded-md transition-colors bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/40 shadow-sm"
                    >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">content_copy</span> Copiar
                    </button>
                </div>
            </div>
            {isTimed && <CircuitTimingFields exercises={exercises} updateExercises={updateExercises} />}
            {/* Rows */}
            <div className="divide-y divide-gray-100 dark:divide-gray-800 bg-white/30 dark:bg-gray-900/30">
                {children}
            </div>
        </div>
    );
}
