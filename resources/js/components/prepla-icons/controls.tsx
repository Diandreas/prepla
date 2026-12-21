import { defineIcon } from './base';

export const Menu = defineIcon(
    'Menu',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.4" d="M3 5h18M3 12h18M3 19h13" />
    </>,
);
export const Check = defineIcon(
    'Check',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.7" d="M3.8 12.1l5.1 5.3 11-11.1" />
    </>,
);
export const CircleCheck = defineIcon(
    'CircleCheck',
    <>
        <path fill="var(--pp-blue)" d="M12 1.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21Z" />
        <path fill="none" stroke="var(--pp-ice)" strokeWidth="2.3" d="M6.8 12l3.5 3.6 6.9-7.4" />
    </>,
);
export const CheckCircle2 = CircleCheck;
export const CircleDashed = defineIcon(
    'CircleDashed',
    <>
        <circle cx="12" cy="12" r="9.5" fill="none" stroke="var(--pp-blue)" strokeDasharray="2 4" />
    </>,
);
export const Circle = defineIcon(
    'Circle',
    <>
        <circle cx="12" cy="12" r="9.5" fill="none" stroke="var(--pp-blue)" />
    </>,
);
export const CircleDot = defineIcon(
    'CircleDot',
    <>
        <circle cx="12" cy="12" r="9.5" fill="none" stroke="var(--pp-blue)" />
        <path fill="var(--pp-blue)" d="M12 7l4.4 2.5v5L12 17l-4.4-2.5v-5Z" />
    </>,
);
export const X = defineIcon(
    'X',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.4" d="M5 5l14 14M5 19 19 5" />
    </>,
);
export const XCircle = defineIcon(
    'XCircle',
    <>
        <path fill="var(--pp-blue)" d="M12 1.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21Z" />
        <path fill="none" stroke="var(--pp-ice)" strokeWidth="2.2" d="M8 8l8 8M8 16l8-8" />
    </>,
);
export const Square = defineIcon(
    'Square',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2" d="M4 3h16l1 1v16l-1 1H4l-1-1V4Z" />
    </>,
);
export const LoaderCircle = defineIcon(
    'LoaderCircle',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.8" d="M21 12a9 9 0 1 1-9-9" />
        <path fill="var(--pp-gold)" d="M17 1l3.6 2v4l-3.6 2-3.5-2V3Z" />
    </>,
);
export const Loader2 = LoaderCircle;
export const Plus = defineIcon(
    'Plus',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.4" d="M3 12h18M12 3v18" />
    </>,
);
export const Minus = defineIcon(
    'Minus',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.4" d="M3 12h18" />
    </>,
);
export const RotateCw = defineIcon(
    'RotateCw',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.25" d="M21 5v6h-6M21 11a9 9 0 1 0-1.5 6" />
    </>,
);
export const RotateCcw = defineIcon(
    'RotateCcw',
    <>
        <g transform="translate(24) scale(-1 1)">
            <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.25" d="M21 5v6h-6M21 11a9 9 0 1 0-1.5 6" />
        </g>
    </>,
);
export const RefreshCw = defineIcon(
    'RefreshCw',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.2" d="M21 4v6h-6m6 0a9 9 0 0 0-16-3M3 20v-6h6m-6 0a9 9 0 0 0 16 3" />
    </>,
);
export const Shuffle = defineIcon(
    'Shuffle',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2" d="M3 6h3c6 0 6 12 12 12h3l-3-3m3 3-3 3M3 18h3l3-3M15 7l2-1h4l-3-3m3 3-3 3" />
    </>,
);
export const MoreHorizontal = defineIcon(
    'MoreHorizontal',
    <>
        <path fill="var(--pp-blue)" d="M2 10h4v4H2Zm8 0h4v4h-4Zm8 0h4v4h-4Z" />
    </>,
);
export const GripVertical = defineIcon(
    'GripVertical',
    <>
        <path fill="var(--pp-blue)" d="M6 2h4v4H6Zm8 0h4v4h-4ZM6 10h4v4H6Zm8 0h4v4h-4ZM6 18h4v4H6Zm8 0h4v4h-4Z" />
    </>,
);
export const Play = defineIcon(
    'Play',
    <>
        <path fill="var(--pp-blue)" d="M5 3l1-.6 16 9.1v1L6 21.6 5 21Z" />
        <path fill="var(--pp-sky)" d="M5 3l17 9H5Z" />
    </>,
);
export const Pause = defineIcon(
    'Pause',
    <>
        <path fill="var(--pp-blue)" d="M5 3h5v18H5Zm9 0h5v18h-5Z" />
    </>,
);
export const PlayCircle = defineIcon(
    'PlayCircle',
    <>
        <path fill="var(--pp-blue)" d="M12 1.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21Z" />
        <path fill="var(--pp-ice)" d="M9 6.5 18 12l-9 5.5Z" />
    </>,
);
export const Info = defineIcon(
    'Info',
    <>
        <path fill="var(--pp-blue)" d="M12 1.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21Z" />
        <path fill="var(--pp-ice)" d="M11 6h2.2v2.5H11Zm0 4h2.2v8H11Z" />
    </>,
);
export const AlertCircle = defineIcon(
    'AlertCircle',
    <>
        <path fill="var(--pp-blue)" d="M12 1.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21Z" />
        <path fill="var(--pp-ice)" d="M10.8 6h2.4v8h-2.4ZM11 16h2.2v2.4H11Z" />
    </>,
);
export const AlertTriangle = defineIcon(
    'AlertTriangle',
    <>
        <path fill="var(--pp-blue)" d="M11 2h2l10 18-1 1H2l-1-1Z" />
        <path fill="var(--pp-ice)" d="M11 8h2v6h-2Zm0 8h2v2h-2Z" />
    </>,
);
export const TriangleAlert = AlertTriangle;
export const Help = defineIcon(
    'Help',
    <>
        <path fill="var(--pp-blue)" d="M12 1.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21Z" />
        <path fill="none" stroke="var(--pp-ice)" strokeWidth="2.3" d="M8.4 9A3.5 3.5 0 1 1 14 12l-2 1.6v.7m0 3.4v.1" />
    </>,
);
export const Search = defineIcon(
    'Search',
    <>
        <path fill="none" stroke="var(--pp-navy)" strokeWidth="2.8" d="M15 15l6 6" />
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.4" d="M10 2.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 1 0 0-15Z" />
        <path fill="none" stroke="var(--pp-gold)" strokeWidth="2" d="M6.5 10A3.5 3.5 0 0 1 10 6.5" />
    </>,
);
export const TrendingUp = defineIcon(
    'TrendingUp',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.5" d="M2 18l7-7 4 4 9-9" />
        <path fill="none" stroke="var(--pp-gold)" strokeWidth="2.5" d="M15 6h7v7" />
    </>,
);
export const TrendingDown = defineIcon(
    'TrendingDown',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.5" d="M2 6l7 7 4-4 9 9" />
        <path fill="none" stroke="var(--pp-gold)" strokeWidth="2.5" d="M15 18h7v-7" />
    </>,
);
export const Bold = defineIcon(
    'Bold',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.8" d="M6 12h7a4.4 4.4 0 0 0 0-8H6v16h9a4 4 0 0 0 0-8h-2" />
    </>,
);
export const Italic = defineIcon(
    'Italic',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.3" d="M10 4h10m-6 16H4m11-16L9 20" />
    </>,
);
export const Underline = defineIcon(
    'Underline',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.2" d="M5 3v7a7 7 0 0 0 14 0V3M4 21h16" />
    </>,
);
export const List = defineIcon(
    'List',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.5" d="M3 5h.2M3 12h.2M3 19h.2M9 5h12M9 12h12M9 19h12" />
    </>,
);
export const ListOrdered = defineIcon(
    'ListOrdered',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2" d="M3 4l2-1v6M2 15q3-3 4 0l-4 5h4M10 6h11M10 17h11" />
    </>,
);
export const Code2 = defineIcon(
    'Code2',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.2" d="M7 6l-5 6 5 6M17 6l5 6-5 6M14 3l-4 18" />
    </>,
);
export const Heading2 = defineIcon(
    'Heading2',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.3" d="M3 5v14m9-14v14M3 12h9M16 13q1-3 5-1 2 2-5 8h6" />
    </>,
);
export const Heading3 = defineIcon(
    'Heading3',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.3" d="M3 5v14m9-14v14M3 12h9M16 11h5l-4 4q8 2 1 5h-2" />
    </>,
);
const arrow = <path d="M2 10.7h14.8l-5.5-5.5L13 3.4l8.6 8.6-8.6 8.6-1.7-1.8 5.5-5.5H2Z" />;
const chevron = <path d="m7.5 5 1.8-1.8 8.8 8.8-8.8 8.8L7.5 19l7-7Z" />;
export const ArrowRight = defineIcon('ArrowRight', arrow);
export const ArrowLeft = defineIcon('ArrowLeft', <g transform="rotate(180 12 12)">{arrow}</g>);
export const ArrowUp = defineIcon('ArrowUp', <g transform="rotate(-90 12 12)">{arrow}</g>);
export const ArrowDown = defineIcon('ArrowDown', <g transform="rotate(90 12 12)">{arrow}</g>);
export const ArrowUpRight = defineIcon('ArrowUpRight', <g transform="rotate(-45 12 12)">{arrow}</g>);
export const ChevronRight = defineIcon('ChevronRight', chevron);
export const ChevronLeft = defineIcon('ChevronLeft', <g transform="rotate(180 12 12)">{chevron}</g>);
export const ChevronUp = defineIcon('ChevronUp', <g transform="rotate(-90 12 12)">{chevron}</g>);
export const ChevronDown = defineIcon('ChevronDown', <g transform="rotate(90 12 12)">{chevron}</g>);
