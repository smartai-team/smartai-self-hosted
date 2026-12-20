import {MC_CTA_PRIMARY_SELECTED} from "../lib/mcCtaClasses"
export const tabClass = (active: boolean) =>
    "inline-flex items-center rounded-full px-4 py-2 text-sm font-semibold shadow-sm transition-all duration-150 " +
    (active
      ? MC_CTA_PRIMARY_SELECTED
      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900");
