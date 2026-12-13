'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Unlock, KeyRound } from 'lucide-react';
import {
  GlassInput,
  GlassPopover,
  GlassPopoverContent,
  GlassPopoverTitle,
  GlassPopoverTrigger,
  toast,
} from '@/components/liquid-glass';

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
      <GlassPopover open={open} onOpenChange={setOpen} from="top" tempo="quick">
        <GlassPopoverTrigger
          aria-label="Private Channel"
          title="Private Channel"
          className="!h-10 !w-10 !px-0 justify-center"
        >
          {open ? <Unlock className="animate-pulse" /> : <Lock />}
        </GlassPopoverTrigger>

        <GlassPopoverContent over="edge" side="bottom" align="end" sideOffset={10} className="w-64 p-4">
          <GlassPopoverTitle className="flex items-center gap-1.5 text-xs uppercase tracking-[0.2em]">
            <span>✨</span> Private Channel
          </GlassPopoverTitle>
          <div className="flex items-center gap-2 text-xs text-[#b8b8b8] italic">
            <KeyRound className="w-3.5 h-3.5 opacity-60 shrink-0" />
            <span>&quot;One Piece&quot;</span>
          </div>
          <form onSubmit={handleSubmit}>
            <GlassInput
              size="md"
              type="text"
              value={input}
              onValueChange={setInput}
              placeholder="Nhập mật mã..."
              clearLabel="Xóa mật mã"
              autoComplete="off"
            />
          </form>
        </GlassPopoverContent>
      </GlassPopover>
    </div>
  );
}