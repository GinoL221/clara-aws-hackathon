import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

/**
 * Clara "Mensaje resaltado" symbol using exact approved geometry and CSS-variable fills
 * so normal and black/yellow high-contrast themes stay in sync.
 */
export function ClaraSymbol({ className = "brand-logo" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 256 256"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="var(--logo-cutout)"
        d="M66 52H190A22 22 0 0 1 212 74V142A22 22 0 0 1 190 164H66A22 22 0 0 1 44 142V74A22 22 0 0 1 66 52Z"
      />
      <path
        fill="var(--logo-ink)"
        fillRule="evenodd"
        d="M64 32H192A40 40 0 0 1 232 72V144A40 40 0 0 1 192 184H64A40 40 0 0 1 24 144V72A40 40 0 0 1 64 32ZM66 52H190A22 22 0 0 1 212 74V142A22 22 0 0 1 190 164H66A22 22 0 0 1 44 142V74A22 22 0 0 1 66 52Z"
      />
      <path fill="var(--logo-ink)" d="M58 176V232L114 176Z" />
      <path
        fill="var(--logo-ink)"
        d="M79 70H177A7 7 0 0 1 184 77V77A7 7 0 0 1 177 84H79A7 7 0 0 1 72 77V77A7 7 0 0 1 79 70ZM79 130H143A7 7 0 0 1 150 137V137A7 7 0 0 1 143 144H79A7 7 0 0 1 72 137V137A7 7 0 0 1 79 130Z"
      />
      <path fill="var(--logo-highlight)" d="M60 94H199L192 120H53Z" />
    </svg>
  );
}

export function IconPhoto(props: IconProps) {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <rect x="3" y="6.5" width="18" height="13.5" rx="2" />
      <circle cx="12" cy="13.2" r="3.6" />
      <path d="M8.2 6.5 9.7 4h4.6l1.5 2.5" />
    </svg>
  );
}

export function IconPaste(props: IconProps) {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <rect x="5" y="4.5" width="14" height="16.5" rx="2" />
      <path d="M9 3h6v3.2H9z" />
      <path d="M8.5 11.5h7M8.5 15.5h5" />
    </svg>
  );
}

export function IconAlert(props: IconProps) {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d="M12 3.2 2.3 20.3h19.4z" />
      <path d="M12 9.8v5" />
      <path d="M12 17.6v.1" strokeWidth="2.6" />
    </svg>
  );
}

export function IconLook(props: IconProps) {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <circle cx="10.5" cy="10.5" r="6.3" />
      <path d="m15.2 15.2 5.6 5.6" />
    </svg>
  );
}

export function IconOk(props: IconProps) {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="m7.8 12.4 2.9 2.9 5.5-6" />
    </svg>
  );
}

export function IconSound(props: IconProps) {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d="M3.5 9.3h3.8L12 5.2v13.6l-4.7-4.1H3.5z" />
      <path d="M15.4 9a4.2 4.2 0 0 1 0 6M18 6.4a8 8 0 0 1 0 11.2" />
    </svg>
  );
}

export function IconHelp(props: IconProps) {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.4a2.6 2.6 0 1 1 4.1 2.1c-.9.6-1.6 1.1-1.6 2.4" />
      <path d="M12 17v.1" strokeWidth="2.6" />
    </svg>
  );
}

export function IconContrast(props: IconProps) {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5v17a8.5 8.5 0 0 0 0-17z" fill="currentColor" />
    </svg>
  );
}

export function IconLink(props: IconProps) {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
    </svg>
  );
}

export function IconClock(props: IconProps) {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5.2l3.6 2.1" />
    </svg>
  );
}

export function IconPin(props: IconProps) {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <rect x="2.5" y="6.5" width="19" height="11" rx="2.2" />
      <path d="M7 12h.01M10.3 12h.01M13.7 12h.01M17 12h.01" strokeWidth="2.8" />
    </svg>
  );
}

export function IconCard(props: IconProps) {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <rect x="2.5" y="5.5" width="19" height="13" rx="2" />
      <path d="M2.5 10h19M6.5 14.5h5" />
    </svg>
  );
}

export function IconPrint(props: IconProps) {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d="M7 9V3.5h10V9" />
      <rect x="3" y="9" width="18" height="8" rx="1.6" />
      <path d="M7 14h10v6.5H7z" />
    </svg>
  );
}

export function IconArrow(props: IconProps) {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d="M4.5 12h15M13.5 6l6 6-6 6" />
    </svg>
  );
}

export function IconBack(props: IconProps) {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d="M19.5 12h-15M10.5 6l-6 6 6 6" />
    </svg>
  );
}

export function IconInfo(props: IconProps) {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 10.8v6" />
      <path d="M12 7.4v.1" strokeWidth="2.6" />
    </svg>
  );
}

export function IconMsg(props: IconProps) {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d="M4 5h16v11H9l-5 4z" />
    </svg>
  );
}

export function IconBox(props: IconProps) {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d="M3.5 7.5 12 3.5l8.5 4v9L12 20.5l-8.5-4z" />
      <path d="M3.5 7.5 12 11.5l8.5-4M12 11.5v9" />
    </svg>
  );
}

export function IconCal(props: IconProps) {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M3.5 9.5h17M8 3v4M16 3v4" />
      <path d="m9 15 2 2 4-4" />
    </svg>
  );
}

export function IconCopy(props: IconProps) {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}
