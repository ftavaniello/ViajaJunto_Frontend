/** Types the backend emits (NOTIFICATION_TYPES). Unknown ones still render with a generic text. */
export type NotificationType =
  | "MEMBER_JOINED"
  | "MEMBER_REMOVED"
  | "MEMBER_PERMISSION_CHANGED"
  | "DESTINATION_ADDED"
  | "DESTINATION_UPDATED"
  | "DESTINATION_REMOVED"
  | "ACTIVITY_ADDED"
  | "ACTIVITY_UPDATED"
  | "ACTIVITY_REMOVED"
  | "BUDGET_CHANGED"
  | "TRIP_STATUS_CHANGED"
  | "EXPENSE_ADDED"
  | "SUBMISSION_APPROVED"
  | "SUBMISSION_REJECTED";

/** Values the backend stores to build the text (tripName, actorName, subjectId, from, to...). */
export type NotificationPayload = Record<string, string | number | boolean | null>;

export type Notification = {
  id: string;
  /** null for moderation notifications. */
  tripId: string | null;
  type: NotificationType | (string & {});
  actorId: string | null;
  payload: NotificationPayload;
  read: boolean;
  readAt: string | null;
  createdAt: string;
};

export type NotificationPage = {
  data: Notification[];
  meta: { page: number; limit: number; total: number; totalPages: number; hasNext: boolean; hasPrevious: boolean };
};

export type Result<T> = { data: T; error?: never } | { data?: never; error: string };
