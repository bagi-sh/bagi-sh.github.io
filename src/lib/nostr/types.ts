export type SigType = "text" | "link" | "badge";

export interface GuestbookReply {
  id: string;
  content: string;
  pubDate: number;
}

export interface GuestbookEntry {
  id: string;
  name: string;
  sig: string;
  sigType: SigType;
  content: string;
  pubDate: number;
  reply?: GuestbookReply;
}

export interface GuestbookSnapshot {
  lastSyncedAt: number;
  entries: GuestbookEntry[];
}

export interface BlockedEventsData {
  blockedIds: string[];
}
