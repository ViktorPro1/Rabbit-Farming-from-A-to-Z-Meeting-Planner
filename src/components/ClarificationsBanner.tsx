import React from "react";
import { AlertCircle, CheckCircle2, GitMerge, Undo2 } from "lucide-react";
import type { ClarificationItem, MergedDuplicate } from "../types";

interface ClarificationsBannerProps {
  clarifications: ClarificationItem[];
  mergedDuplicates: MergedDuplicate[];
  onToggleClarification: (id: string) => void;
  onUnmergeDuplicate: (duplicate: MergedDuplicate) => void;
}

export const ClarificationsBanner: React.FC<ClarificationsBannerProps> = ({
  clarifications,
  mergedDuplicates,
  onToggleClarification,
  onUnmergeDuplicate,
}) => {
  if (clarifications.length === 0 && mergedDuplicates.length === 0) {
    return null;
  }

  return (
    <div className="space-y-3">
      {clarifications.length > 0 && (
        <section className="rounded-xl border border-[#F59E0B]/40 bg-[#FFFBEB] p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#92400E]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <h3>
              Питання до уточнення ({clarifications.filter((c) => !c.resolved).length})
            </h3>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#78350F]">
            У вхідних нотатках виявлено суперечливі дедлайни, ролі або розмиті формулювання. Згідно з правилом нульових припущень ці моменти не домислювались автоматично.
          </p>

          <ul className="mt-3 divide-y divide-[#FDE68A] rounded-lg border border-[#FDE68A] bg-white/80">
            {clarifications.map((item) => (
              <li
                key={item.id}
                className="flex items-start gap-3 px-4 py-3 text-sm"
              >
                <button
                  type="button"
                  onClick={() => onToggleClarification(item.id)}
                  aria-label={
                    item.resolved
                      ? "Позначити питання як відкрите"
                      : "Позначити питання як вирішене"
                  }
                  className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[#D97706]/60 bg-white text-[#2D5A3D] transition-colors hover:border-[#2D5A3D]"
                >
                  {item.resolved && <CheckCircle2 className="h-4 w-4 text-[#2D5A3D]" />}
                </button>
                <div className="min-w-0 flex-1">
                  <div
                    className={`font-medium ${
                      item.resolved
                        ? "text-[#8A918C] line-through"
                        : "text-[#1C1F1D]"
                    }`}
                  >
                    {item.question}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#78350F]">
                    <span>Тема: {item.topicRef}</span>
                    <span aria-hidden="true">·</span>
                    <span>Причина: {item.reason}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {mergedDuplicates.length > 0 && (
        <section className="rounded-xl border border-[#E5E2DA] bg-white p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1C1F1D]">
            <GitMerge className="h-4 w-4 shrink-0 text-[#2D5A3D]" />
            <h3>Об’єднані повтори тем ({mergedDuplicates.length})</h3>
          </div>
          <p className="mt-1 text-xs text-[#5C635E]">
            Якщо теми мають різну мету й об’єднані помилково, поверніть їх у форму введення одним кліком.
          </p>

          <ul className="mt-3 space-y-2.5">
            {mergedDuplicates.map((dup) => (
              <li
                key={dup.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-[#E5E2DA] bg-[#FAF9F6] px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-[#1C1F1D]">
                    {dup.mergedTitle}
                  </div>
                  <div className="mt-1 text-xs text-[#5C635E]">
                    Початкові рядки: {dup.originalInputs.join(" / ")}
                  </div>
                  {dup.note && (
                    <div className="mt-1 text-xs text-[#5C635E]">{dup.note}</div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onUnmergeDuplicate(dup)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#E5E2DA] bg-white px-3 py-1.5 text-xs font-medium text-[#1C1F1D] transition-colors hover:bg-[#F3F1EC] whitespace-nowrap shrink-0"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  <span>Роз’єднати</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
