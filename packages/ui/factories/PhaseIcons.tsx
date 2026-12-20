function symbol(path:string) {
  return function Symbol({size=18,className}:{size?:number;className?:string}) {
    return <svg aria-hidden width={size} height={size} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={path}/></svg>
  };
}
export const Check=symbol("m5 12 4 4L19 6");
export const CircleCheck=symbol("M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 12l3 3 5-6");
export const ShieldCheck=symbol("M12 2 4 5v7q0 6 8 10 8-4 8-10V5zM8 12l3 3 5-6");
export const ArrowRight=symbol("M4 12h16m-6-6 6 6-6 6");
export const Repeat2=symbol("M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4m14-1v2a3 3 0 0 1-3 3H3");
export const Search=symbol("M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0m-2 6 6 6");
export const Zap=symbol("M13 2 3 14h8l-1 8L21 10h-9z");
export const Cog=symbol("M18 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3");
