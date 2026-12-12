interface NovaLogoProps {
  className?: string;
}

export function NovaLogo({ className = 'w-5 h-5' }: NovaLogoProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="16" cy="16" r="14" stroke="currentColor" strokeWidth="2.2" className="text-blue-600 dark:text-blue-500" />
      <path
        d="M16 5.5L19.2 12.8L26.5 16L19.2 19.2L16 26.5L12.8 19.2L5.5 16L12.8 12.8L16 5.5Z"
        fill="currentColor"
        className="text-blue-600 dark:text-blue-400"
      />
      <circle cx="16" cy="16" r="2.6" className="fill-white dark:fill-[#0d1117]" />
    </svg>
  );
}
