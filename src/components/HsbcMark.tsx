interface HsbcMarkProps {
  size?: number;
  className?: string;
}

export function HsbcMark({ size = 32, className = '' }: HsbcMarkProps) {
  const height = Math.round(size * 0.56);
  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 64 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Left red triangle */}
      <polygon points="0,18 16,2 16,34" fill="#DB0011" />
      {/* Center white square divided into top & bottom red triangles */}
      <rect x="16" y="2" width="32" height="32" fill="#FFFFFF" />
      <polygon points="16,2 48,2 32,18" fill="#DB0011" />
      <polygon points="16,34 48,34 32,18" fill="#DB0011" />
      {/* Right red triangle */}
      <polygon points="64,18 48,2 48,34" fill="#DB0011" />
    </svg>
  );
}
