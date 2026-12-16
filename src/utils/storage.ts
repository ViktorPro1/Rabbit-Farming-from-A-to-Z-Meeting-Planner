import type { MeetingSession } from "../types";

const MEETINGS_KEY = "krolivnytstvo_meetings_v1";
const KNOWN_LOCATIONS_KEY = "krolivnytstvo_known_locations_v1";
const ACTIVE_MEETING_ID_KEY = "krolivnytstvo_active_meeting_id_v1";

export interface StorageSaveResult {
  ok: boolean;
  error?: string;
}

export function loadMeetings(): MeetingSession[] {
  try {
    const raw = window.localStorage.getItem(MEETINGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as MeetingSession[]) : [];
  } catch {
    return [];
  }
}

export function saveMeetings(meetings: MeetingSession[]): StorageSaveResult {
  try {
    window.localStorage.setItem(MEETINGS_KEY, JSON.stringify(meetings));
    return { ok: true };
  } catch (err) {
    const isQuota =
      err instanceof DOMException &&
      (err.name === "QuotaExceededError" || err.code === 22);
    return {
      ok: false,
      error: isQuota
        ? "Пам’ять браузера заповнена. Експортуйте резервну копію JSON і видаліть старі зустрічі."
        : "Не вдалося зберегти дані у локальне сховище браузера.",
    };
  }
}

export function loadActiveMeetingId(): string | null {
  try {
    return window.localStorage.getItem(ACTIVE_MEETING_ID_KEY);
  } catch {
    return null;
  }
}

export function saveActiveMeetingId(id: string | null): void {
  try {
    if (id) {
      window.localStorage.setItem(ACTIVE_MEETING_ID_KEY, id);
    } else {
      window.localStorage.removeItem(ACTIVE_MEETING_ID_KEY);
    }
  } catch {
    // Ігноруємо помилку запису активного ідентифікатора
  }
}

export function loadKnownLocations(): string[] {
  try {
    const raw = window.localStorage.getItem(KNOWN_LOCATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
      : [];
  } catch {
    return [];
  }
}

export function saveKnownLocations(locations: string[]): StorageSaveResult {
  try {
    window.localStorage.setItem(KNOWN_LOCATIONS_KEY, JSON.stringify(locations));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Не вдалося зберегти довідник розділів у браузері.",
    };
  }
}

export interface BackupPayload {
  version: 1;
  exportedAt: string;
  project: "Кролівництво від А до Я";
  knownLocations: string[];
  meetings: MeetingSession[];
}

export function buildBackupPayload(
  meetings: MeetingSession[],
  knownLocations: string[],
): BackupPayload {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    project: "Кролівництво від А до Я",
    knownLocations,
    meetings,
  };
}

export function parseBackupPayload(jsonText: string): {
  ok: true;
  meetings: MeetingSession[];
  knownLocations: string[];
} | {
  ok: false;
  error: string;
} {
  try {
    const parsed = JSON.parse(jsonText) as Partial<BackupPayload>;
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.meetings)) {
      return {
        ok: false,
        error: "Невірний формат файлу резервної копії: відсутній список зустрічей.",
      };
    }

    const validMeetings = parsed.meetings.filter(
      (m): m is MeetingSession =>
        Boolean(m) &&
        typeof m.id === "string" &&
        typeof m.title === "string" &&
        Array.isArray(m.sections),
    );

    if (validMeetings.length === 0 && parsed.meetings.length > 0) {
      return {
        ok: false,
        error: "Записи у файлі пошкоджені або не відповідають структурі проєкту.",
      };
    }

    const validLocations = Array.isArray(parsed.knownLocations)
      ? parsed.knownLocations.filter(
          (l): l is string => typeof l === "string" && l.trim().length > 0,
        )
      : [];

    return {
      ok: true,
      meetings: validMeetings,
      knownLocations: validLocations,
    };
  } catch {
    return {
      ok: false,
      error: "Не вдалося прочитати JSON-файл. Перевірте, чи файл не пошкоджений.",
    };
  }
}
