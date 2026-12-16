import React, { useRef, useState } from "react";
import {
  BookOpen,
  Download,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { MeetingSession } from "../types";

interface SidebarProps {
  meetings: MeetingSession[];
  activeMeetingId: string | null;
  knownLocationsCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectMeeting: (id: string) => void;
  onNewMeeting: () => void;
  onRequestDeleteMeeting: (meeting: MeetingSession) => void;
  onOpenDirectory: () => void;
  onExportBackup: () => void;
  onImportBackupFile: (file: File) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  meetings,
  activeMeetingId,
  knownLocationsCount,
  mobileOpen,
  onCloseMobile,
  onSelectMeeting,
  onNewMeeting,
  onRequestDeleteMeeting,
  onOpenDirectory,
  onExportBackup,
  onImportBackupFile,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredMeetings = meetings.filter((m) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      m.title.toLowerCase().includes(q) ||
      m.date.toLowerCase().includes(q) ||
      m.topicsInput.toLowerCase().includes(q)
    );
  });

  const getProgress = (m: MeetingSession) => {
    const total = m.sections.reduce((acc, s) => acc + s.tasks.length, 0);
    const done = m.sections.reduce(
      (acc, s) => acc + s.tasks.filter((t) => t.completed).length,
      0,
    );
    return { total, done };
  };

  const content = (
    <div className="flex h-full flex-col bg-[#F3F1EC] text-[#1C1F1D]">
      <div className="flex items-center justify-between border-b border-[#E5E2DA] px-5 py-4">
        <div className="min-w-0">
          <p className="truncate font-[var(--font-display)] text-base font-bold tracking-tight text-[#1C1F1D]">
            Кролівництво від А до Я
          </p>
          <p className="mt-0.5 text-xs text-[#5C635E]">
            Журнал зустрічей та задач
          </p>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-[#5C635E] hover:bg-[#E5E2DA]/60 md:hidden"
          aria-label="Закрити панель"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="p-4 pb-3">
        <button
          type="button"
          onClick={() => {
            onNewMeeting();
            onCloseMobile();
          }}
          className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#2D5A3D] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#234730] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2D5A3D]"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span>Нова зустріч</span>
        </button>

        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C635E]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Пошук в історії..."
            className="min-h-10 w-full rounded-lg border border-[#E5E2DA] bg-white py-2 pl-9 pr-3 text-sm text-[#1C1F1D] placeholder:text-[#8A918C] focus:border-[#2D5A3D] focus:outline-none"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-4">
        <div className="px-2 pb-2 text-xs font-medium text-[#5C635E]">
          Збережені зустрічі ({filteredMeetings.length})
        </div>

        {filteredMeetings.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#D6D2C7] px-3 py-5 text-center text-xs leading-relaxed text-[#5C635E]">
            {meetings.length === 0
              ? "Історія порожня. Сформуйте перший перелік завдань праворуч."
              : "Нічого не знайдено за вашим запитом."}
          </div>
        ) : (
          <ul className="space-y-1">
            {filteredMeetings.map((meeting) => {
              const isActive = meeting.id === activeMeetingId;
              const { total, done } = getProgress(meeting);
              const pct = total > 0 ? Math.round((done / total) * 100) : 0;

              return (
                <li key={meeting.id} className="group relative">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectMeeting(meeting.id);
                      onCloseMobile();
                    }}
                    className={`w-full rounded-lg border px-3 py-2.5 pr-9 text-left transition-colors ${
                      isActive
                        ? "border-[#2D5A3D]/35 bg-white text-[#1C1F1D]"
                        : "border-transparent bg-transparent text-[#1C1F1D] hover:border-[#E5E2DA] hover:bg-white/70"
                    }`}
                  >
                    <div className="truncate text-sm font-medium">
                      {meeting.title || "Зустріч без назви"}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-xs text-[#5C635E]">
                      <span className="font-mono tabular-nums">{meeting.date}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {total > 0 ? `${done}/${total}` : "Чернетка"}
                      </span>
                    </div>
                    {total > 0 && (
                      <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[#E5E2DA]">
                        <div
                          className="h-full bg-[#2D5A3D] transition-all duration-200"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRequestDeleteMeeting(meeting);
                    }}
                    title="Видалити зустріч"
                    aria-label={`Видалити зустріч ${meeting.title}`}
                    className="absolute right-2 top-2.5 rounded-md p-1.5 text-[#8A918C] opacity-0 transition-opacity hover:bg-[#FEE2E2] hover:text-[#B91C1C] group-hover:opacity-100 focus:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="space-y-2 border-t border-[#E5E2DA] p-4">
        <button
          type="button"
          onClick={onOpenDirectory}
          className="flex min-h-10 w-full items-center justify-between rounded-lg border border-[#E5E2DA] bg-white px-3 py-2 text-left text-xs font-medium text-[#1C1F1D] transition-colors hover:bg-[#FAF9F6] focus-visible:outline-2 focus-visible:outline-[#2D5A3D]"
        >
          <span className="flex items-center gap-2 truncate">
            <BookOpen className="h-4 w-4 shrink-0 text-[#2D5A3D]" />
            <span className="truncate">Довідник сторінок сайту</span>
          </span>
          <span className="font-mono tabular-nums text-[#5C635E]">
            {knownLocationsCount}
          </span>
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onExportBackup}
            disabled={meetings.length === 0}
            className="flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-[#E5E2DA] bg-white px-2.5 py-2 text-xs font-medium text-[#1C1F1D] transition-colors hover:bg-[#FAF9F6] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5 shrink-0" />
            <span>Бекап JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-[#E5E2DA] bg-white px-2.5 py-2 text-xs font-medium text-[#1C1F1D] transition-colors hover:bg-[#FAF9F6] whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5 shrink-0" />
            <span>Імпорт JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onImportBackupFile(file);
                e.target.value = "";
              }
            }}
          />
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-[280px] shrink-0 border-r border-[#E5E2DA] md:block">
        {content}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            className="fixed inset-0 bg-[#1C1F1D]/40"
            onClick={onCloseMobile}
          />
          <aside className="relative z-50 h-full w-[280px] max-w-[85vw] border-r border-[#E5E2DA]">
            {content}
          </aside>
        </div>
      )}
    </>
  );
};
