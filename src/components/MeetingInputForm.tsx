import React from "react";
import { ChevronDown, ChevronUp, Loader2, Sparkles } from "lucide-react";

interface MeetingInputFormProps {
  title: string;
  date: string;
  topicsInput: string;
  meetingContext: string;
  hasGeneratedPlan: boolean;
  collapsed: boolean;
  isProcessing: boolean;
  validationError: string | null;
  onChangeTitle: (val: string) => void;
  onChangeDate: (val: string) => void;
  onChangeTopics: (val: string) => void;
  onChangeContext: (val: string) => void;
  onToggleCollapse: () => void;
  onLoadDemo: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const MeetingInputForm: React.FC<MeetingInputFormProps> = ({
  title,
  date,
  topicsInput,
  meetingContext,
  hasGeneratedPlan,
  collapsed,
  isProcessing,
  validationError,
  onChangeTitle,
  onChangeDate,
  onChangeTopics,
  onChangeContext,
  onToggleCollapse,
  onLoadDemo,
  onSubmit,
}) => {
  if (hasGeneratedPlan && collapsed) {
    return (
      <div className="rounded-xl border border-[#E5E2DA] bg-white px-5 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-xs font-medium text-[#5C635E]">
              Вихідні нотатки зустрічі
            </span>
            <p className="truncate text-sm font-medium text-[#1C1F1D]">
              {topicsInput.split("\n")[0] || "Теми додано"}
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleCollapse}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#E5E2DA] bg-[#FAF9F6] px-3.5 py-2 text-xs font-medium text-[#1C1F1D] transition-colors hover:bg-[#F3F1EC] whitespace-nowrap shrink-0"
          >
            <span>Редагувати вхідні дані</span>
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-xl border border-[#E5E2DA] bg-white p-5 md:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E2DA] pb-4">
        <div>
          <h2 className="text-lg font-semibold text-[#1C1F1D]">
            Вхідні матеріали зустрічі
          </h2>
          <p className="mt-0.5 text-sm text-[#5C635E]">
            Додайте нові теми та контекст обговорення, щоб отримати впорядкований список справ.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onLoadDemo}
            disabled={isProcessing}
            className="min-h-10 rounded-lg border border-[#E5E2DA] bg-[#FAF9F6] px-3.5 py-2 text-xs font-medium text-[#1C1F1D] transition-colors hover:bg-[#F3F1EC] disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            Заповнити приклад
          </button>
          {hasGeneratedPlan && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-[#E5E2DA] bg-white px-3 py-2 text-xs font-medium text-[#5C635E] transition-colors hover:text-[#1C1F1D] whitespace-nowrap shrink-0"
            >
              <span>Згорнути</span>
              <ChevronUp className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="md:col-span-2">
          <label
            htmlFor="meeting-title"
            className="block text-sm font-medium text-[#1C1F1D]"
          >
            Назва зустрічі
          </label>
          <input
            id="meeting-title"
            type="text"
            value={title}
            onChange={(e) => onChangeTitle(e.target.value)}
            placeholder="Наприклад: Планерка по зимовому раціону та окролах"
            className="mt-1.5 min-h-10 w-full rounded-lg border border-[#E5E2DA] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#1C1F1D] placeholder:text-[#8A918C] focus:border-[#2D5A3D] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="meeting-date"
            className="block text-sm font-medium text-[#1C1F1D]"
          >
            Дата проведення
          </label>
          <input
            id="meeting-date"
            type="date"
            value={date}
            onChange={(e) => onChangeDate(e.target.value)}
            className="mt-1.5 min-h-10 w-full rounded-lg border border-[#E5E2DA] bg-[#FAF9F6] px-3.5 py-2 font-mono text-sm tabular-nums text-[#1C1F1D] focus:border-[#2D5A3D] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <label
            htmlFor="topics-input"
            className="block text-sm font-medium text-[#1C1F1D]"
          >
            Нові теми для «Кролівництва від А до Я»
            <span className="ml-1 text-[#B91C1C]">*</span>
          </label>
          <textarea
            id="topics-input"
            rows={6}
            value={topicsInput}
            onChange={(e) => onChangeTopics(e.target.value)}
            placeholder={
              "Введіть список тем, наприклад:\n1. Зимовий раціон лактуючих кролематок\n2. Профілактика кокцидіозу навесні\n3. Матеріал про породу Каліфорнійська"
            }
            className="mt-1.5 w-full rounded-lg border border-[#E5E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-sm leading-relaxed text-[#1C1F1D] placeholder:text-[#8A918C] focus:border-[#2D5A3D] focus:bg-white focus:outline-none"
          />
          <p className="mt-1 text-xs text-[#5C635E]">
            Кожна зрозуміла тема розбивається на 2–4 послідовні кроки за розділами.
          </p>
        </div>

        <div>
          <label
            htmlFor="context-input"
            className="block text-sm font-medium text-[#1C1F1D]"
          >
            Контекст зустрічі
          </label>
          <textarea
            id="context-input"
            rows={6}
            value={meetingContext}
            onChange={(e) => onChangeContext(e.target.value)}
            placeholder={
              "Вкажіть дедлайни, відповідальних ролі, зауваження щодо існуючих сторінок або суперечності, які треба врахувати..."
            }
            className="mt-1.5 w-full rounded-lg border border-[#E5E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-sm leading-relaxed text-[#1C1F1D] placeholder:text-[#8A918C] focus:border-[#2D5A3D] focus:bg-white focus:outline-none"
          />
          <p className="mt-1 text-xs text-[#5C635E]">
            Суперечливі терміни чи неясні ролі автоматично потрапляють у блок уточнень.
          </p>
        </div>
      </div>

      {validationError && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-sm text-[#991B1B]"
        >
          {validationError}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E2DA] pt-4">
        <span className="text-xs text-[#5C635E]">
          Чернетка автоматично зберігається у поточному браузері.
        </span>

        <button
          type="submit"
          disabled={isProcessing}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#2D5A3D] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#234730] disabled:cursor-not-allowed disabled:opacity-65 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2D5A3D]"
        >
          {isProcessing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Опрацювання зустрічі...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              <span>
                {hasGeneratedPlan
                  ? "Оновити перелік завдань"
                  : "Сформувати перелік завдань"}
              </span>
            </>
          )}
        </button>
      </div>
    </form>
  );
};
