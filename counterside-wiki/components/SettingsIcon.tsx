export default function SettingsIcon({ size = 28 }: { size?: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9.5 4.8 10 2h4l.5 2.8 2 .9 2.5-1.4 2 3.5-2.1 1.9v2.6l2.1 1.9-2 3.5-2.5-1.4-2 .9L14 20h-4l-.5-2.8-2-.9L5 17.7l-2-3.5 2.1-1.9V9.7L3 7.8l2-3.5 2.5 1.4 2-.9Z" transform="translate(0 1)" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
