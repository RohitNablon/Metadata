import { cn } from '@/lib/utils';

export interface LoadingSpinnerProps {
    size?: 'sm' | 'md' | 'lg' | 'xl';
    color?: 'cyan' | 'purple' | 'gradient';
    text?: string;
    fullScreen?: boolean;
    className?: string;
}

export function LoadingSpinner({
    size = 'md',
    color = 'gradient',
    text,
    fullScreen = false,
    className
}: LoadingSpinnerProps) {
    const sizeClasses = {
        sm: 'w-4 h-4 border-2',
        md: 'w-8 h-8 border-2',
        lg: 'w-12 h-12 border-3',
        xl: 'w-16 h-16 border-4'
    };

    const colorClasses = {
        cyan: 'border-cyan-500 border-t-transparent',
        purple: 'border-purple-500 border-t-transparent',
        gradient: 'border-transparent'
    };

    const spinner = (
        <div className="flex flex-col items-center gap-4">
            <div className="relative">
                {/* Outer glow ring */}
                <div
                    className={cn(
                        'rounded-full animate-spin',
                        sizeClasses[size],
                        color === 'gradient' ? 'border-transparent' : ''
                    )}
                    style={
                        color === 'gradient'
                            ? {
                                background: 'conic-gradient(from 0deg, transparent, #06b6d4, #8b5cf6, transparent)',
                                WebkitMask: 'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 0)',
                                mask: 'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 0)'
                            }
                            : undefined
                    }
                />

                {/* Inner spinning circle */}
                <div
                    className={cn(
                        'absolute inset-0 rounded-full animate-spin',
                        sizeClasses[size],
                        color === 'gradient' ? '' : colorClasses[color]
                    )}
                    style={
                        color === 'gradient'
                            ? {
                                borderTop: '3px solid #06b6d4',
                                borderRight: '3px solid #8b5cf6',
                                borderBottom: '3px solid transparent',
                                borderLeft: '3px solid transparent'
                            }
                            : undefined
                    }
                />

                {/* Center dot */}
                <div className="absolute inset-0 flex items-center justify-center">
                    <div
                        className={cn(
                            'rounded-full bg-gradient-to-br from-cyan-400 to-purple-500 animate-pulse',
                            size === 'sm' ? 'w-1 h-1' : size === 'md' ? 'w-1.5 h-1.5' : size === 'lg' ? 'w-2 h-2' : 'w-3 h-3'
                        )}
                    />
                </div>
            </div>

            {text && <div className="text-gray-400 text-sm font-medium animate-pulse">{text}</div>}
        </div>
    );

    if (fullScreen) {
        return (
            <div className={cn('fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm', className)}>
                {spinner}
            </div>
        );
    }

    return <div className={cn('flex items-center justify-center', className)}>{spinner}</div>;
}
