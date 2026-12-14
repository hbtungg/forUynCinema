'use client';
import { Suspense, useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { authHref, getAuthReturnPath } from "@/lib/authNavigation";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import { GlassInput } from "@/components/liquid-glass/glass-input";
import { toast } from "@/components/liquid-glass/glass-toast";

function RegisterForm() {
  const [formData, setFormData] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const params = useSearchParams();
  const next = getAuthReturnPath(params.get("next"));
  const { status } = useSession();

  // 🚀 ĐÃ THÊM: Đồng bộ đổi tên tab tự động ngay khi nạp trang đăng ký
  useEffect(() => {
    document.title = "Đăng ký - Uynflix";
  }, []);

  useEffect(() => {
    if (status === "authenticated") {
      router.replace(next);
    }
  }, [status, router, next]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
        signal: AbortSignal.timeout(15000),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(res.status < 500 && data?.error ? data.error : "Chưa thể tạo tài khoản. Anh thử lại nhé.");
        return;
      }
      toast.success("Đã tạo tài khoản thành công!");
      const login = authHref("/login", next);
      router.replace(login + (login.includes("?") ? "&" : "?") + "registered=1");
    } catch {
      setError("Không kết nối được. Kiểm tra mạng rồi thử lại nhé.");
    } finally {
      setLoading(false);
    }
  };

  return (
    /* 🚀 ĐÃ SỬA: Sử dụng bg-transparent để lộ Shader chạy ngầm lộng lẫy dưới gầm trang */
    <div className="min-h-[65svh] bg-transparent flex items-center justify-center py-6 font-sans relative overflow-x-clip" style={{ fontFamily: "var(--font-main)" }}>
      
      {/* Hào quang Moonlight Gold mờ sương vuốt nhẹ góc trên */}
      

      {/* HỘP KÉN TRUNG TÂM TẦNG 4 */}
      <div className="w-full max-w-md cinema-panel p-5 sm:p-8 md:p-10 rounded-2xl relative z-10 animate-in fade-in zoom-in-95 duration-300">
        
        {/* LOGO THƯƠNG HIỆU PHÁT SÁNG CHUẨN MIDNIGHT TEXT GLOW */}
        <header className="flex flex-col items-center justify-center mb-10">
          <Link href="/home" className="block select-none transition-transform duration-300 hover:scale-105">
            <span 
              className="text-3xl font-bold tracking-[0.2em] text-[#e8e8e8] font-sans"
              style={{ textShadow: 'none' }}
            >
              UYNFLIX
            </span>
          </Link>
          <p className="text-[#808080] text-[9px] font-bold uppercase mt-3 tracking-[0.45em]">
            Đăng ký
          </p>
        </header>

        {/* THÔNG BÁO LỖI KÍNH MỜ */}
        {error && (
          <div role="alert" className="bg-[#141416] border border-white/15 text-neutral-300 text-[10px] font-bold uppercase p-4 rounded-xl mb-6 text-center tracking-wider">
            {error}
          </div>
        )}

        {/* FORM ĐĂNG KÝ LIQUID GLASS */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="register-text" className="block text-sm font-medium text-white/85">Họ và tên</label>
            <GlassInput
              id="register-text"
              size="lg"
              type="text"
              autoComplete="name"
              required
              clearLabel="Xóa tên"
              placeholder="Tên của bạn"
              value={formData.name}
              onValueChange={(val) => setFormData((prev) => ({ ...prev, name: val }))}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="register-email" className="block text-sm font-medium text-white/85">Email</label>
            <GlassInput
              id="register-email"
              size="lg"
              type="email"
              autoComplete="email"
              required
              clearLabel="Xóa email"
              placeholder="xxx@gmail.com"
              value={formData.email}
              onValueChange={(val) => setFormData((prev) => ({ ...prev, email: val }))}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="register-password" className="block text-sm font-medium text-white/85">Mật khẩu</label>
            <GlassInput
              id="register-password"
              size="lg"
              type="password"
              autoComplete="new-password"
              required
              clearable={false}
              placeholder="••••••••"
              value={formData.password}
              onValueChange={(val) => setFormData((prev) => ({ ...prev, password: val }))}
            />
          </div>

          <GlassButton
            type="submit"
            size="lg"
            material="tinted"
            disabled={loading}
            className="w-full bg-white text-black mt-6"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Đang tạo tài khoản…
              </span>
            ) : "Tạo tài khoản"}
          </GlassButton>
        </form>
        
        {/* PHẦN DƯỚI CHÂN FORM */}
        <footer className="mt-10 text-center border-t border-white/5 pt-6 space-y-4">
          <p className="text-[#808080] text-[10px] font-bold uppercase tracking-[0.2em]">
            Đã có tài khoản?
            <Link 
              href={authHref("/login", next)}
              className="text-[#e8e8e8] ml-1.5 hover:text-[#ffffff] hover:underline transition-all"
            >
              Đăng nhập
            </Link>
          </p>

          <Link 
            href="/home" 
            className="text-[#808080] text-[9px] font-bold uppercase hover:text-[#ffffff] transition-colors tracking-[0.25em] inline-flex items-center gap-2 group"
          >
            <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" /> 
            Về trang chủ
          </Link>
        </footer>
      </div>
    </div>
  );
}
export default function RegisterPage() {
  return <Suspense fallback={<p role="status" className="p-6 text-sm">Đang tải…</p>}><RegisterForm /></Suspense>;
}
