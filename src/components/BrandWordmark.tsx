interface BrandWordmarkProps {
  siteTitle?: string;
  size?: 'navbar' | 'drawer' | 'footer';
  showSubtitle?: boolean;
}

function splitWordmarkParts(rawTitle?: string): {
  primary: string;
  secondary: string;
} {
  const cleaned = (rawTitle ?? '').trim();
  if (!cleaned) {
    return { primary: 'MUKITU', secondary: 'Inside' };
  }

  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return { primary: parts[0].toUpperCase(), secondary: '' };
  }

  return {
    primary: parts[0].toUpperCase(),
    secondary: parts.slice(1).join(' '),
  };
}

export function BrandWordmark({
  siteTitle,
  size = 'navbar',
  showSubtitle = true,
}: BrandWordmarkProps) {
  const { primary, secondary } = splitWordmarkParts(siteTitle);

  const primarySizeClass =
    size === 'footer'
      ? 'text-[22px] sm:text-[25px] tracking-[0.06em]'
      : size === 'drawer'
        ? 'text-[17px] tracking-[0.06em]'
        : 'text-[14.5px] min-[375px]:text-[16.5px] sm:text-[20px] md:text-[21px] tracking-[0.04em] sm:tracking-[0.06em]';

  const secondarySizeClass =
    size === 'footer'
      ? 'text-[27px] sm:text-[31px]'
      : size === 'drawer'
        ? 'text-[21px]'
        : 'text-[18.5px] min-[375px]:text-[20.5px] sm:text-[25px] md:text-[26px]';

  const dividerClass =
    size === 'footer'
      ? 'h-5 sm:h-[22px] mx-2.5'
      : size === 'drawer'
        ? 'h-4 mx-2'
        : 'h-3.5 min-[375px]:h-4 sm:h-5 mx-1.5 sm:mx-2.5';

  return (
    <span className="inline-flex flex-col items-start text-left whitespace-nowrap shrink-0 select-none">
      <span className="inline-flex items-baseline leading-none whitespace-nowrap">
        <span
          className={`font-masthead-caps font-bold uppercase leading-none text-[#0B1220] dark:text-[#F8FAFC] group-hover:text-[#0B1220] dark:group-hover:text-[#FFFFFF] transition-colors ${primarySizeClass}`}
        >
          {primary}
        </span>

        {secondary && (
          <>
            <span
              aria-hidden="true"
              className={`inline-block w-px self-center shrink-0 bg-gradient-to-b from-[#0D9488]/25 via-[#0D9488] to-[#B45309]/70 dark:from-[#2DD4BF]/30 dark:via-[#2DD4BF] dark:to-[#F59E0B]/75 ${dividerClass}`}
            />
            <span
              className={`font-masthead italic font-semibold tracking-[0.015em] leading-[0.86] text-[#1E293B] dark:text-[#CBD5E1] group-hover:text-[#0D9488] dark:group-hover:text-[#2DD4BF] transition-colors ${secondarySizeClass}`}
            >
              {secondary}
            </span>
          </>
        )}
      </span>

      {showSubtitle && (
        <span
          className={`font-sans uppercase font-medium tracking-[0.14em] text-[10px] text-slate-600 dark:text-slate-400 leading-none ${
            size === 'navbar'
              ? 'hidden sm:block mt-1'
              : 'block mt-1.5'
          }`}
        >
          RESEARCH &amp; AI MONOGRAPH
        </span>
      )}
    </span>
  );
}
