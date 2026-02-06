import { cn } from '@/lib/utils';
import { GlassPanel } from './GlassPanel';

export interface CardProps {
    title?: string;
    children: React.ReactNode;
    className?: string;
    headerClassName?: string;
    bodyClassName?: string;
}

export function Card({ title, children, className, headerClassName, bodyClassName }: CardProps) {
    return (
        <GlassPanel className={cn('p-0', className)}>
            {title && (
                <div className={cn('px-6 py-4 border-b border-white/10', headerClassName)}>
                    <h3 className="text-lg font-bold text-white">{title}</h3>
                </div>
            )}
            <div className={cn(title ? 'p-6' : 'p-6', bodyClassName)}>
                {children}
            </div>
        </GlassPanel>
    );
}
