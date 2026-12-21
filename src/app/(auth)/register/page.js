'use client';

import { Suspense, useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertCircle, Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { authHref, getAuthReturnPath } from "@/lib/authNavigation";
import {
  ThemeActionButton as GlassActionButton,
  ThemeInput as GlassInput,
  toast,
  useTheme,
} from "@/components/theme";

function RegisterForm() {
  const [formData, setFormData] = useState({ name: "", email: "", password: "" });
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
    document.title = "Đăng ký - Uynflix";
  }, []);

  useEffect(() => {
    if (status === "authenticated") {
      router.replace(next);
    }
  }, [status, router, next]);

  const handleRegisterAction = async () => {
    setError("");
    if (formRef.current && !formRef.current.reportValidity()) {
      throw new Error("Vui lòng nhập đầy đủ thông tin.");
    }

    let res;
    try {
      res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
        signal: AbortSignal.timeout(15000),
      });
    } catch {
      const msg = "Không kết nối được. Kiểm tra mạng rồi thử lại nhé.";
      setError(msg);
      throw new Error(msg);
    }

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = res.status < 500 && data?.error ? data.error : "Chưa thể tạo tài khoản. Anh thử lại nhé.";
      setError(msg);
      throw new Error(msg);
    }

    toast.success("Đã tạo tài khoản thành công!");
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

      <form ref={formRef} onSubmit={handleFormSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="register-name" className="block text-[13px] font-medium text-white/80">
            Họ và tên
          </label>
          <GlassInput
            id="register-name"
            size="lg"
            type="text"
            autoComplete="name"
            className="w-full"
            start={<User className="size-4" aria-hidden="true" />}
            required
            clearLabel="Xóa tên"
            placeholder="Nguyễn Văn A"
            value={formData.name}
            onValueChange={(val) => setFormData((prev) => ({ ...prev, name: val }))}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="register-email" className="block text-[13px] font-medium text-white/80">
            Email
          </label>
          <GlassInput
            id="register-email"
            size="lg"
            type="email"
            autoComplete="email"
            className="w-full"
            start={<Mail className="size-4" aria-hidden="true" />}
            required
            clearLabel="Xóa email"
            placeholder="ten@email.com"
            value={formData.email}
            onValueChange={(val) => setFormData((prev) => ({ ...prev, email: val }))}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="register-password" className="block text-[13px] font-medium text-white/80">
            Mật khẩu
          </label>
          <GlassInput
            id="register-password"
            size="lg"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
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
            required
            clearable={false}
            placeholder="Tối thiểu 6 ký tự"
            value={formData.password}
            onValueChange={(val) => setFormData((prev) => ({ ...prev, password: val }))}
          />
          <p className="text-xs text-[var(--theme-text-muted)]">
            Nên dùng ít nhất 6 ký tự kết hợp chữ và số.
          </p>
        </div>

        <div ref={submitWrapRef} className="pt-2">
          <GlassActionButton
            size="lg"
            material="tinted"
            pendingLabel="Đang tạo tài khoản"
            successLabel="Đã tạo tài khoản"
            errorLabel="Thử tạo lại"
            resetAfter={0}
            onAction={handleRegisterAction}
            sweep={{
              change: () => {
                const login = authHref("/login", next);
                router.replace(login + (login.includes("?") ? "&" : "?") + "registered=1");
              },
            }}
            className={actionClass}
          >
            Tạo tài khoản
          </GlassActionButton>
        </div>
      </form>

      <p className="mt-6 text-center text-xs text-white/60 lg:hidden">
        Đã có tài khoản?{" "}
        <Link
          href={authHref("/login", next)}
          className="font-semibold text-white hover:underline"
        >
          Đăng nhập
        </Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<p role="status" className="py-8 text-center text-sm text-white/65">Đang tải…</p>}>
      <RegisterForm />
    </Suspense>
  );
}
