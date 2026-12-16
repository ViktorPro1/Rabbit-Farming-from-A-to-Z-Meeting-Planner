import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import type {
  ActionTask,
  ClarificationItem,
  LocationStatus,
  MergedDuplicate,
  Priority,
  ProcessMeetingRequest,
  ProcessMeetingResponse,
  ProjectSection,
} from "./src/types.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    summary: {
      type: "string",
      description: "Короткий підсумок зустрічі українською (1–2 речення по суті).",
    },
    mergedDuplicates: {
      type: "array",
      description:
        "Список об’єднаних однакових за об’єктом і метою тем. Залишати порожнім, якщо дублів не було.",
      items: {
        type: "object",
        properties: {
          mergedTitle: { type: "string" },
          originalInputs: {
            type: "array",
            items: { type: "string" },
          },
          note: { type: "string" },
        },
        required: ["mergedTitle", "originalInputs", "note"],
      },
    },
    clarifications: {
      type: "array",
      description:
        "Питання до уточнення для нечітких тем, суперечливих дат, блокуючих залежностей чи неясних виконавців.",
      items: {
        type: "object",
        properties: {
          topicRef: { type: "string" },
          question: { type: "string" },
          reason: { type: "string" },
        },
        required: ["topicRef", "question", "reason"],
      },
    },
    sections: {
      type: "array",
      description:
        "Упорядковані за пріоритетом і дедлайнами розділи проєкту «Кролівництво від А до Я».",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          focusNote: { type: "string" },
          tasks: {
            type: "array",
            items: {
              type: "object",
              properties: {
                topicGroup: { type: "string" },
                action: {
                  type: "string",
                  description:
                    "Що зробити — коротке дієслівне формулювання без води (створення теми, збір фактів, доповнення тексту чи оновлення розділу).",
                },
                targetLocation: {
                  type: "string",
                  description:
                    "Де саме внести зміни. Без вигаданих URL чи шляхів файлів, якщо локація відсутня в довіднику.",
                },
                locationStatus: {
                  type: "string",
                  enum: ["confirmed", "estimated", "new_section"],
                },
                adjacentSection: {
                  type: "string",
                  description: "Назва суміжного розділу, якщо тема міжрозділова, інакше порожній рядок.",
                },
                role: {
                  type: "string",
                  description: "Відповідальна роль із контексту або порожній рядок при суперечності/відсутності.",
                },
                dueHint: {
                  type: "string",
                  description: "Дедлайн із контексту або порожній рядок при суперечності/відсутності.",
                },
                priority: {
                  type: "string",
                  enum: ["high", "medium", "normal"],
                },
                requiresFactCheck: { type: "boolean" },
                factCheckReason: { type: "string" },
                requiresChangeConfirmation: { type: "boolean" },
                changeConfirmationReason: { type: "string" },
              },
              required: [
                "topicGroup",
                "action",
                "targetLocation",
                "locationStatus",
                "adjacentSection",
                "role",
                "dueHint",
                "priority",
                "requiresFactCheck",
                "factCheckReason",
                "requiresChangeConfirmation",
                "changeConfirmationReason",
              ],
            },
          },
        },
        required: ["name", "focusNote", "tasks"],
      },
    },
  },
  required: ["summary", "mergedDuplicates", "clarifications", "sections"],
} as const;

const SYSTEM_INSTRUCTION = `Ти — досвідчений керівник проєкту «Кролівництво від А до Я» та аналітик робочих зустрічей.
Твоє завдання — перетворити список нових тем і контекст зустрічі на чіткий, упорядкований перелік завдань українською мовою.

ДОТРИМУЙСЯ ЦИХ ЖОРСТКИХ ПРАВИЛ:
1. Мова і фокус:
   - Усе формулюй виключно українською мовою.
   - Кожна задача має вести до конкретного результату в проєкті (створення нової теми, збір перевірених матеріалів, написання або доповнення довідкового блоку, оновлення розділу). Уникай розмитих фраз на кшталт «провести ще одну зустріч».
   - Формат задачі за AGENTS.md: коротко і по суті — «Що зробити» + «Де саме внести зміни», без зайвих вступів і води.

2. Декомпозиція та упорядкування:
   - Кожну зрозумілу вхідну тему розбий на 2–4 послідовні кроки (наприклад: перевірка/збір даних -> підготовка структури чи тексту -> оновлення розділу/публікація).
   - Спочатку впорядкуй розділи за найвищим пріоритетом або найближчим дедлайном серед їхніх завдань. Всередині розділу впорядкуй кроки в логічній послідовності виконання.

3. Правило верифікації локацій:
   - Якщо передано довідник відомих розділів і сторінок (knownLocations), перевіряй збіги з ним.
   - При точному збігу з довідником встановлюй locationStatus = "confirmed".
   - Якщо збігу немає або довідник порожній — ЗАБОРОНЕНО вигадувати URL, імена файлів чи стверджувати, що сторінка вже існує. Вказуй описову орієнтовну назву розділу/підрозділу та став locationStatus = "estimated" (для ймовірно існуючого напряму) або "new_section" (для нової теми, якої ще немає в структурі).

4. Правило прозорої дедуплікації та міжрозділових тем:
   - Об’єднуй як дублікати ЛИШЕ формулювання з ідентичним об’єктом і метою (не зливай різні теми зі схожими словами, як-от «зимове утримання» і «зимовий раціон»). Усе об’єднане зафіксуй у mergedDuplicates із переліком точних вхідних рядків (originalInputs).
   - Якщо тема охоплює кілька напрямів (наприклад, «Харчування» і «Розведення»), призначай кожен із 2–4 кроків у той розділ, якого він безпосередньо стосується, та вказуй суміжний напрям у adjacentSection.

5. Правило нульових припущень та обґрунтованих прапорців безпеки:
   - За будь-якої суперечності в контексті (кілька дат, блокуюча залежність, неясний виконавець) або розмитого формулювання залишай role = "" і dueHint = "", а сам конфлікт чи прогалину обов’язково винеси в clarifications із коротким reason.
   - Усі теми про ветеринарію, вакцинацію, хвороби, дозування ліків, добавок чи норми раціонів обов’язково позначай requiresFactCheck = true і заповнюй factCheckReason (наприклад: «Дозування вакцини та схема профілактики»). Не вигадуй дозувань або медичних рекомендацій!
   - Будь-які формулювання про оновлення, перезапис, видалення чи заміну наявного контенту (у т.ч. «переробити», «замінити старе», «прибрати зайве», «актуалізувати замість») обов’язково позначай requiresChangeConfirmation = true і заповнюй changeConfirmationReason (наприклад: «Заміна існуючої таблиці в розділі»).`;

function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function normalizePriority(value: unknown): Priority {
  if (value === "high" || value === "medium" || value === "normal") {
    return value;
  }
  return "normal";
}

function normalizeLocationStatus(
  rawStatus: unknown,
  targetLocation: string,
  knownLocations: string[],
): LocationStatus {
  const normalizedTarget = targetLocation.trim().toLowerCase();
  const hasKnown = knownLocations.length > 0;
  const matchesKnown =
    hasKnown &&
    knownLocations.some((loc) => {
      const candidate = loc.trim().toLowerCase();
      return candidate === normalizedTarget || normalizedTarget.includes(candidate);
    });

  if (matchesKnown) {
    return "confirmed";
  }
  if (rawStatus === "new_section") {
    return "new_section";
  }
  return "estimated";
}

function hasChangeKeyword(text: string): boolean {
  const lower = text.toLowerCase();
  return [
    "замін",
    "перероб",
    "видал",
    "прибра",
    "оновити замість",
    "актуалізувати замість",
    "перезапис",
  ].some((kw) => lower.includes(kw));
}

function hasFactCheckKeyword(text: string): boolean {
  const lower = text.toLowerCase();
  return [
    "ветеринар",
    "вакцин",
    "кокциді",
    "хвороб",
    "лікув",
    "дозуван",
    "препарат",
    "антибіот",
    "профілактик",
    "раціон",
    "кормов",
    "норм",
  ].some((kw) => lower.includes(kw));
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/meetings/process", async (req, res) => {
    try {
      const body = (req.body || {}) as Partial<ProcessMeetingRequest>;
      const title = typeof body.title === "string" ? body.title.trim() : "";
      const date = typeof body.date === "string" ? body.date.trim() : "";
      const topicsInput = typeof body.topicsInput === "string" ? body.topicsInput.trim() : "";
      const meetingContext =
        typeof body.meetingContext === "string" ? body.meetingContext.trim() : "";
      const knownLocations = Array.isArray(body.knownLocations)
        ? body.knownLocations.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
        : [];

      if (topicsInput.length < 3) {
        return res.status(400).json({
          error: "Введіть щонайменше одну тему для опрацювання (від 3 символів).",
        });
      }

      if (topicsInput.length > 12000 || meetingContext.length > 15000) {
        return res.status(400).json({
          error: "Перевищено допустимий обсяг тексту. Скоротіть вхідні нотатки.",
        });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          error:
            "Ключ Gemini API не налаштовано в середовищі сервера. Додайте GEMINI_API_KEY у панель Secrets.",
        });
      }

      const userPrompt = [
        `Назва зустрічі: ${title || "Робоча зустріч"}`,
        `Дата: ${date || new Date().toISOString().slice(0, 10)}`,
        knownLocations.length > 0
          ? `Довідник відомих розділів/сторінок проєкту:\n${knownLocations.map((l) => `- ${l}`).join("\n")}`
          : "Довідник відомих розділів/сторінок проєкту: порожній (позначай локації як estimated або new_section, не вигадуй точні URL).",
        `\nНові теми:\n${topicsInput}`,
        meetingContext
          ? `\nКонтекст зустрічі:\n${meetingContext}`
          : "\nКонтекст зустрічі: не надано.",
      ].join("\n");

      const interaction = await ai.interactions.create({
        model: "gemini-4-hydrogen",
        input: userPrompt,
        system_instruction: SYSTEM_INSTRUCTION,
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: RESPONSE_SCHEMA as unknown as Record<string, unknown>,
        },
      });

      const rawOutput = interaction.output_text?.trim();
      if (!rawOutput) {
        return res.status(502).json({
          error: "Модель повернула порожню відповідь. Спробуйте повторити запит.",
        });
      }

      const parsed = JSON.parse(rawOutput) as {
        summary?: string;
        mergedDuplicates?: Array<{
          mergedTitle?: string;
          originalInputs?: string[];
          note?: string;
        }>;
        clarifications?: Array<{
          topicRef?: string;
          question?: string;
          reason?: string;
        }>;
        sections?: Array<{
          name?: string;
          focusNote?: string;
          tasks?: Array<{
            topicGroup?: string;
            action?: string;
            targetLocation?: string;
            locationStatus?: string;
            adjacentSection?: string;
            role?: string;
            dueHint?: string;
            priority?: string;
            requiresFactCheck?: boolean;
            factCheckReason?: string;
            requiresChangeConfirmation?: boolean;
            changeConfirmationReason?: string;
          }>;
        }>;
      };

      const mergedDuplicates: MergedDuplicate[] = (parsed.mergedDuplicates ?? [])
        .filter((d) => d && typeof d.mergedTitle === "string" && Array.isArray(d.originalInputs) && d.originalInputs.length > 1)
        .map((d) => ({
          id: createId("dup"),
          mergedTitle: d.mergedTitle!.trim(),
          originalInputs: d.originalInputs!.map((s) => String(s).trim()).filter(Boolean),
          note: (d.note || "Об’єднано однакові за суттю формулювання.").trim(),
        }));

      const clarifications: ClarificationItem[] = (parsed.clarifications ?? [])
        .filter((c) => c && typeof c.question === "string" && c.question.trim().length > 0)
        .map((c) => ({
          id: createId("clr"),
          topicRef: (c.topicRef || "Загальний контекст").trim(),
          question: c.question!.trim(),
          reason: (c.reason || "Потребує уточнення").trim(),
          resolved: false,
        }));

      const sections: ProjectSection[] = (parsed.sections ?? [])
        .filter((s) => s && typeof s.name === "string" && Array.isArray(s.tasks) && s.tasks.length > 0)
        .map((sec, secIdx) => {
          const sectionName = sec.name!.trim();
          const tasks: ActionTask[] = sec.tasks!
            .filter((t) => t && typeof t.action === "string" && t.action.trim().length > 0)
            .map((t, taskIdx) => {
              const action = t.action!.trim();
              const targetLocation = (t.targetLocation || sectionName).trim();
              const combinedText = `${action} ${targetLocation} ${t.topicGroup || ""}`;
              const requiresChangeConfirmation =
                Boolean(t.requiresChangeConfirmation) || hasChangeKeyword(combinedText);
              const requiresFactCheck =
                Boolean(t.requiresFactCheck) || hasFactCheckKeyword(`${sectionName} ${combinedText}`);

              return {
                id: createId("tsk"),
                order: taskIdx + 1,
                topicGroup: (t.topicGroup || sectionName).trim(),
                action,
                targetLocation,
                locationStatus: normalizeLocationStatus(
                  t.locationStatus,
                  targetLocation,
                  knownLocations,
                ),
                adjacentSection: t.adjacentSection?.trim() || undefined,
                role: t.role?.trim() || undefined,
                dueHint: t.dueHint?.trim() || undefined,
                priority: normalizePriority(t.priority),
                requiresFactCheck,
                factCheckReason: requiresFactCheck
                  ? t.factCheckReason?.trim() || "Потребує звірки фактів або фахових норм"
                  : undefined,
                requiresChangeConfirmation,
                changeConfirmationReason: requiresChangeConfirmation
                  ? t.changeConfirmationReason?.trim() ||
                    "Зміна або заміна наявного матеріалу потребує підтвердження (AGENTS.md)"
                  : undefined,
                completed: false,
              };
            });

          return {
            id: createId("sec"),
            order: secIdx + 1,
            name: sectionName,
            focusNote: (sec.focusNote || "").trim(),
            tasks,
          };
        })
        .filter((sec) => sec.tasks.length > 0);

      const responsePayload: ProcessMeetingResponse = {
        summary: (parsed.summary || "Сформовано впорядкований перелік завдань за підсумками зустрічі.").trim(),
        mergedDuplicates,
        clarifications,
        sections,
      };

      return res.json(responsePayload);
    } catch (error) {
      const errObj = error as { status?: number; message?: string };
      console.error("Помилка обробки зустрічі:", error);

      if (errObj?.status === 403 || errObj?.status === 400) {
        return res.status(errObj.status).json({
          error:
            "Не вдалося виконати запит до Gemini API. Перевірте налаштування ключа в панелі Settings > Secrets.",
        });
      }

      if (errObj?.status === 429) {
        return res.status(429).json({
          error: "Перевищено ліміт запитів до API. Зачекайте кілька секунд і спробуйте ще раз.",
        });
      }

      return res.status(500).json({
        error:
          "Не вдалося обробити матеріали зустрічі. Перевірте з’єднання та спробуйте ще раз.",
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      const indexHtml = path.join(distPath, "index.html");
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send("Збірку застосунку не знайдено.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Сервер запущено на http://0.0.0.0:${PORT}`);
  });
}

startServer();
