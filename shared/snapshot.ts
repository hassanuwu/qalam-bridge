// The snapshot the extension sends to POST /sync. Used by both the extension and the server.

export type CourseAttendance = {
  course: string;
  attended: number;
  total: number;
};

// Each section has its own status, so one broken page does not hide the others.
export type Section<T> =
  | { status: "ok"; data: T }
  | { status: "failed"; error: string };

export type Snapshot = {
  last_synced: string; // ISO 8601 with offset, for example 2027-01-07T10:15:00+05:00
  attendance: Section<CourseAttendance[]>;
};
