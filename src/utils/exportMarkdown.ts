import type { MeetingSession } from "../types";

export function formatMeetingAsMarkdown(meeting: MeetingSession): string {
  const lines: string[] = [];

  lines.push(`# ${meeting.title || "Робоча зустріч"}`);
  lines.push(`Дата: ${meeting.date}`);
  lines.push("");

  if (meeting.summary) {
    lines.push(`> ${meeting.summary}`);
    lines.push("");
  }

  const openClarifications = meeting.clarifications.filter((c) => !c.resolved);
  if (openClarifications.length > 0) {
    lines.push("## Питання до уточнення");
    for (const item of openClarifications) {
      lines.push(`- [ ] **${item.topicRef}** (${item.reason}): ${item.question}`);
    }
    lines.push("");
  }

  for (const section of meeting.sections) {
    lines.push(`## ${String(section.order).padStart(2, "0")}. ${section.name}`);
    if (section.focusNote) {
      lines.push(`_${section.focusNote}_`);
    }
    lines.push("");

    for (const task of section.tasks) {
      const check = task.completed ? "x" : " ";
      const meta: string[] = [`Де: ${task.targetLocation}`];
      if (task.locationStatus !== "confirmed") {
        meta.push(
          task.locationStatus === "new_section"
            ? "Потенційно новий розділ"
            : "Орієнтовна локація — звірити з картою сайту",
        );
      }
      if (task.adjacentSection) meta.push(`Суміжно: ${task.adjacentSection}`);
      if (task.role) meta.push(`Роль: ${task.role}`);
      if (task.dueHint) meta.push(`Дедлайн: ${task.dueHint}`);
      if (task.priority === "high") meta.push("Пріоритет: Високий");
      if (task.priority === "medium") meta.push("Пріоритет: Середній");
      if (task.requiresFactCheck) {
        meta.push(`Фактчекінг: ${task.factCheckReason || "потрібна перевірка"}`);
      }
      if (task.requiresChangeConfirmation) {
        meta.push(
          `Підтвердити зміни: ${task.changeConfirmationReason || "заміна/видалення"}`,
        );
      }

      lines.push(`- [${check}] **${task.action}**`);
      lines.push(`  ${meta.join(" · ")}`);
    }
    lines.push("");
  }

  return lines.join("\n").trim();
}
