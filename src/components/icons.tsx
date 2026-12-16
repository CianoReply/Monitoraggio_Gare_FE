// Icone SVG a tratto copiate dal prototipo (currentColor). Tutte decorative: aria-hidden.
import type { ReactNode } from 'react';

interface IconProps {
  size?: number;
  strokeWidth?: number;
  className?: string;
}

function Svg({ size = 16, strokeWidth = 1.8, className, children, joinRound = true }: IconProps & { children: ReactNode; joinRound?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin={joinRound ? 'round' : undefined}
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {children}
    </svg>
  );
}

export const IconRadar = (p: IconProps) => (
  <Svg size={20} strokeWidth={2} {...p}>
    <circle cx="12" cy="12" r="1.6" />
    <path d="M12 4a8 8 0 1 0 8 8" />
    <path d="M12 8a4 4 0 1 0 4 4" />
  </Svg>
);

export const IconSearch = (p: IconProps) => (
  <Svg size={17} strokeWidth={1.9} joinRound={false} {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </Svg>
);

export const IconSearchOff = (p: IconProps) => (
  <Svg size={24} joinRound={false} {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5M8.5 11h5" />
  </Svg>
);

export const IconClose = (p: IconProps) => (
  <Svg size={16} strokeWidth={2} joinRound={false} {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Svg>
);

export const IconBuilding = (p: IconProps) => (
  <Svg size={14} {...p}>
    <path d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16M15 9h4a1 1 0 0 1 1 1v11M3 21h18M8 8h3M8 12h3M8 16h3" />
  </Svg>
);

export const IconEye = (p: IconProps) => (
  <Svg size={16} {...p}>
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </Svg>
);

export const IconPipeline = (p: IconProps) => (
  <Svg size={16} joinRound={false} {...p}>
    <rect x="3" y="4" width="5" height="16" rx="1.5" />
    <rect x="10" y="4" width="5" height="11" rx="1.5" />
    <rect x="17" y="4" width="4" height="7" rx="1.5" />
  </Svg>
);

export const IconCalendar = (p: IconProps) => (
  <Svg size={16} joinRound={false} {...p}>
    <rect x="3" y="5" width="18" height="16" rx="3" />
    <path d="M3 10h18M8 3v4M16 3v4" />
  </Svg>
);

export const IconChevronLeft = (p: IconProps) => (
  <Svg size={16} strokeWidth={2} {...p}>
    <path d="m15 6-6 6 6 6" />
  </Svg>
);

export const IconChevronRight = (p: IconProps) => (
  <Svg size={16} strokeWidth={2} {...p}>
    <path d="m9 6 6 6-6 6" />
  </Svg>
);

export const IconChevronDown = (p: IconProps) => (
  <Svg size={16} strokeWidth={2} {...p}>
    <path d="m6 9 6 6 6-6" />
  </Svg>
);

export const IconRefresh = (p: IconProps) => (
  <Svg size={16} strokeWidth={2} {...p}>
    <path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />
  </Svg>
);

export const IconWarning = (p: IconProps) => (
  <Svg size={24} {...p}>
    <path d="M12 9v4M12 17h.01" />
    <path d="M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
  </Svg>
);

export const IconInbox = (p: IconProps) => (
  <Svg size={24} {...p}>
    <path d="M3 13h5l1.5 3h5L16 13h5" />
    <path d="M5.5 5h13L21 13v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6z" />
  </Svg>
);

export const IconDocLines = (p: IconProps) => (
  <Svg size={24} {...p}>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 3v5h5M9 13h6M9 17h4" />
  </Svg>
);

export const IconDoc = (p: IconProps) => (
  <Svg size={18} {...p}>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 3v5h5" />
  </Svg>
);

export const IconExternal = (p: IconProps) => (
  <Svg size={14} strokeWidth={2} {...p}>
    <path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" />
  </Svg>
);

export const IconShare = (p: IconProps) => (
  <Svg size={16} joinRound={false} {...p}>
    <circle cx="18" cy="5" r="2.5" />
    <circle cx="6" cy="12" r="2.5" />
    <circle cx="18" cy="19" r="2.5" />
    <path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4" />
  </Svg>
);

export const IconCheck = (p: IconProps) => (
  <Svg size={16} strokeWidth={2.2} {...p}>
    <path d="m5 12 5 5 9-10" />
  </Svg>
);

export const IconPencil = (p: IconProps) => (
  <Svg size={14} {...p}>
    <path d="M4 20h4L19 9l-4-4L4 16z" />
  </Svg>
);

export const IconInfo = (p: IconProps) => (
  <Svg size={16} joinRound={false} {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 8h.01" />
  </Svg>
);

export const IconTimeline = (p: IconProps) => (
  <Svg size={16} joinRound={false} {...p}>
    <circle cx="5" cy="12" r="2" />
    <circle cx="19" cy="12" r="2" />
    <path d="M7 12h10" />
  </Svg>
);

export const IconDownload = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 4v11" />
    <path d="m7 10 5 5 5-5" />
    <path d="M5 20h14" />
  </Svg>
);

export const IconPlus = (p: IconProps) => (
  <Svg strokeWidth={2.2} {...p}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
);
