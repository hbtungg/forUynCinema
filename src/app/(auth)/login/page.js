'use client';

import { signIn, useSession } from "next-auth/react";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Lock, Mail, Play } from "lucide-react";
import { authHref, getAuthReturnPath } from "@/lib/authNavigation";
import {
  ThemeActionButton as GlassActionButton,
  ThemeInput as GlassInput,
  toast,
  useTheme,
} from "@/components/theme";

function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const formRef = useRef(null);
  const submitWrapRef = useRef(null);
  const router = useRouter();
  const params = useSearchParams();
  const next = getAuthReturnPath(params.get("next"));
  const { status } = useSession();
  const { theme } = useTheme();

  useEffect(() => {
    document.title = "Đăng nhập - Uynflix";
  }, []);

  useEffect(() => {
    if (status === "authenticated") {
      router.replace(next);
    }
  }, [status, router, next]);

  const handleLoginAction = async () => {
    setError("");
    if (formRef.current && !formRef.current.reportValidity()) {
      throw new Error("Vui lòng nhập đầy đủ thông tin.");
    }

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (!result?.ok || result.error) {
      setError("Email hoặc mật khẩu chưa đúng.");
      toast.error("Email hoặc mật khẩu chưa đúng");
      throw new Error("Invalid credentials");
    }

    toast.success("Đăng nhập thành công!");
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    submitWrapRef.current?.querySelector("button")?.click();
  };

  const actionClass =
    theme === "netflix"
      ? "w-full !bg-[var(--theme-accent)] !border-[var(--theme-accent)] !text-[var(--theme-on-accent)] hover:!bg-[var(--theme-accent-hover)]"
      : "w-full bg-white text-black";

  return (
    <div className="animate-in fade-in duration-200">
      {error && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-400/30 bg-rose-500/12 px-3.5 py-3 text-sm text-rose-200"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-300" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {params.get("registered") === "1" && !error && (
        <div
          role="status"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-400/25 bg-emerald-500/12 px-3.5 py-3 text-sm text-emerald-200"
        >
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-300" aria-hidden="true" />
          <span>Đã tạo tài khoản thành công. Anh có thể đăng nhập ngay.</span>
        </div>
      )}

      {next.startsWith("/watch/") && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-white/12 bg-white/[0.05] px-3.5 py-3 text-sm text-white/80">
          <Play className="mt-0.5 size-4 shrink-0 text-white/75" aria-hidden="true" />
          <span>Đăng nhập để quay lại đúng tập phim anh đã chọn.</span>
        </div>
      )}

      <form ref={formRef} onSubmit={handleFormSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="login-email" className="block text-[13px] font-medium text-white/80">
            Email
          </label>
          <GlassInput
            id="login-email"
            size="lg"
            type="email"
            autoComplete="email"
            className="w-full"
            start={<Mail className="size-4" aria-hidden="true" />}
            value={email}
            onValueChange={setEmail}
            clearLabel="Xóa email"
            placeholder="ten@email.com"
            required
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="login-password" className="block text-[13px] font-medium text-white/80">
            Mật khẩu
          </label>
          <GlassInput
            id="login-password"
            size="lg"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            className="w-full"
            start={<Lock className="size-4" aria-hidden="true" />}
            end={
              <button
                type="button"
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                onClick={() => setShowPassword((prev) => !prev)}
                className="inline-flex size-8 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
              >
                {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
              </button>
            }
            value={password}
            onValueChange={setPassword}
            clearable={false}
            placeholder="Nhập mật khẩu"
            required
          />
        </div>

        <div ref={submitWrapRef} className="pt-2">
          <GlassActionButton
            size="lg"
            material="tinted"
            pendingLabel="Đang đăng nhập"
            successLabel="Đăng nhập thành công"
            errorLabel="Thử đăng nhập lại"
            resetAfter={0}
            onAction={handleLoginAction}
            sweep={{
              change: () => {
                router.replace(next);
                router.refresh();
              },
            }}
            className={actionClass}
          >
            Đăng nhập
          </GlassActionButton>
        </div>
      </form>

      <p className="mt-6 text-center text-xs text-white/60 lg:hidden">
        Chưa có tài khoản?{" "}
        <Link
          href={authHref("/register", next)}
          className="font-semibold text-white hover:underline"
        >
          Đăng ký ngay
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<p role="status" className="py-8 text-center text-sm text-white/65">Đang tải…</p>}>
      <LoginForm />
    </Suspense>
  );
}
