import { tripColorLabels, type TripColor } from "./types";
import styles from "./trip-color.module.css";

export const tripColors = Object.keys(tripColorLabels) as TripColor[];

/** Class that sets --trip-color for a colour tag; none when the trip has no colour. */
export function tripColorClass(color?: TripColor | null): string | undefined {
  return color ? styles[color] : undefined;
}

type PickerProps = { value: TripColor | null; onChange: (color: TripColor | null) => void; disabled?: boolean };

/**
 * Colour tag of a trip, chosen from round swatches. The colour only decorates
 * the trip card, so every option also has its name for screen readers, and
 * the chosen one is written below.
 */
export function TripColorPicker({ value, onChange, disabled }: PickerProps) {
  const options: { color: TripColor | null; label: string }[] = [{ color: null, label: "Sem cor" }, ...tripColors.map((color) => ({ color, label: tripColorLabels[color] }))];
  return <fieldset className={styles.picker} disabled={disabled}>
    <legend>Cor da viagem</legend>
    <div className={styles.swatches}>
      {options.map(({ color, label }) => <label key={color ?? "none"} className={[styles.option, tripColorClass(color)].filter(Boolean).join(" ")} title={label}>
        <input type="radio" name="trip-color" value={color ?? ""} checked={value === color} onChange={() => onChange(color)} />
        <span className={styles.swatch} data-none={color ? undefined : "true"} aria-hidden="true" />
        <span className={styles.srOnly}>{label}</span>
      </label>)}
    </div>
    <p className={styles.selected} aria-hidden="true">Selecionada: {value ? tripColorLabels[value] : "sem cor"}</p>
  </fieldset>;
}
