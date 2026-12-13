'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Unlock, KeyRound } from 'lucide-react';
import { GlassInput } from '@/components/liquid-glass/glass-input';
import {
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuTrigger,
} from '@/components/liquid-glass/glass-dropdown-menu';
import { toast } from '@/components/liquid-glass/glass-toast';

const SECRET_KEYWORD = "ghequa";

export default function SecretChat() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const router = useRouter();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (input.toLowerCase() === SECRET_KEYWORD) {
      setOpen(false);
      setInput('');
      router.push('/epo');
    } else {
      toast.error('Mật mã chưa đúng');
      setInput('');
    }
  };

  return (
    <div className="shrink-0 font-sans" style={{ fontFamily: "var(--font-main)" }}>
      <GlassDropdownMenu open={open} onOpenChange={setOpen} tempo="quick">
        <GlassDropdownMenuTrigger
          aria-label="Private Channel"
          title="Private Channel"
          className="w-10 !px-0 justify-center [--glass-tint:#ffffff] [--glass-cover:0.14] !text-white"
        >
          {open ? <Unlock className="animate-pulse" /> : <Lock />}
        </GlassDropdownMenuTrigger>

        <GlassDropdownMenuContent align="end" className="w-64 p-4 space-y-2.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-neutral-900 group-data-[glass-tone=dark]/glass:text-white">
            <span>✨</span> Private Channel
          </p>
          <div className="flex items-center gap-2 text-xs text-neutral-600 group-data-[glass-tone=dark]/glass:text-[#b8b8b8] italic">
            <KeyRound className="w-3.5 h-3.5 opacity-60 shrink-0" />
            <span>&quot;One Piece&quot;</span>
          </div>
          <form onSubmit={handleSubmit} onKeyDown={(e) => e.stopPropagation()}>
            <GlassInput
              size="md"
              type="text"
              value={input}
              onValueChange={setInput}
              placeholder="Nhập mật mã..."
              clearLabel="Xóa mật mã"
              autoComplete="off"
              className="w-full"
            />
          </form>
        </GlassDropdownMenuContent>
      </GlassDropdownMenu>
    </div>
  );
}