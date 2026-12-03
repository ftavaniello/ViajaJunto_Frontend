export type TripStatus = "PLANNING" | "CONFIRMED" | "COMPLETED";
export type TripColor = "BLUE" | "TEAL" | "GREEN" | "YELLOW" | "ORANGE" | "RED" | "PINK" | "PURPLE";
export type Trip = {
  id: string; name: string; description: string | null;
  startDate: string | null; endDate: string | null;
  status: TripStatus; color?: TripColor | null; role: "OWNER" | "EDITOR" | "VIEWER"; createdBy: string; currency: string;
};
export type TripPage = {
  data: Trip[];
  meta: { page: number; totalPages: number; total: number; hasPrevious: boolean; hasNext: boolean };
};

export const statusLabels: Record<TripStatus, string> = {
  PLANNING: "Em planejamento", CONFIRMED: "Confirmada", COMPLETED: "Concluída",
};
export const roleLabels: Record<Trip["role"], string> = {
  OWNER: "Criador", EDITOR: "Editor", VIEWER: "Visualizador",
};

/** Colour tags in the order they are offered, with their names in Portuguese. */
export const tripColorLabels: Record<TripColor, string> = {
  BLUE: "Azul", TEAL: "Turquesa", GREEN: "Verde", YELLOW: "Amarelo",
  ORANGE: "Laranja", RED: "Vermelho", PINK: "Rosa", PURPLE: "Roxo",
};
