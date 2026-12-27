import type { ObjectId } from "mongodb";

export type ContactMessageStatus = "new" | "resolved";
export type ContactNotificationStatus =
  | "pending"
  | "sent"
  | "preview"
  | "failed"
  | "not-configured";

export type ContactMessageDocument = {
  _id: ObjectId;
  name: string | null;
  email: string;
  topic: string;
  message: string;
  status: ContactMessageStatus;
  notificationStatus: ContactNotificationStatus;
  createdAt: Date;
  updatedAt: Date;
  resolvedAt: Date | null;
  resolvedBy: string | null;
};
