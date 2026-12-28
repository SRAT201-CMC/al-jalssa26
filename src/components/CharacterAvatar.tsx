import React, { useState } from 'react';
import { getCharacterById } from '../shared/characters';

interface CharacterAvatarProps {
  characterId: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  highlighted?: boolean;
  dimmed?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<CharacterAvatarProps['size']>, string> = {
  xs: 'w-9 h-9',
  sm: 'w-12 h-12',
  md: 'w-16 h-16',
  lg: 'w-20 h-20',
  xl: 'w-28 h-28',
};

function SvgPortrait({ kind, accent }: { kind: 'chef' | 'poet' | 'strategist'; accent: string }) {
  if (kind === 'chef') {
    return (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <defs>
          <radialGradient id="bg-chef" cx="50%" cy="40%" r="70%">
            <stop offset="0%" stopColor="#F5E1BE" />
            <stop offset="100%" stopColor="#B56B2A" />
          </radialGradient>
        </defs>
        <rect width="120" height="120" fill="url(#bg-chef)" />
        {/* shoulders & apron */}
        <path d="M22 120 C24 88, 96 88, 98 120 Z" fill="#1F3B33" />
        <path d="M40 94 L80 94 L76 120 L44 120 Z" fill="#FAF6EC" />
        <path d="M52 94 L68 94 L66 112 L54 112 Z" fill={accent} />
        {/* neck & head */}
        <rect x="52" y="76" width="16" height="16" rx="6" fill="#C98A5B" />
        <circle cx="60" cy="60" r="22" fill="#D99B6C" />
        {/* ears */}
        <circle cx="38" cy="61" r="5" fill="#C98A5B" />
        <circle cx="82" cy="61" r="5" fill="#C98A5B" />
        {/* chef hat */}
        <path
          d="M36 45 C30 34, 38 22, 49 26 C53 16, 67 16, 71 26 C82 22, 90 34, 84 45 Z"
          fill="#FAF6EC"
          stroke="#4A2E1B"
          strokeWidth="2.5"
        />
        <rect x="38" y="40" width="44" height="10" rx="3" fill="#EFE7D5" stroke="#4A2E1B" strokeWidth="2.5" />
        {/* eyes & brows */}
        <path d="M48 56 Q52 53 56 56" stroke="#3B2314" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d="M64 56 Q68 53 72 56" stroke="#3B2314" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <circle cx="52" cy="61" r="2.8" fill="#2A1B12" />
        <circle cx="68" cy="61" r="2.8" fill="#2A1B12" />
        {/* mustache & smile */}
        <path d="M45 72 Q52 65 60 70 Q68 65 75 72 Q68 74 60 72 Q52 74 45 72 Z" fill="#3B2314" />
        <path d="M54 75 Q60 80 66 75" stroke="#6E2E1F" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === 'poet') {
    return (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <defs>
          <radialGradient id="bg-poet" cx="50%" cy="35%" r="72%">
            <stop offset="0%" stopColor="#E6D5F0" />
            <stop offset="100%" stopColor="#5D356B" />
          </radialGradient>
        </defs>
        <rect width="120" height="120" fill="url(#bg-poet)" />
        {/* cloak */}
        <path d="M18 120 C22 86, 98 86, 102 120 Z" fill="#3B2145" />
        <path d="M42 89 L60 112 L78 89" stroke="#D99B26" strokeWidth="3.5" fill="none" />
        {/* hair back */}
        <circle cx="60" cy="56" r="27" fill="#26192C" />
        {/* head */}
        <rect x="52" y="75" width="16" height="16" rx="6" fill="#C98A5B" />
        <circle cx="60" cy="60" r="21" fill="#E0A579" />
        {/* beret/cap */}
        <path d="M37 46 C42 29, 79 27, 86 44 C73 41, 47 42, 37 46 Z" fill="#2B1932" stroke="#D99B26" strokeWidth="2" />
        <circle cx="60" cy="30" r="3" fill="#D99B26" />
        {/* bangs */}
        <path d="M40 52 C46 42, 74 42, 80 52 C74 47, 46 47, 40 52 Z" fill="#26192C" />
        {/* eyes */}
        <circle cx="52" cy="60" r="2.7" fill="#221626" />
        <circle cx="68" cy="60" r="2.7" fill="#221626" />
        <circle cx="53" cy="59" r="0.9" fill="#FFF" />
        <circle cx="69" cy="59" r="0.9" fill="#FFF" />
        {/* warm smile */}
        <path d="M52 70 Q60 77 68 70" stroke="#7A3030" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        {/* golden quill */}
        <path d="M84 114 L96 72 C102 74, 102 88, 92 98 Z" fill="#FAF6EC" stroke="#D99B26" strokeWidth="1.8" />
        <path d="M84 114 L96 72" stroke="#D99B26" strokeWidth="1.8" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
      <defs>
        <radialGradient id="bg-strat" cx="50%" cy="35%" r="72%">
          <stop offset="0%" stopColor="#CBEFDE" />
          <stop offset="100%" stopColor="#145C49" />
        </radialGradient>
      </defs>
      <rect width="120" height="120" fill="url(#bg-strat)" />
      {/* blazer */}
      <path d="M20 120 C24 88, 96 88, 100 120 Z" fill="#162925" />
      <path d="M46 90 L60 116 L74 90" fill="#FAF6EC" />
      <path d="M56 96 L64 96 L62 114 L58 114 Z" fill="#D99B26" />
      {/* hair */}
      <path d="M33 62 C33 34, 87 34, 87 62 C87 86, 82 94, 76 92 L44 92 C38 94, 33 86, 33 62 Z" fill="#231F20" />
      {/* face */}
      <circle cx="60" cy="60" r="21" fill="#DDA177" />
      {/* scarf */}
      <path d="M42 78 C50 86, 70 86, 78 78 L82 90 C68 97, 52 97, 38 90 Z" fill={accent} />
      {/* sleek glasses */}
      <circle cx="51" cy="60" r="6.5" fill="none" stroke="#D99B26" strokeWidth="2.4" />
      <circle cx="69" cy="60" r="6.5" fill="none" stroke="#D99B26" strokeWidth="2.4" />
      <line x1="57.5" y1="60" x2="62.5" y2="60" stroke="#D99B26" strokeWidth="2.2" />
      <circle cx="51" cy="60" r="2.3" fill="#1B2120" />
      <circle cx="69" cy="60" r="2.3" fill="#1B2120" />
      {/* confident smile */}
      <path d="M53 71 Q60 76 67 71" stroke="#6E2E1F" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export const CharacterAvatar: React.FC<CharacterAvatarProps> = ({
  characterId,
  size = 'md',
  highlighted = false,
  dimmed = false,
  className = '',
}) => {
  const char = getCharacterById(characterId);
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      className={`relative rounded-full overflow-hidden shrink-0 select-none transition-transform duration-200 ${SIZE_CLASSES[size]} ${
        highlighted
          ? 'ring-4 ring-[#F2C96B] shadow-[0_0_24px_rgba(242,201,107,0.45)]'
          : 'ring-2 ring-[#D99B26]/70 shadow-lg'
      } ${dimmed ? 'opacity-45 grayscale' : ''} ${className}`}
      style={{ backgroundColor: char.accent }}
    >
      {char.imageUrl && !imgFailed ? (
        <img
          src={char.imageUrl}
          alt={char.name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-center"
        />
      ) : (
        <SvgPortrait kind={char.svgKind ?? 'chef'} accent={char.accent} />
      )}
    </div>
  );
};
