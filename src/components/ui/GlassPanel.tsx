import { cn } from '@/lib/utils';

export interface GlassPanelProps {
    children: React.ReactNode;
    className?: string;
    borderColor?: string;
}

export function GlassPanel({ children, className, borderColor = 'border-white/10' }: GlassPanelProps) {
    return (
        <div className={cn('glass-panel rounded-xl p-6 border', borderColor, className)}>
            {children}
        </div>
    );
}
