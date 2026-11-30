import React from 'react';
import type { LucideProps } from 'lucide-react';
export * from 'lucide-react';

export interface IconProps extends LucideProps {
  size?: number | string;
  strokeWidth?: number;
  className?: string;
  color?: string;
}

/**
 * Standard Icon wrapper ensuring uniform 1.75px editorial stroke width
 * across all iconography in the Kundali Analysis Studio.
 */
export function createStyledIcon(
  IconComponent: React.ComponentType<LucideProps>
): React.FC<IconProps> {
  return function StyledIcon({
    size = 18,
    strokeWidth = 1.75,
    color = 'currentColor',
    className = '',
    ...props
  }: IconProps) {
    return (
      <IconComponent
        size={size}
        strokeWidth={strokeWidth}
        color={color}
        className={`app-icon ${className}`}
        {...props}
      />
    );
  };
}
