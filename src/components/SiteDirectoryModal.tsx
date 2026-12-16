import React, { useState } from "react";
import { BookOpen, Plus, Trash2, X } from "lucide-react";
import { SUGGESTED_CORE_SECTIONS } from "../data/demoMeeting";

interface SiteDirectoryModalProps {
  open: boolean;
  locations: string[];
  onClose: () => void;
  onSaveLocations: (next: string[]) => void;
}

export const SiteDirectoryModal: React.FC<SiteDirectoryModalProps> = ({
  open,
  locations,
  onClose,
  onSaveLocations,
}) => {
  const [bulkText, setBulkText] = useState("");

  if (!open) return null;

  const handleAddLines = () => {
    const lines = bulkText
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    if (lines.length === 0) return;

    const existingLower = new Set(locations.map((l) => l.toLowerCase()));
    const merged = [...locations];
    for (const line of lines) {
      if (!existingLower.has(line.toLowerCase())) {
        merged.push(line);
        existingLower.add(line.toLowerCase());
      }
    }
    onSaveLocations(merged);
    setBulkText("");
  };

  const handleLoadCore = () => {
    const existingLower = new Set(locations.map((l) => l.toLowerCase()));
    const merged = [...locations];
    for (const sec of SUGGESTED_CORE_SECTIONS) {
      if (!existingLower.has(sec.toLowerCase())) {
        merged.push(sec);
        existingLower.add(sec.toLowerCase());
      }
    }
    onSaveLocations(merged);
  };

  const handleRemove = (index: number) => {
    onSaveLocations(locations.filter((_, i) => i !== index));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1F1D]/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="directory-modal-title"
    >
      <div className="flex max-h-[85vh] w-full max-w-xl flex-col rounded-xl border border-[#E5E2DA] bg-white shadow-lg">
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E2DA] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-[#2D5A3D]" />
            <div>
              <h3
                id="directory-modal-title"
                className="text-base font-semibold text-[#1C1F1D]"
              >
                Довідник відомих розділів і сторінок сайту
              </h3>
              <p className="mt-0.5 text-xs text-[#5C635E]">
                Якщо локація задачі є в цьому списку, вона позначається як підтверджена; інакше — як орієнтовна.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#5C635E] hover:bg-[#F3F1EC] hover:text-[#1C1F1D]"
            aria-label="Закрити довідник"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="bulk-locations"
                className="text-sm font-medium text-[#1C1F1D]"
              >
                Додати розділи або сторінки (по одному в рядку)
              </label>
              <button
                type="button"
                onClick={handleLoadCore}
                className="text-xs font-medium text-[#2D5A3D] hover:underline"
              >
                Додати базові розділи
              </button>
            </div>
            <div className="mt-2 flex gap-2">
              <textarea
                id="bulk-locations"
                rows={3}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={"Наприклад:\nРозведення / Графік окролів\nХарчування / Зимовий раціон\nВетеринарія / Щеплення"}
                className="flex-1 rounded-lg border border-[#E5E2DA] bg-[#FAF9F6] px-3 py-2 text-sm text-[#1C1F1D] placeholder:text-[#8A918C] focus:border-[#2D5A3D] focus:bg-white focus:outline-none"
              />
            </div>
            <div className="mt-2 flex justify-end">
              <button
                type="button"
                onClick={handleAddLines}
                disabled={!bulkText.trim()}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[#2D5A3D] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#234730] disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Додати до довідника</span>
              </button>
            </div>
          </div>

          <div className="border-t border-[#E5E2DA] pt-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-[#5C635E]">
                Збережені локації ({locations.length})
              </span>
              {locations.length > 0 && (
                <button
                  type="button"
                  onClick={() => onSaveLocations([])}
                  className="text-xs text-[#B91C1C] hover:underline"
                >
                  Очистити список
                </button>
              )}
            </div>

            {locations.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#D6D2C7] px-4 py-5 text-center text-xs leading-relaxed text-[#5C635E]">
                Довідник порожній. Поки список порожній, застосунок чесно позначатиме всі запропоновані адреси як орієнтовні для звірки з картою сайту.
              </div>
            ) : (
              <ul className="divide-y divide-[#E5E2DA] rounded-lg border border-[#E5E2DA]">
                {locations.map((loc, idx) => (
                  <li
                    key={`${loc}-${idx}`}
                    className="flex items-center justify-between gap-3 px-3.5 py-2 text-sm text-[#1C1F1D]"
                  >
                    <span className="truncate">{loc}</span>
                    <button
                      type="button"
                      onClick={() => handleRemove(idx)}
                      aria-label={`Видалити ${loc}`}
                      className="rounded p-1 text-[#8A918C] hover:bg-[#FEE2E2] hover:text-[#B91C1C]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="flex justify-end border-t border-[#E5E2DA] px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-lg border border-[#E5E2DA] bg-white px-4 py-2 text-sm font-medium text-[#1C1F1D] hover:bg-[#F3F1EC]"
          >
            Готово
          </button>
        </div>
      </div>
    </div>
  );
};
