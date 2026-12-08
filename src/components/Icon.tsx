export function Icon({
  name,
  size = 18,
  label,
  className = ''
}: {
  name: string;
  size?: number;
  label?: string;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`elsa-icon ${className}`.trim()}
      aria-hidden={label ? undefined : 'true'}
      aria-label={label}
      role={label ? 'img' : undefined}
    >
      <use href={`#i-${name}`} />
    </svg>
  );
}
