import {
  scheduledJobTemplateCoverUrl,
  type ScheduledJobCoverAspect,
  type ScheduledJobTemplate,
} from "./scheduledJobTemplates";
import {
  PULSE_INTERVAL_COMBINED_ID,
  PULSE_INTERVAL_OFFICE_30M_WEEKEND_ID,
} from "./pulseIntervals";

export type PulseTemplate = {
  id: string;
  title: string;
  detail: string;
  intervalId: string;
  coverAspect: ScheduledJobCoverAspect;
};

export function pulseTemplateCoverUrl(id: string): string {
  return scheduledJobTemplateCoverUrl(id);
}

export const PULSE_TEMPLATES: readonly PulseTemplate[] = [
  {
    id: "office-30m-weekend-4h",
    title: "Work the board",
    detail: "Every 30 minutes, 9–5 Mon–Fri, then every 4 hours Sat/Sun",
    intervalId: PULSE_INTERVAL_OFFICE_30M_WEEKEND_ID,
    coverAspect: "4:3",
  },
  {
    id: "office-15m",
    title: "Workday heartbeat",
    detail: "Every 15 minutes, 9–5 Mon–Fri",
    intervalId: "15m_office",
    coverAspect: "3:4",
  },
  {
    id: "monday-9",
    title: "Monday at 9",
    detail: "Work the board once, Mondays at 9:00",
    intervalId: "mon_9",
    coverAspect: "16:9",
  },
  {
    id: "long-day-weekend",
    title: "Stay on the board",
    detail: "Every 15 minutes, 9am–9pm Mon–Fri, then every 3 hours Sat/Sun",
    intervalId: PULSE_INTERVAL_COMBINED_ID,
    coverAspect: "4:3",
  },
  {
    id: "hourly-office",
    title: "Hourly desk check",
    detail: "Every hour, 9–5 Mon–Fri",
    intervalId: "1h_office",
    coverAspect: "1:1",
  },
  {
    id: "weekday-9",
    title: "Weekday morning",
    detail: "Work the board at 9:00, Monday–Friday",
    intervalId: "weekday_9",
    coverAspect: "16:9",
  },
  {
    id: "always-on-30m",
    title: "Always on",
    detail: "Every 30 minutes, all week",
    intervalId: "30m",
    coverAspect: "1:1",
  },
  {
    id: "light-3h",
    title: "Light check-in",
    detail: "Every 3 hours",
    intervalId: "3h",
    coverAspect: "3:4",
  },
];

export type AutomationTemplateItem =
  | { kind: "pulse"; template: PulseTemplate }
  | { kind: "job"; template: ScheduledJobTemplate };
