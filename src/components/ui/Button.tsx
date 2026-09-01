import React from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'secondary', size = 'md', className = '', children, ...rest }, ref) => (
    <button ref={ref} className={`ui-btn ui-btn-${variant} ui-btn-${size} ${className}`.trim()} {...rest}>
      {children}
    </button>
  )
);
Button.displayName = 'Button';

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  'aria-label': string;
  danger?: boolean;
  size?: 'sm' | 'md';
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ danger, size = 'md', className = '', children, ...rest }, ref) => (
    <button
      ref={ref}
      className={`ui-icon-btn ${danger ? 'danger' : ''} ${size === 'sm' ? 'sm' : ''} ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  )
);
IconButton.displayName = 'IconButton';
