import React, { useEffect, useState } from "react";
import { Menu, Plus, RefreshCw } from "lucide-react";
import { ClarificationsBanner } from "./components/ClarificationsBanner";
import { ConfirmDialog } from "./components/ConfirmDialog";
import { MeetingInputForm } from "./components/MeetingInputForm";
import { Sidebar } from "./components/Sidebar";
import { SiteDirectoryModal } from "./components/SiteDirectoryModal";
import { TaskBoard } from "./components/TaskBoard";
import { DEMO_MEETING_INPUT } from "./data/demoMeeting";
import type {
  ActionTask,
  LocationStatus,
  MeetingSession,
  MergedDuplicate,
  Priority,
  ProcessMeetingResponse,
} from "./types";
import { formatMeetingAsMarkdown } from "./utils/exportMarkdown";
import {
  buildBackupPayload,
  loadActiveMeetingId,
  loadKnownLocations,
  loadMeetings,
  parseBackupPayload,
  saveActiveMeetingId,
  saveKnownLocations,
  saveMeetings,
} from "./utils/storage";

function createBlankMeeting(): MeetingSession {
  const now = new Date().toISOString();
  return {
    id: `mtg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    title: "",
    date: now.slice(0, 10),
    topicsInput: "",
    meetingContext: "",
    summary: "",
    mergedDuplicates: [],
    clarifications: [],
    sections: [],
    createdAt: now,
    updatedAt: now,
  };
}

function resolveLocationStatus(
  currentStatus: LocationStatus,
  targetLocation: string,
  knownLocations: string[],
): LocationStatus {
  if (knownLocations.length > 0) {
    const targetLower = targetLocation.trim().toLowerCase();
    const matched = knownLocations.some((loc) => {
      const candidate = loc.trim().toLowerCase();
      return candidate === targetLower || targetLower.includes(candidate);
    });
    if (matched) return "confirmed";
  }
  return currentStatus === "new_section" ? "new_section" : "estimated";
}

type PendingConfirm =
  | { type: "delete_meeting"; meeting: MeetingSession }
  | { type: "delete_task"; sectionId: string; task: ActionTask }
  | {
      type: "import_backup";
      meetings: MeetingSession[];
      knownLocations: string[];
    };

export default function App() {
  const [meetings, setMeetings] = useState<MeetingSession[]>(() => loadMeetings());
  const [knownLocations, setKnownLocations] = useState<string[]>(() =>
    loadKnownLocations(),
  );
  const [activeMeeting, setActiveMeeting] = useState<MeetingSession>(() => {
    const saved = loadMeetings();
    const savedActiveId = loadActiveMeetingId();
    if (savedActiveId) {
      const found = saved.find((m) => m.id === savedActiveId);
      if (found) return found;
    }
    return saved[0] ?? createBlankMeeting();
  });

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [formCollapsed, setFormCollapsed] = useState<boolean>(() => {
    const saved = loadMeetings();
    const savedActiveId = loadActiveMeetingId();
    const current =
      saved.find((m) => m.id === savedActiveId) ?? saved[0] ?? null;
    return Boolean(current && current.sections.length > 0);
  });

  const [isProcessing, setIsProcessing] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  const persistSession = (nextSession: MeetingSession, addToHistory = true) => {
    const updated: MeetingSession = {
      ...nextSession,
      updatedAt: new Date().toISOString(),
    };
    setActiveMeeting(updated);
    saveActiveMeetingId(updated.id);

    const hasContent =
      updated.title.trim().length > 0 ||
      updated.topicsInput.trim().length > 0 ||
      updated.sections.length > 0;

    if (!addToHistory && !hasContent) return;

    setMeetings((prev) => {
      const exists = prev.some((m) => m.id === updated.id);
      const nextList = exists
        ? prev.map((m) => (m.id === updated.id ? updated : m))
        : [updated, ...prev];

      const res = saveMeetings(nextList);
      if (!res.ok && res.error) {
        showToast(res.error);
      }
      return nextList;
    });
  };

  const handleSelectMeeting = (id: string) => {
    const found = meetings.find((m) => m.id === id);
    if (!found) return;
    setActiveMeeting(found);
    saveActiveMeetingId(found.id);
    setFormCollapsed(found.sections.length > 0);
    setValidationError(null);
    setApiError(null);
  };

  const handleNewMeeting = () => {
    const fresh = createBlankMeeting();
    setActiveMeeting(fresh);
    saveActiveMeetingId(fresh.id);
    setFormCollapsed(false);
    setValidationError(null);
    setApiError(null);
  };

  const handleLoadDemo = () => {
    const updated: MeetingSession = {
      ...activeMeeting,
      title: DEMO_MEETING_INPUT.title,
      date: DEMO_MEETING_INPUT.date,
      topicsInput: DEMO_MEETING_INPUT.topicsInput,
      meetingContext: DEMO_MEETING_INPUT.meetingContext,
    };
    persistSession(updated);
    setValidationError(null);
    setApiError(null);
  };

  const runProcessing = async () => {
    const trimmedTopics = activeMeeting.topicsInput.trim();
    if (trimmedTopics.length < 3) {
      setValidationError(
        "Введіть щонайменше одну нову тему (мінімум 3 символи), щоб сформувати завдання.",
      );
      return;
    }

    setValidationError(null);
    setApiError(null);
    setIsProcessing(true);

    try {
      const res = await fetch("/api/meetings/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: activeMeeting.title.trim() || "Робоча зустріч",
          date: activeMeeting.date,
          topicsInput: trimmedTopics,
          meetingContext: activeMeeting.meetingContext.trim(),
          knownLocations,
        }),
      });

      const data = (await res.json()) as ProcessMeetingResponse & {
        error?: string;
      };

      if (!res.ok) {
        setApiError(
          data.error || "Не вдалося обробити зустріч. Спробуйте ще раз.",
        );
        return;
      }

      const nextSession: MeetingSession = {
        ...activeMeeting,
        title: activeMeeting.title.trim() || "Робоча зустріч",
        summary: data.summary,
        mergedDuplicates: data.mergedDuplicates,
        clarifications: data.clarifications,
        sections: data.sections,
      };
      persistSession(nextSession, true);
      setFormCollapsed(true);
      showToast("Перелік завдань сформовано");
    } catch {
      setApiError(
        "Помилка з’єднання із сервером. Ваші вхідні нотатки збережено — спробуйте ще раз.",
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    void runProcessing();
  };

  const handleToggleClarification = (id: string) => {
    const nextClarifications = activeMeeting.clarifications.map((c) =>
      c.id === id ? { ...c, resolved: !c.resolved } : c,
    );
    persistSession({ ...activeMeeting, clarifications: nextClarifications });
  };

  const handleUnmergeDuplicate = (dup: MergedDuplicate) => {
    const restoredLines = dup.originalInputs.join("\n");
    const nextTopics = activeMeeting.topicsInput.includes(restoredLines)
      ? activeMeeting.topicsInput
      : `${activeMeeting.topicsInput.trim()}\n\n# Роз’єднані теми для повторної перевірки:\n${restoredLines}`.trim();

    persistSession({
      ...activeMeeting,
      topicsInput: nextTopics,
      mergedDuplicates: activeMeeting.mergedDuplicates.filter(
        (d) => d.id !== dup.id,
      ),
    });
    setFormCollapsed(false);
    showToast("Теми повернуто до форми вводу для окремого опрацювання");
  };

  const handleToggleTask = (sectionId: string, taskId: string) => {
    const nextSections = activeMeeting.sections.map((sec) => {
      if (sec.id !== sectionId) return sec;
      return {
        ...sec,
        tasks: sec.tasks.map((t) =>
          t.id === taskId ? { ...t, completed: !t.completed } : t,
        ),
      };
    });
    persistSession({ ...activeMeeting, sections: nextSections });
  };

  const handleAddTask = (
    sectionId: string,
    payload: {
      action: string;
      targetLocation: string;
      priority: Priority;
      role?: string;
      dueHint?: string;
    },
  ) => {
    const nextSections = activeMeeting.sections.map((sec) => {
      if (sec.id !== sectionId) return sec;
      const newTask: ActionTask = {
        id: `tsk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        order: sec.tasks.length + 1,
        topicGroup: sec.name,
        action: payload.action,
        targetLocation: payload.targetLocation,
        locationStatus: resolveLocationStatus(
          "estimated",
          payload.targetLocation,
          knownLocations,
        ),
        role: payload.role,
        dueHint: payload.dueHint,
        priority: payload.priority,
        requiresFactCheck: false,
        requiresChangeConfirmation: false,
        completed: false,
      };
      return { ...sec, tasks: [...sec.tasks, newTask] };
    });
    persistSession({ ...activeMeeting, sections: nextSections });
    showToast("Задачу додано до розділу");
  };

  const handleUpdateTask = (
    sectionId: string,
    taskId: string,
    updates: Partial<ActionTask>,
  ) => {
    const nextSections = activeMeeting.sections.map((sec) => {
      if (sec.id !== sectionId) return sec;
      return {
        ...sec,
        tasks: sec.tasks.map((t) => {
          if (t.id !== taskId) return t;
          const nextLocation = updates.targetLocation ?? t.targetLocation;
          return {
            ...t,
            ...updates,
            locationStatus: resolveLocationStatus(
              t.locationStatus,
              nextLocation,
              knownLocations,
            ),
          };
        }),
      };
    });
    persistSession({ ...activeMeeting, sections: nextSections });
    showToast("Зміни збережено");
  };

  const handleMoveTask = (
    sectionId: string,
    taskId: string,
    direction: "up" | "down",
  ) => {
    const nextSections = activeMeeting.sections.map((sec) => {
      if (sec.id !== sectionId) return sec;
      const idx = sec.tasks.findIndex((t) => t.id === taskId);
      if (idx === -1) return sec;
      const targetIdx = direction === "up" ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= sec.tasks.length) return sec;

      const copy = [...sec.tasks];
      const [moved] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, moved);
      return {
        ...sec,
        tasks: copy.map((t, i) => ({ ...t, order: i + 1 })),
      };
    });
    persistSession({ ...activeMeeting, sections: nextSections });
  };

  const handleSaveDirectory = (nextLocations: string[]) => {
    setKnownLocations(nextLocations);
    saveKnownLocations(nextLocations);

    // Оновлюємо статус верифікації локацій у поточній та збережених зустрічах
    const reverify = (session: MeetingSession): MeetingSession => ({
      ...session,
      sections: session.sections.map((sec) => ({
        ...sec,
        tasks: sec.tasks.map((t) => ({
          ...t,
          locationStatus: resolveLocationStatus(
            t.locationStatus,
            t.targetLocation,
            nextLocations,
          ),
        })),
      })),
    });

    const updatedActive = reverify(activeMeeting);
    setActiveMeeting(updatedActive);
    setMeetings((prev) => {
      const updatedList = prev.map(reverify);
      saveMeetings(updatedList);
      return updatedList;
    });
  };

  const handleCopyMarkdown = async () => {
    const md = formatMeetingAsMarkdown(activeMeeting);
    try {
      await navigator.clipboard.writeText(md);
      showToast("Перелік у форматі Markdown скопійовано");
    } catch {
      showToast("Не вдалося скопіювати. Скористайтеся кнопкою «Завантажити .md».");
    }
  };

  const handleDownloadMarkdown = () => {
    const md = formatMeetingAsMarkdown(activeMeeting);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const safeDate = activeMeeting.date || new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `krolivnytstvo-plan-${safeDate}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("Файл .md завантажено");
  };

  const handleExportBackup = () => {
    const payload = buildBackupPayload(meetings, knownLocations);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `krolivnytstvo-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("Резервну копію JSON збережено");
  };

  const handleImportBackupFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      const parsed = parseBackupPayload(text);
      if (!parsed.ok) {
        showToast(parsed.error);
        return;
      }
      setPendingConfirm({
        type: "import_backup",
        meetings: parsed.meetings,
        knownLocations: parsed.knownLocations,
      });
    };
    reader.onerror = () => {
      showToast("Не вдалося прочитати вибраний файл.");
    };
    reader.readAsText(file);
  };

  const handleConfirmPending = () => {
    if (!pendingConfirm) return;

    if (pendingConfirm.type === "delete_meeting") {
      const targetId = pendingConfirm.meeting.id;
      const nextList = meetings.filter((m) => m.id !== targetId);
      setMeetings(nextList);
      saveMeetings(nextList);

      if (activeMeeting.id === targetId) {
        const nextActive = nextList[0] ?? createBlankMeeting();
        setActiveMeeting(nextActive);
        saveActiveMeetingId(nextActive.id);
        setFormCollapsed(nextActive.sections.length > 0);
      }
      showToast("Зустріч видалено з локальної історії");
    } else if (pendingConfirm.type === "delete_task") {
      const { sectionId, task } = pendingConfirm;
      const nextSections = activeMeeting.sections
        .map((sec) => {
          if (sec.id !== sectionId) return sec;
          const remaining = sec.tasks
            .filter((t) => t.id !== task.id)
            .map((t, idx) => ({ ...t, order: idx + 1 }));
          return { ...sec, tasks: remaining };
        })
        .filter((sec) => sec.tasks.length > 0);

      persistSession({ ...activeMeeting, sections: nextSections });
      showToast("Задачу видалено");
    } else if (pendingConfirm.type === "import_backup") {
      const existingIds = new Set(meetings.map((m) => m.id));
      const mergedMeetings = [
        ...meetings,
        ...pendingConfirm.meetings.filter((m) => !existingIds.has(m.id)),
      ];
      const mergedLocs = Array.from(
        new Set([...knownLocations, ...pendingConfirm.knownLocations]),
      );

      setMeetings(mergedMeetings);
      saveMeetings(mergedMeetings);
      setKnownLocations(mergedLocs);
      saveKnownLocations(mergedLocs);

      if (mergedMeetings.length > 0 && activeMeeting.sections.length === 0) {
        setActiveMeeting(mergedMeetings[0]);
        saveActiveMeetingId(mergedMeetings[0].id);
        setFormCollapsed(mergedMeetings[0].sections.length > 0);
      }
      showToast(
        `Імпортовано записів: ${pendingConfirm.meetings.length}`,
      );
    }

    setPendingConfirm(null);
  };

  const confirmDialogConfig = (() => {
    if (!pendingConfirm) return null;
    if (pendingConfirm.type === "delete_meeting") {
      return {
        title: "Видалити зустріч?",
        description: `Запис «${
          pendingConfirm.meeting.title || "Зустріч без назви"
        }» та всі сформовані в ньому задачі буде видалено з поточного браузера.`,
        confirmLabel: "Видалити зустріч",
        danger: true,
      };
    }
    if (pendingConfirm.type === "delete_task") {
      return {
        title: "Видалити задачу зі списку?",
        description: `Ви збираєтесь видалити задачу: «${pendingConfirm.task.action}». Цю дію не можна скасувати.`,
        confirmLabel: "Видалити задачу",
        danger: true,
      };
    }
    return {
      title: "Імпортувати резервну копію JSON?",
      description: `У файлі знайдено ${pendingConfirm.meetings.length} зустріч(ей). Нові записи буде додано до вашої поточної локальної історії без перезапису наявних.`,
      confirmLabel: "Імпортувати записи",
      danger: false,
    };
  })();

  const hasGeneratedPlan = activeMeeting.sections.length > 0;

  return (
    <div className="flex min-h-screen bg-[#FAF9F6] text-[#1C1F1D]">
      <Sidebar
        meetings={meetings}
        activeMeetingId={activeMeeting.id}
        knownLocationsCount={knownLocations.length}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onSelectMeeting={handleSelectMeeting}
        onNewMeeting={handleNewMeeting}
        onRequestDeleteMeeting={(meeting) =>
          setPendingConfirm({ type: "delete_meeting", meeting })
        }
        onOpenDirectory={() => setDirectoryOpen(true)}
        onExportBackup={handleExportBackup}
        onImportBackupFile={handleImportBackupFile}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#E5E2DA] bg-[#FAF9F6]/95 px-5 backdrop-blur-sm md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="rounded-lg border border-[#E5E2DA] bg-white p-2 text-[#1C1F1D] md:hidden"
              aria-label="Відкрити історію зустрічей"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden font-medium text-[#5C635E] sm:inline whitespace-nowrap">
                Проєкт «Кролівництво від А до Я»
              </span>
              <span className="hidden text-[#C5C0B5] sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="truncate font-[var(--font-display)] text-base font-semibold text-[#1C1F1D]">
                {activeMeeting.title.trim() || "Нова зустріч"}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={handleNewMeeting}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#E5E2DA] bg-white px-3.5 py-2 text-xs font-medium text-[#1C1F1D] transition-colors hover:bg-[#F3F1EC] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Нова зустріч</span>
          </button>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 p-5 md:p-8">
          <MeetingInputForm
            title={activeMeeting.title}
            date={activeMeeting.date}
            topicsInput={activeMeeting.topicsInput}
            meetingContext={activeMeeting.meetingContext}
            hasGeneratedPlan={hasGeneratedPlan}
            collapsed={formCollapsed}
            isProcessing={isProcessing}
            validationError={validationError}
            onChangeTitle={(val) =>
              persistSession({ ...activeMeeting, title: val }, false)
            }
            onChangeDate={(val) =>
              persistSession({ ...activeMeeting, date: val }, false)
            }
            onChangeTopics={(val) =>
              persistSession({ ...activeMeeting, topicsInput: val }, false)
            }
            onChangeContext={(val) =>
              persistSession({ ...activeMeeting, meetingContext: val }, false)
            }
            onToggleCollapse={() => setFormCollapsed((prev) => !prev)}
            onLoadDemo={handleLoadDemo}
            onSubmit={handleSubmitForm}
          />

          {apiError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-5 py-4 text-sm text-[#991B1B]"
            >
              <span>{apiError}</span>
              <button
                type="button"
                onClick={() => void runProcessing()}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#FCA5A5] bg-white px-3.5 py-1.5 text-xs font-medium text-[#991B1B] hover:bg-[#FEE2E2] whitespace-nowrap shrink-0"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Спробувати ще раз</span>
              </button>
            </div>
          )}

          {isProcessing && (
            <div
              aria-busy="true"
              className="space-y-4 rounded-xl border border-[#E5E2DA] bg-white p-6"
            >
              <div className="h-5 w-64 animate-pulse rounded bg-[#F3F1EC]" />
              <div className="h-4 w-full max-w-xl animate-pulse rounded bg-[#F3F1EC]" />
              <div className="space-y-3 pt-4">
                <div className="h-12 w-full animate-pulse rounded-lg bg-[#FAF9F6]" />
                <div className="h-12 w-full animate-pulse rounded-lg bg-[#FAF9F6]" />
                <div className="h-12 w-full animate-pulse rounded-lg bg-[#FAF9F6]" />
              </div>
            </div>
          )}

          {!isProcessing && hasGeneratedPlan && (
            <>
              <ClarificationsBanner
                clarifications={activeMeeting.clarifications}
                mergedDuplicates={activeMeeting.mergedDuplicates}
                onToggleClarification={handleToggleClarification}
                onUnmergeDuplicate={handleUnmergeDuplicate}
              />

              <TaskBoard
                summary={activeMeeting.summary}
                sections={activeMeeting.sections}
                onToggleTask={handleToggleTask}
                onAddTask={handleAddTask}
                onUpdateTask={handleUpdateTask}
                onMoveTask={handleMoveTask}
                onRequestDeleteTask={(sectionId, task) =>
                  setPendingConfirm({ type: "delete_task", sectionId, task })
                }
                onCopyMarkdown={() => void handleCopyMarkdown()}
                onDownloadMarkdown={handleDownloadMarkdown}
              />
            </>
          )}

          {!isProcessing && !hasGeneratedPlan && !apiError && (
            <div className="rounded-xl border border-dashed border-[#D6D2C7] bg-white/60 px-6 py-10 text-center">
              <h2 className="text-base font-semibold text-[#1C1F1D]">
                План завдань з’явиться тут після обробки зустрічі
              </h2>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#5C635E]">
                Застосунок автоматично визначить розділи («Розведення», «Харчування», «Ветеринарія» тощо), розіб’є кожну тему на 2–4 послідовні кроки та винесе суперечності в окремий список уточнень.
              </p>
              <button
                type="button"
                onClick={handleLoadDemo}
                className="mt-4 min-h-10 rounded-lg border border-[#E5E2DA] bg-white px-4 py-2 text-xs font-medium text-[#1C1F1D] transition-colors hover:bg-[#F3F1EC]"
              >
                Завантажити приклад планерки
              </button>
            </div>
          )}
        </main>
      </div>

      <SiteDirectoryModal
        open={directoryOpen}
        locations={knownLocations}
        onClose={() => setDirectoryOpen(false)}
        onSaveLocations={handleSaveDirectory}
      />

      {confirmDialogConfig && (
        <ConfirmDialog
          open={Boolean(pendingConfirm)}
          title={confirmDialogConfig.title}
          description={confirmDialogConfig.description}
          confirmLabel={confirmDialogConfig.confirmLabel}
          danger={confirmDialogConfig.danger}
          onConfirm={handleConfirmPending}
          onCancel={() => setPendingConfirm(null)}
        />
      )}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-lg border border-[#2D5A3D]/20 bg-[#1C1F1D] px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
