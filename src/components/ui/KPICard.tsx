import { cn } from '@/lib/utils';
import { LucideIcon, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { GlassPanel } from './GlassPanel';

export interface KPICardProps {
    title: string;
    value: string | number;
    icon?: LucideIcon;
    trend?: 'up' | 'down' | 'neutral';
    change?: number;
    color?: 'cyan' | 'green' | 'red' | 'yellow';
    className?: string;
}

export function KPICard({
    title,
    value,
    icon: Icon,
    trend,
    change,
    color = 'cyan',
    className
}: KPICardProps) {
    const colorClasses = {
        cyan: 'text-cyan-400',
        green: 'text-green-400',
        red: 'text-red-400',
        yellow: 'text-yellow-400'
    };

    const trendIcons = {
        up: TrendingUp,
        down: TrendingDown,
        neutral: Minus
    };

    const trendColors = {
        up: 'text-green-400',
        down: 'text-red-400',
        neutral: 'text-gray-400'
    };

    const TrendIcon = trend ? trendIcons[trend] : null;

    return (
        <GlassPanel className={cn('p-6', className)}>
            <div className="flex items-start justify-between">
                <div className="flex-1">
                    <p className="text-sm text-gray-400 mb-1">{title}</p>
                    <p className={cn('text-3xl font-bold', colorClasses[color])}>{value}</p>

                    {trend && change !== undefined && (
                        <div className={cn('flex items-center gap-1 mt-2 text-sm', trendColors[trend])}>
                            {TrendIcon && <TrendIcon className="w-4 h-4" />}
                            <span>{change > 0 ? '+' : ''}{change}%</span>
                        </div>
                    )}
                </div>

                {Icon && (
                    <div className={cn('p-3 rounded-lg bg-white/5', colorClasses[color])}>
                        <Icon className="w-6 h-6" />
                    </div>
                )}
            </div>
        </GlassPanel>
    );
}
