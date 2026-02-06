import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

export type ButtonVariant = 'primary' | 'success' | 'danger' | 'ghost' | 'outline' | 'link';
export type SizeVariant = 'sm' | 'md' | 'lg' | 'xl';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: ButtonVariant;
    size?: SizeVariant;
    icon?: LucideIcon;
    iconPosition?: 'left' | 'right';
    isLoading?: boolean;
    children: React.ReactNode;
}

export function Button({
    variant = 'primary',
    size = 'md',
    icon: Icon,
    iconPosition = 'left',
    isLoading = false,
    className,
    children,
    disabled,
    ...props
}: ButtonProps) {
    const variantClasses = {
        primary: 'bg-[#00d4ff] text-black hover:bg-[#00b8e6] font-semibold shadow-lg shadow-cyan-500/50',
        success: 'bg-green-500 text-white hover:bg-green-600 font-semibold',
        danger: 'bg-red-500 text-white hover:bg-red-600 font-semibold',
        ghost: 'bg-[#161b22] text-white border border-cyan-500/40 hover:bg-[#1c2128] hover:border-cyan-500',
        outline: 'bg-transparent text-white border border-cyan-500/40 hover:bg-[#161b22]',
        link: 'bg-transparent text-[#00d4ff] border-none hover:text-[#00b8e6] hover:underline'
    };

    const sizeClasses = {
        sm: 'px-3 py-1.5 text-xs',
        md: 'px-4 py-2 text-sm',
        lg: 'px-6 py-3 text-base',
        xl: 'px-8 py-4 text-lg'
    };

    const iconSizeClasses = {
        sm: 'w-3 h-3',
        md: 'w-4 h-4',
        lg: 'w-5 h-5',
        xl: 'w-6 h-6'
    };

    return (
        <button
            className={cn(
                'rounded-lg transition-all duration-200 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed',
                variantClasses[variant],
                sizeClasses[size],
                className
            )}
            disabled={disabled || isLoading}
            {...props}
        >
            {isLoading && (
                <div className={cn('animate-spin rounded-full border-2 border-current border-t-transparent', iconSizeClasses[size])} />
            )}
            {!isLoading && Icon && iconPosition === 'left' && <Icon className={iconSizeClasses[size]} />}
            {children}
            {!isLoading && Icon && iconPosition === 'right' && <Icon className={iconSizeClasses[size]} />}
        </button>
    );
}
