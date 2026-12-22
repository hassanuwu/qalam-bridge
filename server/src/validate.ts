// Checks a /sync body. This is the only place data from outside enters the server.
import type { CourseAttendance, Section, Snapshot } from "../../shared/snapshot.ts";

export class InvalidSnapshot extends Error {}

const MAX_COURSES = 30;
const MAX_CLASSES = 1000;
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

function course(value: unknown, index: number): CourseAttendance {
  const where = `attendance.data[${index}]`;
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

function attendance(value: unknown): Section<CourseAttendance[]> {
  if (!isObject(value)) fail("attendance: must be an object");
  if (value.status === "failed") {
    onlyKeys(value, ["status", "error"], "attendance");
    return { status: "failed", error: text(value.error, 200, "attendance.error") };
  }
  if (value.status !== "ok") fail('attendance.status: must be "ok" or "failed"');
  onlyKeys(value, ["status", "data"], "attendance");
  if (!Array.isArray(value.data) || value.data.length === 0 || value.data.length > MAX_COURSES) {
    fail(`attendance.data: must list 1 to ${MAX_COURSES} courses`);
  }
  const data = value.data.map(course);
  if (new Set(data.map((c) => c.course)).size !== data.length) fail("attendance.data: duplicate course");
  return { status: "ok", data };
}

export function parseSnapshot(body: string): Snapshot {
  let value: unknown;
  try {
    value = JSON.parse(body);
  } catch {
    fail("body is not valid JSON");
  }
  if (!isObject(value)) fail("snapshot: must be an object");
  onlyKeys(value, ["last_synced", "attendance"], "snapshot");
  const lastSynced = text(value.last_synced, 40, "last_synced");
  if (!ISO_TIME.test(lastSynced) || !realCalendarDay(lastSynced) || Number.isNaN(Date.parse(lastSynced))) {
    fail("last_synced: must be an ISO 8601 time with an offset");
  }
  return { last_synced: lastSynced, attendance: attendance(value.attendance) };
}
