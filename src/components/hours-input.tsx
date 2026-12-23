"use client";

import { DAYS, type Hours } from "@/lib/categories";
import { cn } from "@/lib/utils";
import { Button, inputClass } from "./ui";

export function HoursInput({ value, onChange }: { value: Hours; onChange: (hours: Hours) => void }) {
    return (
        <fieldset>
            <legend className="font-semibold">Opening hours</legend>
            <Button
                look="quiet"
                className="px-0"
                onClick={() => {
                    const first = Object.values(value).find(Boolean) || (["10:00", "20:00"] as [string, string]);
                    onChange(Object.fromEntries(DAYS.map(([key]) => [key, key === "sun" ? null : first])) as Hours);
                }}
            >
                Same hours Monday to Saturday
            </Button>
            <div className="divide-y divide-line">
                {DAYS.map(([key, name]) => {
                    const day = value[key];
                    const change = (hours: [string, string] | null) => onChange({ ...value, [key]: hours });
                    return (
                        <div key={key} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
                            <label className="flex w-36 items-center gap-3">
                                <input type="checkbox" checked={!!day} onChange={(e) => change(e.target.checked ? ["10:00", "20:00"] : null)} className="size-5 accent-brand" />
                                {name}
                            </label>
                            {day ? (
                                <span className="flex items-center gap-2">
                                    <input type="time" aria-label={`${name} opens`} value={day[0]} onChange={(e) => change([e.target.value, day[1]])} className={cn(inputClass, "w-auto")} />
                                    to
                                    <input type="time" aria-label={`${name} closes`} value={day[1]} onChange={(e) => change([day[0], e.target.value])} className={cn(inputClass, "w-auto")} />
                                </span>
                            ) : (
                                <span className="text-quiet">Closed</span>
                            )}
                        </div>
                    );
                })}
            </div>
        </fieldset>
    );
}
