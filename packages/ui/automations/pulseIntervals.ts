export type PulseIntervalOption = { id: string; label: string; expr: string; weekendExpr?: string };

export const PULSE_INTERVAL_MANUAL_ID = "manual";
export const PULSE_INTERVAL_COMBINED_ID = "15m_workday_plus_3h_weekend";
export const PULSE_INTERVAL_OFFICE_30M_WEEKEND_ID = "30m_office_plus_4h_weekend";
export const PULSE_INTERVAL_WORKDAY_15M_EXPR = "*/15 9-21 * * 1-5";
export const PULSE_INTERVAL_WEEKEND_3H_EXPR = "0 */3 * * 0,6";
export const PULSE_INTERVAL_OFFICE_30M_EXPR = "*/30 9-17 * * 1-5";
export const PULSE_INTERVAL_WEEKEND_4H_EXPR = "0 */4 * * 0,6";

export const PULSE_INTERVAL_OPTIONS: PulseIntervalOption[] = [
  { id: PULSE_INTERVAL_MANUAL_ID, label: "Manual (only when pinging)", expr: "" },
  { id: "5m", label: "Every 5 min", expr: "*/5 * * * *" },
  { id: "10m", label: "Every 10 min", expr: "*/10 * * * *" },
  { id: "15m", label: "Every 15 min", expr: "*/15 * * * *" },
  { id: "15m_office", label: "Every 15m 9-5 M-F", expr: "*/15 9-17 * * 1-5" },
  { id: "15m_workday", label: "Every 15m 9am-9pm M-F", expr: PULSE_INTERVAL_WORKDAY_15M_EXPR },
  {
    id: PULSE_INTERVAL_COMBINED_ID,
    label: "Every 15m 9am-9pm M-F + Every 3h Sat/Sun",
    expr: PULSE_INTERVAL_WORKDAY_15M_EXPR,
    weekendExpr: PULSE_INTERVAL_WEEKEND_3H_EXPR,
  },
  { id: "30m", label: "Every 30 min", expr: "*/30 * * * *" },
  { id: "30m_office", label: "Every 30m 9-5 M-F", expr: PULSE_INTERVAL_OFFICE_30M_EXPR },
  {
    id: PULSE_INTERVAL_OFFICE_30M_WEEKEND_ID,
    label: "Every 30m 9-5 M-F + Every 4h Sat/Sun",
    expr: PULSE_INTERVAL_OFFICE_30M_EXPR,
    weekendExpr: PULSE_INTERVAL_WEEKEND_4H_EXPR,
  },
  { id: "1h", label: "Every hour", expr: "0 * * * *" },
  { id: "1h_office", label: "Every hour 9-5 M-F", expr: "0 9-17 * * 1-5" },
  { id: "weekday_9", label: "Weekdays at 9:00", expr: "0 9 * * 1-5" },
  { id: "mon_9", label: "Mondays at 9:00", expr: "0 9 * * 1" },
  { id: "3h", label: "Every 3 hours", expr: "0 */3 * * *" },
  { id: "6h", label: "Every 6 hours", expr: "0 */6 * * *" },
  { id: "12h", label: "Every 12 hours", expr: "0 */12 * * *" },
  { id: "24h", label: "Every 24 hours", expr: "0 0 * * *" },
];
