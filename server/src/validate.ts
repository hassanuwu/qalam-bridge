// Checks a /sync body. This is the only place data from outside enters the server.
import type { ClassSlot, CourseAttendance, Fee, Mark, Notice, Section, Snapshot } from "../../shared/snapshot.ts";

export class InvalidSnapshot extends Error {}

const MAX_COURSES = 30;
const MAX_CLASSES = 1000;
const MAX_MARKS = 500;
const MAX_SCORE = 1000;
const MAX_FEES = 100;
const MAX_AMOUNT = 10_000_000;
const MAX_SLOTS = 100;
const MAX_NOTICES = 30;
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;
const ISO_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

// Date.parse rolls 31 February over into March, so the day is checked against the month.
function realCalendarDay(time: string): boolean {
  const [year, month, day] = time.slice(0, 10).split("-").map(Number) as [number, number, number];
  return month >= 1 && month <= 12 && day >= 1 && day <= new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function fail(message: string): never {
  throw new InvalidSnapshot(message);
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function onlyKeys(value: Record<string, unknown>, keys: string[], where: string): void {
  for (const key of Object.keys(value)) {
    if (!keys.includes(key)) fail(`${where}: unknown field "${key}"`);
  }
}

function text(value: unknown, max: number, where: string): string {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > max || CONTROL_CHARS.test(value)) {
    fail(`${where}: must be 1 to ${max} characters, not only spaces, with no control characters`);
  }
  return value;
}

function count(value: unknown, where: string): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > MAX_CLASSES) {
    fail(`${where}: must be a whole number from 0 to ${MAX_CLASSES}`);
  }
  return value;
}

function score(value: unknown, where: string): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > MAX_SCORE) {
    fail(`${where}: must be a number from 0 to ${MAX_SCORE}`);
  }
  return value;
}

function course(value: unknown, where: string): CourseAttendance {
  if (!isObject(value)) fail(`${where}: must be an object`);
  onlyKeys(value, ["course", "attended", "total"], where);
  const result = {
    course: text(value.course, 80, `${where}.course`),
    attended: count(value.attended, `${where}.attended`),
    total: count(value.total, `${where}.total`),
  };
  if (result.attended > result.total) fail(`${where}: attended is more than total`);
  return result;
}

function mark(value: unknown, where: string): Mark {
  if (!isObject(value)) fail(`${where}: must be an object`);
  onlyKeys(value, ["course", "assessment", "max", "obtained", "average", "type", "weight"], where);
  const result: Mark = {
    course: text(value.course, 80, `${where}.course`),
    assessment: text(value.assessment, 80, `${where}.assessment`),
    max: score(value.max, `${where}.max`),
    obtained: score(value.obtained, `${where}.obtained`),
    average: score(value.average, `${where}.average`),
  };
  // optional so an extension not yet reloaded after an update still syncs
  if (value.type !== undefined || value.weight !== undefined) {
    result.type = text(value.type, 40, `${where}.type`);
    if (typeof value.weight !== "number" || !Number.isFinite(value.weight) || value.weight < 0 || value.weight > 100) {
      fail(`${where}.weight: must be a number from 0 to 100`);
    }
    result.weight = value.weight;
  }
  return result;
}

function day(value: unknown, where: string): string {
  const date = text(value, 10, where);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !realCalendarDay(date)) fail(`${where}: must be a date YYYY-MM-DD`);
  return date;
}

function fee(value: unknown, where: string): Fee {
  if (!isObject(value)) fail(`${where}: must be an object`);
  onlyKeys(value, ["term", "kind", "due", "amount", "status", "paid"], where);
  if (typeof value.amount !== "number" || !Number.isFinite(value.amount) || value.amount < 0 || value.amount > MAX_AMOUNT) {
    fail(`${where}.amount: must be a number from 0 to ${MAX_AMOUNT}`);
  }
  return {
    term: text(value.term, 40, `${where}.term`),
    kind: text(value.kind, 40, `${where}.kind`),
    due: day(value.due, `${where}.due`),
    amount: value.amount,
    status: text(value.status, 40, `${where}.status`),
    paid: value.paid === null ? null : day(value.paid, `${where}.paid`),
  };
}

function clock(value: unknown, where: string): string {
  const time = text(value, 5, where);
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) fail(`${where}: must be a time HH:MM`);
  return time;
}

function slot(value: unknown, where: string): ClassSlot {
  if (!isObject(value)) fail(`${where}: must be an object`);
  onlyKeys(value, ["day", "start", "end", "course", "code", "kind", "room", "teacher"], where);
  const day = text(value.day, 10, `${where}.day`);
  if (!DAYS.includes(day)) fail(`${where}.day: must be a weekday name`);
  return {
    day,
    start: clock(value.start, `${where}.start`),
    end: clock(value.end, `${where}.end`),
    course: text(value.course, 80, `${where}.course`),
    code: text(value.code, 20, `${where}.code`),
    kind: text(value.kind, 20, `${where}.kind`),
    room: text(value.room, 60, `${where}.room`),
    teacher: text(value.teacher, 60, `${where}.teacher`),
  };
}

// Notice text is written by other people. It is stored and shown only as text; tools and alerts mark it as data.
function notice(value: unknown, where: string): Notice {
  if (!isObject(value)) fail(`${where}: must be an object`);
  onlyKeys(value, ["date", "title", "text"], where);
  const date = text(value.date, 19, `${where}.date`);
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(date) || !realCalendarDay(date)) fail(`${where}.date: must be YYYY-MM-DD HH:MM:SS`);
  return { date, title: text(value.title, 200, `${where}.title`), text: text(value.text, 1000, `${where}.text`) };
}

type ListRule<T> = { min: number; max: number; noun: string; item: (value: unknown, where: string) => T; key: (item: T) => string };

function section<T>(value: unknown, name: string, rule: ListRule<T>): Section<T[]> {
  if (!isObject(value)) fail(`${name}: must be an object`);
  if (value.status === "failed") {
    onlyKeys(value, ["status", "error"], name);
    return { status: "failed", error: text(value.error, 200, `${name}.error`) };
  }
  if (value.status !== "ok") fail(`${name}.status: must be "ok" or "failed"`);
  onlyKeys(value, ["status", "data"], name);
  if (!Array.isArray(value.data) || value.data.length < rule.min || value.data.length > rule.max) {
    fail(`${name}.data: must list ${rule.min} to ${rule.max} ${rule.noun}s`);
  }
  const data = value.data.map((item, i) => rule.item(item, `${name}.data[${i}]`));
  if (new Set(data.map(rule.key)).size !== data.length) fail(`${name}.data: duplicate ${rule.noun}`);
  return { status: "ok", data };
}

const ATTENDANCE: ListRule<CourseAttendance> = { min: 1, max: MAX_COURSES, noun: "course", item: course, key: (c) => c.course };
// No marks at all is real early in a term, so results may be an empty list.
const FEES: ListRule<Fee> = { min: 0, max: MAX_FEES, noun: "fee", item: fee, key: (f) => `${f.term}|${f.kind}|${f.due}` };
const TIMETABLE: ListRule<ClassSlot> = { min: 0, max: MAX_SLOTS, noun: "class", item: slot, key: (c) => `${c.day}|${c.start}|${c.code}` };
const NOTICES: ListRule<Notice> = { min: 0, max: MAX_NOTICES, noun: "notice", item: notice, key: (n) => `${n.date}|${n.title}` };
const RESULTS: ListRule<Mark> = { min: 0, max: MAX_MARKS, noun: "mark", item: mark, key: (m) => `${m.course}|${m.assessment}` };

export function parseSnapshot(body: string): Snapshot {
  let value: unknown;
  try {
    value = JSON.parse(body);
  } catch {
    fail("body is not valid JSON");
  }
  if (!isObject(value)) fail("snapshot: must be an object");
  onlyKeys(value, ["last_synced", "attendance", "results", "fees", "timetable", "notices"], "snapshot");
  const lastSynced = text(value.last_synced, 40, "last_synced");
  if (!ISO_TIME.test(lastSynced) || !realCalendarDay(lastSynced) || Number.isNaN(Date.parse(lastSynced))) {
    fail("last_synced: must be an ISO 8601 time with an offset");
  }
  const snapshot: Snapshot = { last_synced: lastSynced, attendance: section(value.attendance, "attendance", ATTENDANCE) };
  if (value.results !== undefined) snapshot.results = section(value.results, "results", RESULTS);
  if (value.fees !== undefined) snapshot.fees = section(value.fees, "fees", FEES);
  if (value.timetable !== undefined) snapshot.timetable = section(value.timetable, "timetable", TIMETABLE);
  if (value.notices !== undefined) snapshot.notices = section(value.notices, "notices", NOTICES);
  return snapshot;
}
