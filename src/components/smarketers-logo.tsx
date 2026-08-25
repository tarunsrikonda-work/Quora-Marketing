export function SmarketersLogo(props: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5" aria-label="Smarketers">
      <svg className="h-9 w-9" viewBox="0 0 40 40" role="img" aria-label="Smarketers analytics S logo">
        <rect width="40" height="40" rx="12" fill="#1268E8" />
        <path d="M10 27.5c3.8 2.2 8.7 2.4 13 .8 3.8-1.4 5.4-4 3.4-5.7-1.5-1.3-4.7-1.4-8-2.1-4.2-.8-7.6-2-7.7-5.4-.1-3.7 4.4-6.4 9.8-6.4 2.6 0 5 .6 7 1.7" fill="none" stroke="white" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M24 6.8h6.7v6.7" fill="none" stroke="white" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="m21.8 15.2 8.3-7.8" fill="none" stroke="white" strokeWidth="2.8" strokeLinecap="round" />
      </svg>
      {props.compact ? null : <span className="text-lg font-bold tracking-[-0.03em] text-[#111827]">Smarketers</span>}
    </div>
  );
}
