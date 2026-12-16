import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import type {
  ActionTask,
  Priority,
  ProjectSection,
  TaskFilterStatus,
} from "../types";

interface TaskBoardProps {
  summary: string;
  sections: ProjectSection[];
  onToggleTask: (sectionId: string, taskId: string) => void;
  onAddTask: (
    sectionId: string,
    payload: {
      action: string;
      targetLocation: string;
      priority: Priority;
      role?: string;
      dueHint?: string;
    },
  ) => void;
  onUpdateTask: (
    sectionId: string,
    taskId: string,
    updates: Partial<ActionTask>,
  ) => void;
  onMoveTask: (sectionId: string, taskId: string, direction: "up" | "down") => void;
  onRequestDeleteTask: (sectionId: string, task: ActionTask) => void;
  onCopyMarkdown: () => void;
  onDownloadMarkdown: () => void;
}

const PRIORITY_LABELS: Record<Priority, string> = {
  high: "Високий пріоритет",
  medium: "Середній пріоритет",
  normal: "Звичайний пріоритет",
};

export const TaskBoard: React.FC<TaskBoardProps> = ({
  summary,
  sections,
  onToggleTask,
  onAddTask,
  onUpdateTask,
  onMoveTask,
  onRequestDeleteTask,
  onCopyMarkdown,
  onDownloadMarkdown,
}) => {
  const [statusFilter, setStatusFilter] = useState<TaskFilterStatus>("all");
  const [sectionFilter, setSectionFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editAction, setEditAction] = useState("");
  const [editLocation, setEditLocation] = useState("");
  const [editRole, setEditRole] = useState("");
  const [editDue, setEditDue] = useState("");
  const [editPriority, setEditPriority] = useState<Priority>("normal");

  const [addingToSectionId, setAddingToSectionId] = useState<string | null>(null);
  const [newAction, setNewAction] = useState("");
  const [newLocation, setNewLocation] = useState("");
  const [newRole, setNewRole] = useState("");
  const [newDue, setNewDue] = useState("");
  const [newPriority, setNewPriority] = useState<Priority>("normal");

  const totalTasks = sections.reduce((sum, s) => sum + s.tasks.length, 0);
  const completedTasks = sections.reduce(
    (sum, s) => sum + s.tasks.filter((t) => t.completed).length,
    0,
  );
  const pct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const startEdit = (task: ActionTask) => {
    setEditingTaskId(task.id);
    setEditAction(task.action);
    setEditLocation(task.targetLocation);
    setEditRole(task.role || "");
    setEditDue(task.dueHint || "");
    setEditPriority(task.priority);
  };

  const saveEdit = (sectionId: string, taskId: string) => {
    if (!editAction.trim()) return;
    onUpdateTask(sectionId, taskId, {
      action: editAction.trim(),
      targetLocation: editLocation.trim() || "Без уточненої локації",
      role: editRole.trim() || undefined,
      dueHint: editDue.trim() || undefined,
      priority: editPriority,
    });
    setEditingTaskId(null);
  };

  const handleCreateTask = (e: React.FormEvent, sectionId: string, sectionName: string) => {
    e.preventDefault();
    if (!newAction.trim()) return;
    onAddTask(sectionId, {
      action: newAction.trim(),
      targetLocation: newLocation.trim() || sectionName,
      priority: newPriority,
      role: newRole.trim() || undefined,
      dueHint: newDue.trim() || undefined,
    });
    setNewAction("");
    setNewLocation("");
    setNewRole("");
    setNewDue("");
    setNewPriority("normal");
    setAddingToSectionId(null);
  };

  const visibleSections = sections
    .filter((sec) => sectionFilter === "all" || sec.id === sectionFilter)
    .map((sec) => {
      const filteredTasks = sec.tasks.filter((t) => {
        if (statusFilter === "active" && t.completed) return false;
        if (statusFilter === "completed" && !t.completed) return false;
        if (statusFilter === "factcheck" && !t.requiresFactCheck) return false;
        if (statusFilter === "confirmation" && !t.requiresChangeConfirmation) return false;

        const q = searchQuery.trim().toLowerCase();
        if (!q) return true;
        return (
          t.action.toLowerCase().includes(q) ||
          t.targetLocation.toLowerCase().includes(q) ||
          t.topicGroup.toLowerCase().includes(q) ||
          (t.role || "").toLowerCase().includes(q)
        );
      });
      return { ...sec, tasks: filteredTasks };
    })
    .filter((sec) => sec.tasks.length > 0 || addingToSectionId === sec.id);

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-[#E5E2DA] bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-lg font-semibold text-[#1C1F1D]">
                Упорядкований перелік завдань
              </h2>
              <span className="font-mono text-xs tabular-nums text-[#5C635E]">
                Виконано {completedTasks} із {totalTasks} ({pct}%)
              </span>
            </div>
            {summary && (
              <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-[#5C635E]">
                {summary}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onCopyMarkdown}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#2D5A3D] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#234730] whitespace-nowrap shrink-0"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>Копіювати Markdown</span>
            </button>
            <button
              type="button"
              onClick={onDownloadMarkdown}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#E5E2DA] bg-white px-3.5 py-2 text-xs font-medium text-[#1C1F1D] transition-colors hover:bg-[#F3F1EC] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Завантажити .md</span>
            </button>
          </div>
        </div>

        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#F3F1EC]">
          <div
            className="h-full bg-[#2D5A3D] transition-all duration-200"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E2DA] pt-4">
          <div
            role="tablist"
            aria-label="Фільтр статусу завдань"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F3F1EC] p-1"
          >
            {(
              [
                ["all", "Усі"],
                ["active", "В роботі"],
                ["completed", "Виконані"],
                ["factcheck", "Фактчекінг"],
                ["confirmation", "Підтвердження змін"],
              ] as Array<[TaskFilterStatus, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={statusFilter === key}
                onClick={() => setStatusFilter(key)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === key
                    ? "bg-white text-[#1C1F1D] shadow-sm"
                    : "text-[#5C635E] hover:text-[#1C1F1D]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={sectionFilter}
              onChange={(e) => setSectionFilter(e.target.value)}
              aria-label="Фільтр за розділом"
              className="min-h-10 rounded-lg border border-[#E5E2DA] bg-[#FAF9F6] px-3 py-1.5 text-xs font-medium text-[#1C1F1D] focus:border-[#2D5A3D] focus:outline-none"
            >
              <option value="all">Усі розділи ({sections.length})</option>
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {String(s.order).padStart(2, "0")}. {s.name}
                </option>
              ))}
            </select>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C635E]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Пошук у задачах..."
                className="min-h-10 w-48 rounded-lg border border-[#E5E2DA] bg-[#FAF9F6] py-1.5 pl-8 pr-3 text-xs text-[#1C1F1D] placeholder:text-[#8A918C] focus:border-[#2D5A3D] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {visibleSections.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#D6D2C7] bg-white px-6 py-10 text-center">
          <p className="text-sm font-medium text-[#1C1F1D]">
            За вибраними фільтрами завдань не знайдено.
          </p>
          <button
            type="button"
            onClick={() => {
              setStatusFilter("all");
              setSectionFilter("all");
              setSearchQuery("");
            }}
            className="mt-3 min-h-10 rounded-lg border border-[#E5E2DA] bg-[#FAF9F6] px-4 py-2 text-xs font-medium text-[#1C1F1D] hover:bg-[#F3F1EC]"
          >
            Скинути фільтри
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleSections.map((section) => {
            const secDone = section.tasks.filter((t) => t.completed).length;

            return (
              <section
                key={section.id}
                className="overflow-hidden rounded-xl border border-[#E5E2DA] bg-white"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E2DA] bg-[#FAF9F6]/70 px-5 py-3.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-sm font-semibold tabular-nums text-[#2D5A3D]">
                        {String(section.order).padStart(2, "0")}.
                      </span>
                      <h3 className="text-base font-semibold text-[#1C1F1D]">
                        {section.name}
                      </h3>
                      <span className="font-mono text-xs tabular-nums text-[#5C635E]">
                        {secDone}/{section.tasks.length}
                      </span>
                    </div>
                    {section.focusNote && (
                      <p className="mt-0.5 text-xs text-[#5C635E]">
                        {section.focusNote}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setAddingToSectionId(
                        addingToSectionId === section.id ? null : section.id,
                      )
                    }
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#E5E2DA] bg-white px-3 py-1.5 text-xs font-medium text-[#1C1F1D] transition-colors hover:bg-[#F3F1EC] whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Додати задачу</span>
                  </button>
                </div>

                {addingToSectionId === section.id && (
                  <form
                    onSubmit={(e) => handleCreateTask(e, section.id, section.name)}
                    className="border-b border-[#E5E2DA] bg-[#FAF9F6] p-4"
                  >
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      <input
                        type="text"
                        required
                        value={newAction}
                        onChange={(e) => setNewAction(e.target.value)}
                        placeholder="Що зробити (коротко і по суті)"
                        className="min-h-10 rounded-lg border border-[#E5E2DA] bg-white px-3 py-2 text-sm text-[#1C1F1D] focus:border-[#2D5A3D] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={newLocation}
                        onChange={(e) => setNewLocation(e.target.value)}
                        placeholder={`Де внести зміни (за замовч.: ${section.name})`}
                        className="min-h-10 rounded-lg border border-[#E5E2DA] bg-white px-3 py-2 text-sm text-[#1C1F1D] focus:border-[#2D5A3D] focus:outline-none"
                      />
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <input
                        type="text"
                        value={newRole}
                        onChange={(e) => setNewRole(e.target.value)}
                        placeholder="Роль (опційно)"
                        className="min-h-9 w-40 rounded-lg border border-[#E5E2DA] bg-white px-3 py-1.5 text-xs text-[#1C1F1D] focus:border-[#2D5A3D] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={newDue}
                        onChange={(e) => setNewDue(e.target.value)}
                        placeholder="Дедлайн (опційно)"
                        className="min-h-9 w-40 rounded-lg border border-[#E5E2DA] bg-white px-3 py-1.5 text-xs text-[#1C1F1D] focus:border-[#2D5A3D] focus:outline-none"
                      />
                      <select
                        value={newPriority}
                        onChange={(e) => setNewPriority(e.target.value as Priority)}
                        className="min-h-9 rounded-lg border border-[#E5E2DA] bg-white px-3 py-1.5 text-xs text-[#1C1F1D]"
                      >
                        <option value="high">Високий пріоритет</option>
                        <option value="medium">Середній пріоритет</option>
                        <option value="normal">Звичайний пріоритет</option>
                      </select>

                      <div className="ml-auto flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setAddingToSectionId(null)}
                          className="min-h-9 rounded-lg border border-[#E5E2DA] bg-white px-3 py-1.5 text-xs font-medium text-[#5C635E] hover:text-[#1C1F1D]"
                        >
                          Скасувати
                        </button>
                        <button
                          type="submit"
                          className="min-h-9 rounded-lg bg-[#2D5A3D] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#234730]"
                        >
                          Зберегти задачу
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                <ul className="divide-y divide-[#E5E2DA]">
                  {section.tasks.map((task, idx) => {
                    const isEditing = editingTaskId === task.id;

                    return (
                      <li
                        key={task.id}
                        className={`px-5 py-3.5 transition-colors ${
                          task.completed ? "bg-[#FAF9F6]/60" : "hover:bg-[#FAF9F6]/40"
                        }`}
                      >
                        {isEditing ? (
                          <div className="space-y-3">
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                              <input
                                type="text"
                                value={editAction}
                                onChange={(e) => setEditAction(e.target.value)}
                                className="min-h-10 rounded-lg border border-[#E5E2DA] bg-white px-3 py-2 text-sm text-[#1C1F1D] focus:border-[#2D5A3D] focus:outline-none"
                              />
                              <input
                                type="text"
                                value={editLocation}
                                onChange={(e) => setEditLocation(e.target.value)}
                                className="min-h-10 rounded-lg border border-[#E5E2DA] bg-white px-3 py-2 text-sm text-[#1C1F1D] focus:border-[#2D5A3D] focus:outline-none"
                              />
                            </div>
                            <div className="flex flex-wrap items-center gap-2.5">
                              <input
                                type="text"
                                value={editRole}
                                onChange={(e) => setEditRole(e.target.value)}
                                placeholder="Роль"
                                className="min-h-9 w-36 rounded-lg border border-[#E5E2DA] bg-white px-3 py-1.5 text-xs"
                              />
                              <input
                                type="text"
                                value={editDue}
                                onChange={(e) => setEditDue(e.target.value)}
                                placeholder="Дедлайн"
                                className="min-h-9 w-36 rounded-lg border border-[#E5E2DA] bg-white px-3 py-1.5 text-xs"
                              />
                              <select
                                value={editPriority}
                                onChange={(e) =>
                                  setEditPriority(e.target.value as Priority)
                                }
                                className="min-h-9 rounded-lg border border-[#E5E2DA] bg-white px-3 py-1.5 text-xs"
                              >
                                <option value="high">Високий</option>
                                <option value="medium">Середній</option>
                                <option value="normal">Звичайний</option>
                              </select>
                              <div className="ml-auto flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingTaskId(null)}
                                  className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#E5E2DA] bg-white px-3 py-1.5 text-xs text-[#5C635E]"
                                >
                                  <X className="h-3.5 w-3.5" />
                                  <span>Скасувати</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => saveEdit(section.id, task.id)}
                                  className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-[#2D5A3D] px-3 py-1.5 text-xs font-medium text-white"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  <span>Зберегти</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-start gap-3.5">
                            <button
                              type="button"
                              onClick={() => onToggleTask(section.id, task.id)}
                              aria-label={
                                task.completed
                                  ? `Позначити невиконаним: ${task.action}`
                                  : `Позначити виконаним: ${task.action}`
                              }
                              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                                task.completed
                                  ? "border-[#2D5A3D] bg-[#2D5A3D] text-white"
                                  : "border-[#C5C0B5] bg-white hover:border-[#2D5A3D]"
                              }`}
                            >
                              {task.completed && <Check className="h-3.5 w-3.5" />}
                            </button>

                            <span className="mt-0.5 w-6 shrink-0 font-mono text-xs tabular-nums text-[#8A918C]">
                              {String(task.order).padStart(2, "0")}
                            </span>

                            <div className="min-w-0 flex-1">
                              <p
                                className={`text-sm font-medium leading-snug ${
                                  task.completed
                                    ? "text-[#8A918C] line-through"
                                    : "text-[#1C1F1D]"
                                }`}
                              >
                                {task.action}
                              </p>

                              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5C635E]">
                                <span>
                                  Де:{" "}
                                  <strong className="font-medium text-[#1C1F1D]">
                                    {task.targetLocation}
                                  </strong>
                                </span>
                                <span aria-hidden="true">·</span>
                                <span
                                  className={
                                    task.locationStatus === "confirmed"
                                      ? "text-[#2D5A3D]"
                                      : "text-[#92400E]"
                                  }
                                >
                                  {task.locationStatus === "confirmed"
                                    ? "Локацію підтверджено в довіднику"
                                    : task.locationStatus === "new_section"
                                      ? "Потенційно новий розділ"
                                      : "Орієнтовна локація — звірити з картою сайту"}
                                </span>

                                {task.topicGroup && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>Тема: {task.topicGroup}</span>
                                  </>
                                )}
                                {task.adjacentSection && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>Суміжно: {task.adjacentSection}</span>
                                  </>
                                )}
                                {task.role && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>Роль: {task.role}</span>
                                  </>
                                )}
                                {task.dueHint && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono tabular-nums">
                                      Дедлайн: {task.dueHint}
                                    </span>
                                  </>
                                )}
                                {task.priority !== "normal" && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span
                                      className={`font-medium ${
                                        task.priority === "high"
                                          ? "text-[#B91C1C]"
                                          : "text-[#B45309]"
                                      }`}
                                    >
                                      {PRIORITY_LABELS[task.priority]}
                                    </span>
                                  </>
                                )}
                              </div>

                              {(task.requiresFactCheck || task.requiresChangeConfirmation) && (
                                <div className="mt-2 flex flex-col gap-1 text-xs">
                                  {task.requiresFactCheck && (
                                    <div className="inline-flex items-center gap-1.5 text-[#92400E]">
                                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                                      <span>
                                        Потребує фактчекінгу:{" "}
                                        {task.factCheckReason ||
                                          "звірити фахові норми"}
                                      </span>
                                    </div>
                                  )}
                                  {task.requiresChangeConfirmation && (
                                    <div className="inline-flex items-center gap-1.5 text-[#B91C1C]">
                                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                                      <span>
                                        Підтвердити зміни (AGENTS.md):{" "}
                                        {task.changeConfirmationReason ||
                                          "заміна або видалення наявних даних"}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => onMoveTask(section.id, task.id, "up")}
                                disabled={idx === 0}
                                title="Підняти вище"
                                aria-label="Підняти задачу вище"
                                className="rounded p-1.5 text-[#5C635E] transition-colors hover:bg-[#F3F1EC] hover:text-[#1C1F1D] disabled:opacity-30"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onMoveTask(section.id, task.id, "down")}
                                disabled={idx === section.tasks.length - 1}
                                title="Опустити нижче"
                                aria-label="Опустити задачу нижче"
                                className="rounded p-1.5 text-[#5C635E] transition-colors hover:bg-[#F3F1EC] hover:text-[#1C1F1D] disabled:opacity-30"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => startEdit(task)}
                                title="Редагувати"
                                aria-label="Редагувати задачу"
                                className="rounded p-1.5 text-[#5C635E] transition-colors hover:bg-[#F3F1EC] hover:text-[#1C1F1D]"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onRequestDeleteTask(section.id, task)}
                                title="Видалити задачу"
                                aria-label="Видалити задачу"
                                className="rounded p-1.5 text-[#5C635E] transition-colors hover:bg-[#FEE2E2] hover:text-[#B91C1C]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
