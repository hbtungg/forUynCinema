'use client';
import { signIn, useSession } from "next-auth/react";
import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { authHref, getAuthReturnPath } from "@/lib/authNavigation";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import { GlassInput } from "@/components/liquid-glass/glass-input";
import { toast } from "@/components/liquid-glass/glass-toast";

function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const params = useSearchParams();
  const next = getAuthReturnPath(params.get("next"));
  const { status } = useSession();

  useEffect(() => {
    document.title = "Đăng nhập - Uynflix";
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
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false, 
      });

      if (!result?.ok || result.error) {
        setError("Email hoặc mật khẩu chưa đúng.");
        toast.error("Email hoặc mật khẩu chưa đúng");
        setLoading(false);
      } else {
        toast.success("Đăng nhập thành công!");
        router.replace(next);
        router.refresh();
      }
    } catch (err) {
      setError("Có lỗi hệ thống xảy ra, vui lòng kiểm tra lại!");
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
            Đăng nhập
          </p>
        </header>

        {/* THÔNG BÁO LỖI KÍNH MỜ */}
        {error && (
          <div role="alert" className="bg-[#141416] border border-white/15 text-neutral-300 text-[10px] font-bold uppercase p-4 rounded-xl mb-6 text-center tracking-wider">
            {error}
          </div>
        )}

        {params.get("registered") === "1" && !error && <p role="status" className="mb-4 text-sm">Đã tạo tài khoản. Anh có thể đăng nhập.</p>}
        {next.startsWith("/watch/") && <p className="mb-4 text-sm text-on-surface-variant">Đăng nhập để quay lại tập anh đã chọn.</p>}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="block text-sm font-medium text-white/85">Email</label>
            <GlassInput
              id="login-email"
              size="lg"
              type="email"
              autoComplete="email"
              value={email}
              onValueChange={setEmail}
              clearLabel="Xóa email"
              placeholder="Email"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="login-password" className="block text-sm font-medium text-white/85">Mật khẩu</label>
            <GlassInput
              id="login-password"
              size="lg"
              type="password"
              autoComplete="current-password"
              value={password}
              onValueChange={setPassword}
              clearable={false}
              placeholder="••••••••"
              required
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
                Đang đăng nhập…
              </span>
            ) : "Đăng nhập"}
          </GlassButton>
        </form>

        {/* PHẦN DƯỚI CHÂN FORM */}
        <footer className="mt-10 text-center border-t border-white/5 pt-6 space-y-4">
          <p className="text-[#808080] text-[10px] font-bold uppercase tracking-[0.2em]">
            Chưa có tài khoản?
            <Link 
              href={authHref("/register", next)}
              className="text-[#e8e8e8] ml-1.5 hover:text-[#ffffff] hover:underline transition-all"
            >
              Đăng ký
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
export default function LoginPage() {
  return <Suspense fallback={<p role="status" className="p-6 text-sm">Đang tải…</p>}><LoginForm /></Suspense>;
}
