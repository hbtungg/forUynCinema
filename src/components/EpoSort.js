'use client';

import { useRouter } from 'next/navigation';
import { ChevronDown } from 'lucide-react';
import {
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuTrigger,
} from '@/components/liquid-glass/glass-dropdown-menu';

export default function EpoSort({ currentOrder, query }) {
  const router = useRouter();

  const options = [
    { label: 'Mới nhất', value: 'latest' },
    { label: 'Xem nhiều (Tất cả)', value: 'most-popular' },
    { label: 'Hot tuần này', value: 'top-weekly' },
    { label: 'Hot tháng này', value: 'top-monthly' },
    { label: 'Đánh giá cao', value: 'top-rated' },
    { label: 'Dài nhất', value: 'longest' },
    { label: 'Ngắn nhất', value: 'shortest' },
  ];

  const currentLabel = options.find(opt => opt.value === currentOrder)?.label || 'Mới nhất';

  const handleSelect = (val) => {
    router.push(`/epo?q=${query}&order=${val}&page=1`);
  };

  return (
    <div className="relative z-40 font-sans">
      <GlassDropdownMenu tempo="quick">
        <GlassDropdownMenuTrigger aria-label="Sắp xếp video">
          <span className="inline-flex items-center gap-2">
            <span className="text-[10px] uppercase tracking-widest text-white/60">Sắp xếp:</span>
            <span>{currentLabel}</span>
            <ChevronDown className="size-3.5 opacity-70" />
          </span>
        </GlassDropdownMenuTrigger>
        <GlassDropdownMenuContent align="end">
          {options.map((opt) => (
            <GlassDropdownMenuItem key={opt.value} onSelect={() => handleSelect(opt.value)}>
              <span className="flex w-full items-center justify-between gap-3">
                <span>{opt.label}</span>
                {currentOrder === opt.value && <span className="text-[8px]">●</span>}
              </span>
            </GlassDropdownMenuItem>
          ))}
        </GlassDropdownMenuContent>
      </GlassDropdownMenu>
    </div>
  );
}