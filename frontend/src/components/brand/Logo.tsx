import { CatFace } from './Cat';

/** The name, with the cat as its K. */
export function Logo({ width = 181, className = '' }: { width?: number; className?: string }) {
  return (
    <svg
      role="img"
      aria-label="KuraFlow"
      className={`text-logo ${className}`}
      width={width}
      height={width * (100 / 471)}
      viewBox="0 0 471 100"
      overflow="visible"
    >
      <g transform="translate(0 2.5)">
        <CatFace small={width < 140} />
      </g>
      <g fill="none" stroke="currentColor" strokeWidth="12.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M117.3 49.3V70.7A15 15 0 0 0 147.3 70.7V49.3" />
        <path d="M167.9 85.7V63.3Q167.9 49.3 182.9 49.3" />
        <path d="M235.9 49.3V85.7" />
        <circle cx="217.7" cy="67.5" r="18.2" />
        <path d="M259.5 85.7V29.3Q259.5 18.3 270.5 18.3H287.5M259.5 49.3H282.5" />
        <path d="M304.1 18.3V76.7Q304.1 85.7 313.1 85.7" />
        <circle cx="347.9" cy="67.5" r="18.2" />
        <path d="M386.7 49.3V73.7A12 12 0 0 0 410.7 73.7V58.3M410.7 73.7A12 12 0 0 0 434.7 73.7C434.7 45.3 432.7 38.3 443.7 25.3C450.7 16.3 461.7 19.3 463.7 28.3" />
      </g>
    </svg>
  );
}
