import React from 'react';

interface SaralRowProps {
    label: string;
    children: React.ReactNode;
    isCompact: boolean;
}

export const SaralRow = ({ label, children, isCompact }: SaralRowProps) => (
    <div className={`flex items-center max-sm:flex-col max-sm:items-start ${isCompact ? 'mb-1' : 'mb-2'}`}>
        <div className={`w-28 shrink-0 text-right pr-3 font-bold text-blue-800 uppercase leading-none max-sm:w-full max-sm:text-left max-sm:pr-0 max-sm:mb-1 ${isCompact ? 'text-[9px]' : 'text-[10px]'}`}>{label}</div>
        <div className="flex-1 flex gap-2 items-center max-sm:w-full max-sm:flex-wrap">
            {children}
        </div>
    </div>
);
