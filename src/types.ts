export type Priority = "high" | "medium" | "normal";

export type LocationStatus = "confirmed" | "estimated" | "new_section";

export interface ActionTask {
  id: string;
  order: number;
  topicGroup: string;
  action: string;
  targetLocation: string;
  locationStatus: LocationStatus;
  adjacentSection?: string;
  role?: string;
  dueHint?: string;
  priority: Priority;
  requiresFactCheck: boolean;
  factCheckReason?: string;
  requiresChangeConfirmation: boolean;
  changeConfirmationReason?: string;
  completed: boolean;
}

export interface ProjectSection {
  id: string;
  order: number;
  name: string;
  focusNote: string;
  tasks: ActionTask[];
}

export interface ClarificationItem {
  id: string;
  topicRef: string;
  question: string;
  reason: string;
  resolved: boolean;
}

export interface MergedDuplicate {
  id: string;
  mergedTitle: string;
  originalInputs: string[];
  note: string;
}

export interface MeetingSession {
  id: string;
  title: string;
  date: string;
  topicsInput: string;
  meetingContext: string;
  summary: string;
  mergedDuplicates: MergedDuplicate[];
  clarifications: ClarificationItem[];
  sections: ProjectSection[];
  createdAt: string;
  updatedAt: string;
}

export interface ProcessMeetingRequest {
  title: string;
  date: string;
  topicsInput: string;
  meetingContext: string;
  knownLocations: string[];
}

export interface ProcessMeetingResponse {
  summary: string;
  mergedDuplicates: MergedDuplicate[];
  clarifications: ClarificationItem[];
  sections: ProjectSection[];
}

export type TaskFilterStatus = "all" | "active" | "completed" | "factcheck" | "confirmation";
