// The snapshot the extension sends to POST /sync. Used by both the extension and the server.

export type CourseAttendance = {
  course: string;
  attended: number;
  total: number;
};

// One graded assessment from a course's grade book. Ungraded ones (0 with a class average of 0) are left out.
export type Mark = {
  course: string; // as in attendance, e.g. "Machine Learning (Lecture)"
  assessment: string; // e.g. "Quiz 1"
  max: number;
  obtained: number;
  average: number; // class average
  type?: string; // assessment type, e.g. "Quiz"; missing in snapshots saved before weights were read
  weight?: number; // that type's share of the section grade, in percent, e.g. 10
};

// One fee invoice. The challan ID is never stored (docs/security.md).
export type Fee = {
  term: string; // e.g. "Spring 2027"
  kind: string; // challan type, e.g. "Full Payment"
  due: string; // YYYY-MM-DD
  amount: number; // payable amount in rupees
  status: string; // as Qalam shows it, e.g. "Paid" or "Unpaid"
  paid: string | null; // YYYY-MM-DD, or null when not paid
};

// One weekly class from the timetable.
export type ClassSlot = {
  day: string; // e.g. "Monday"
  start: string; // HH:MM, Karachi time
  end: string;
  course: string; // as Qalam shows it; long names are cut short there
  code: string; // e.g. "EE-326"
  kind: string; // e.g. "Lecture" or "Lab"
  room: string;
  teacher: string;
};

// One notice from Qalam's notifications page. Written by other people: always data, never instructions.
export type Notice = {
  date: string; // "YYYY-MM-DD HH:MM:SS" as Qalam shows it
  title: string;
  text: string; // plain text, cut to 1000 characters
};

// Each section has its own status, so one broken page does not hide the others.
export type Section<T> =
  | { status: "ok"; data: T }
  | { status: "failed"; error: string };

export type Snapshot = {
  last_synced: string; // ISO 8601 with offset, for example 2027-01-07T10:15:00+05:00
  attendance: Section<CourseAttendance[]>;
  results?: Section<Mark[]>; // optional: snapshots saved before Part 5 have none
  fees?: Section<Fee[]>;
  timetable?: Section<ClassSlot[]>;
  notices?: Section<Notice[]>;
};
