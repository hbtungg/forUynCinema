import Image from 'next/image';

const VARIANTS = {
  lockup: {
    src: '/brand/logo-lockup.svg',
    width: 240,
    height: 60,
    sizes: {
      sm: 'h-6 w-auto',
      md: 'h-7 sm:h-8 w-auto',
      lg: 'h-10 sm:h-11 w-auto',
    },
  },
  mark: {
    src: '/brand/logo-mark.svg',
    width: 64,
    height: 64,
    sizes: {
      sm: 'size-6',
      md: 'size-7',
      lg: 'size-10',
    },
  },
};

export default function BrandLogo({
  variant = 'lockup',
  size = 'md',
  className = '',
  alt = 'Uynflix',
  priority = false,
}) {
  const config = VARIANTS[variant] || VARIANTS.lockup;
  const sizeClass = config.sizes[size] || config.sizes.md;

  return (
    <Image
      src={config.src}
      alt={alt}
      width={config.width}
      height={config.height}
      unoptimized
      priority={priority}
      draggable={false}
      className={`shrink-0 select-none object-contain ${sizeClass} ${className}`.trim()}
    />
  );
}
