import React from 'react';
import { TopicGameProfile } from '../../engine/topicGameEngine';

interface Props {
  kind: TopicGameProfile['illustrationKind'];
  accent: string;
  secondary: string;
}

export function TopicGameIllustration({ kind, accent, secondary }: Props) {
  return (
    <div
      className="relative w-full h-36 sm:h-40 rounded-2xl overflow-hidden border flex items-center justify-center shrink-0"
      style={{
        background: `radial-gradient(circle at 25% 20%, ${accent}30, rgba(9,16,38,0.92) 72%)`,
        borderColor: `${accent}45`,
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 280 120" className="w-full h-full">
        <defs>
          <linearGradient id={`tg-${kind}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={accent} />
            <stop offset="100%" stopColor={secondary} />
          </linearGradient>
        </defs>
        {/* Subtle grid dots */}
        {[40, 90, 140, 190, 240].map((x) =>
          [25, 60, 95].map((y) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="1.1" fill="#94a3b8" opacity="0.28" />
          )),
        )}

        {kind === 'motion' && (
          <>
            <line x1="30" y1="98" x2="250" y2="98" stroke="#64748b" strokeWidth="1.5" />
            <path d="M 38 98 Q 140 6 242 98" fill="none" stroke={`url(#tg-${kind})`} strokeWidth="3" strokeDasharray="6 4" />
            <circle cx="140" cy="52" r="9" fill={accent} />
            <circle cx="140" cy="52" r="16" fill="none" stroke={accent} strokeOpacity="0.4" strokeWidth="2" />
            <polygon points="240,94 252,98 240,102" fill={secondary} />
          </>
        )}
        {kind === 'circuit' && (
          <>
            <rect x="65" y="24" width="150" height="72" rx="12" fill="none" stroke={`url(#tg-${kind})`} strokeWidth="3" />
            <rect x="115" y="16" width="50" height="16" rx="4" fill="#0f172a" stroke={accent} strokeWidth="2" />
            <circle cx="140" cy="96" r="12" fill="#0f172a" stroke={secondary} strokeWidth="2.5" />
            <path d="M 134 96 L 140 90 L 146 96 L 140 102 Z" fill={secondary} />
            <circle cx="65" cy="60" r="6" fill={accent} />
            <circle cx="215" cy="60" r="6" fill={accent} />
          </>
        )}
        {(kind === 'force' || kind === 'logic') && (
          <>
            <rect x="108" y="42" width="64" height="44" rx="8" fill="#0f172a" stroke={accent} strokeWidth="2.5" />
            <line x1="40" y1="64" x2="104" y2="64" stroke={secondary} strokeWidth="3" />
            <polygon points="104,58 114,64 104,70" fill={secondary} />
            <line x1="176" y1="64" x2="236" y2="64" stroke={accent} strokeWidth="3" />
            <polygon points="232,58 242,64 232,70" fill={accent} />
            <circle cx="140" cy="64" r="7" fill={`url(#tg-${kind})`} />
          </>
        )}
        {kind === 'wave' && (
          <>
            <path d="M 20 60 Q 52 14, 84 60 T 148 60 T 212 60 T 260 60" fill="none" stroke={accent} strokeWidth="3" />
            <path d="M 20 60 Q 52 94, 84 60 T 148 60 T 212 60 T 260 60" fill="none" stroke={secondary} strokeOpacity="0.65" strokeWidth="2" />
            <circle cx="84" cy="37" r="5" fill={accent} />
            <circle cx="212" cy="60" r="5" fill={secondary} />
          </>
        )}
        {(kind === 'atom' || kind === 'reaction') && (
          <>
            <ellipse cx="140" cy="60" rx="68" ry="24" fill="none" stroke={accent} strokeWidth="2" transform="rotate(24 140 60)" />
            <ellipse cx="140" cy="60" rx="68" ry="24" fill="none" stroke={secondary} strokeWidth="2" transform="rotate(-24 140 60)" />
            <ellipse cx="140" cy="60" rx="68" ry="24" fill="none" stroke="#94a3b8" strokeOpacity="0.5" strokeWidth="1.5" />
            <circle cx="140" cy="60" r="12" fill={`url(#tg-${kind})`} />
            <circle cx="198" cy="38" r="5" fill={accent} />
            <circle cx="84" cy="82" r="5" fill={secondary} />
          </>
        )}
        {kind === 'periodic' && (
          <>
            {[0, 1, 2, 3].map((col) => (
              <g key={col}>
                <rect
                  x={52 + col * 46}
                  y={28 + (col % 2) * 14}
                  width="36"
                  height="46"
                  rx="8"
                  fill="#0f172a"
                  stroke={col % 2 === 0 ? accent : secondary}
                  strokeWidth="2.2"
                />
                <circle cx={70 + col * 46} cy={46 + (col % 2) * 14} r="6" fill={col % 2 === 0 ? accent : secondary} opacity="0.85" />
              </g>
            ))}
          </>
        )}
        {(kind === 'equation' || kind === 'calculus') && (
          <>
            <line x1="36" y1="96" x2="244" y2="96" stroke="#64748b" strokeWidth="1.5" />
            <line x1="140" y1="16" x2="140" y2="104" stroke="#64748b" strokeWidth="1.5" />
            <path d="M 48 92 Q 140 4 232 92" fill="none" stroke={`url(#tg-${kind})`} strokeWidth="3.2" />
            <circle cx="96" cy="54" r="5" fill={accent} />
            <circle cx="184" cy="54" r="5" fill={secondary} />
          </>
        )}
        {(kind === 'geometry' || kind === 'trig') && (
          <>
            <circle cx="140" cy="60" r="40" fill="none" stroke={secondary} strokeOpacity="0.55" strokeWidth="2" strokeDasharray="4 4" />
            <polygon points="104,88 176,88 140,26" fill={`${accent}22`} stroke={accent} strokeWidth="3" />
            <rect x="140" y="76" width="12" height="12" fill="none" stroke={secondary} strokeWidth="2" />
            <circle cx="140" cy="26" r="5" fill={accent} />
          </>
        )}
      </svg>
    </div>
  );
}
