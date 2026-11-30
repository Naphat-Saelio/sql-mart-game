import type { ButtonHTMLAttributes } from 'react';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'accent'
  | 'success'
  | 'danger'
  | 'quiet';

export type ButtonSize = 'xs' | 'sm' | 'md';

const BASE =
  'inline-flex items-center justify-center font-medium select-none transition-[transform,background-color,opacity] duration-150 ease-out active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none';

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-ink text-surface hover:opacity-90 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]',
  secondary: 'bg-surface text-ink shadow-btn hover:bg-inset',
  ghost: 'bg-hover-2 text-ink hover:bg-line-strong',
  accent:
    'bg-accent text-white hover:bg-accent-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]',
  success:
    'bg-green text-white hover:brightness-95 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]',
  danger:
    'bg-red text-white hover:brightness-95 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]',
  quiet: 'text-ink-2 hover:text-ink hover:bg-hover',
};

const SIZES: Record<ButtonSize, string> = {
  xs: 'h-7 rounded-full px-2.5 text-[12px] leading-none gap-1',
  sm: 'h-[30px] rounded-full px-3 text-[13px] leading-none gap-1.5',
  md: 'rounded-full px-4 py-2.5 text-[13px] leading-none gap-2',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`${BASE} ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    />
  );
}
