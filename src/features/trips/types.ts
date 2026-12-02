export type TripStatus = "PLANNING" | "CONFIRMED" | "COMPLETED";
export type Trip = {
  id: string; name: string; description: string | null;
  startDate: string | null; endDate: string | null;
  status: TripStatus; role: "OWNER" | "EDITOR" | "VIEWER"; createdBy: string; currency: string;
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
