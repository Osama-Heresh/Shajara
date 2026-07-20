import React, { useState } from "react";
import { UserProfile } from "../types";
import { registerUser, loginUser } from "../utils/storage";
import { KeyRound, Mail, User, ShieldCheck, HelpCircle } from "lucide-react";

interface AuthProps {
  onAuthSuccess: (user: UserProfile) => void;
}

type AuthMode = "login" | "register" | "forgot";

export default function Auth({ onAuthSuccess }: AuthProps) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!email.trim() || !email.includes("@")) {
      setErrorMsg("الرجاء إدخال بريد إلكتروني صحيح");
      return;
    }

    if (mode === "register") {
      if (!fullName.trim()) {
        setErrorMsg("الرجاء إدخال الاسم بالكامل");
        return;
      }
      if (password.length < 6) {
        setErrorMsg("كلمة المرور يجب أن تكون 6 خانات أو أكثر");
        return;
      }
      try {
        const user = registerUser(fullName.trim(), email.trim().toLowerCase());
        setSuccessMsg("تم إنشاء الحساب بنجاح! جاري توجيهك...");
        setTimeout(() => onAuthSuccess(user), 1000);
      } catch (err) {
        setErrorMsg("تعذر إنشاء الحساب، يرجى المحاولة لاحقاً");
      }
    } else if (mode === "login") {
      if (!password) {
        setErrorMsg("الرجاء إدخال كلمة المرور");
        return;
      }
      try {
        const user = loginUser(email.trim().toLowerCase());
        setSuccessMsg("تم تسجيل الدخول بنجاح! جاري التوجيه...");
        setTimeout(() => onAuthSuccess(user), 1000);
      } catch (err) {
        setErrorMsg("خطأ في تسجيل الدخول، يرجى التأكد من البيانات");
      }
    } else if (mode === "forgot") {
      setSuccessMsg("تم إرسال تعليمات استعادة كلمة المرور إلى بريدك الإلكتروني بنجاح!");
      setTimeout(() => setMode("login"), 3000);
    }
  };

  return (
    <div id="auth-portal-container" className="min-h-screen bg-[#0F0D0C] text-[#F5F2ED] flex items-center justify-center p-4 dir-rtl select-none">
      
      {/* Auth Card Box */}
      <div id="auth-card-body" className="w-full max-w-md bg-[#141211] border border-[#C5A059]/20 rounded-3xl shadow-2xl overflow-hidden p-8 space-y-6 relative">
        {/* Subtle decorative manuscript lines */}
        <div className="absolute inset-2 border border-dashed border-[#C5A059]/10 pointer-events-none rounded-2xl" />

        <div className="text-center space-y-2 relative z-10">
          <div className="mx-auto w-14 h-14 bg-[#C5A059] text-[#0F0D0C] rounded-2xl flex items-center justify-center shadow-lg">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-black text-[#C5A059] font-sans">بوابة شجرة العائلة</h1>
          <p className="text-xs text-[#F5F2ED]/60 font-medium">نظام SaaS الفاخر لحفظ الأصول وسلسلة الأنساب</p>
        </div>

        {/* Action Toggle Tabs */}
        {mode !== "forgot" && (
          <div className="grid grid-cols-2 gap-2 bg-[#0F0D0C] border border-[#C5A059]/10 rounded-2xl p-1.5 text-center text-xs font-bold text-gray-400 relative z-10">
            <button
              id="btn-tab-login"
              onClick={() => {
                setMode("login");
                setErrorMsg("");
                setSuccessMsg("");
              }}
              className={`py-2.5 rounded-xl transition-all cursor-pointer ${
                mode === "login" ? "bg-[#C5A059] text-[#0F0D0C] shadow-md" : "hover:text-[#C5A059]"
              }`}
            >
              تسجيل الدخول
            </button>
            <button
              id="btn-tab-register"
              onClick={() => {
                setMode("register");
                setErrorMsg("");
                setSuccessMsg("");
              }}
              className={`py-2.5 rounded-xl transition-all cursor-pointer ${
                mode === "register" ? "bg-[#C5A059] text-[#0F0D0C] shadow-md" : "hover:text-[#C5A059]"
              }`}
            >
              إنشاء حساب جديد
            </button>
          </div>
        )}

        {/* Feedback alerts */}
        {errorMsg && (
          <div id="auth-error-alert" className="p-3 bg-rose-950/40 border border-rose-800/50 text-rose-200 text-xs font-bold rounded-xl text-center relative z-10">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div id="auth-success-alert" className="p-3 bg-emerald-950/40 border border-emerald-800/50 text-emerald-200 text-xs font-bold rounded-xl text-center relative z-10">
            {successMsg}
          </div>
        )}

        {/* Forms */}
        <form onSubmit={handleSubmit} className="space-y-4 text-right relative z-10">
          
          {mode === "register" && (
            <div>
              <label className="block text-xs font-bold text-[#C5A059]/80 mb-1.5">الاسم بالكامل</label>
              <div className="relative flex items-center">
                <input
                  id="auth-name-input"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="مثال: أحمد عبدالله الغامدي"
                  className="w-full bg-[#0F0D0C] border border-[#C5A059]/30 focus:border-[#C5A059] outline-none rounded-xl py-3 px-4 text-sm text-[#F5F2ED] text-right pr-10"
                />
                <User className="w-4 h-4 text-[#C5A059]/50 absolute right-3.5" />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-[#C5A059]/80 mb-1.5">البريد الإلكتروني</label>
            <div className="relative flex items-center">
              <input
                id="auth-email-input"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full bg-[#0F0D0C] border border-[#C5A059]/30 focus:border-[#C5A059] outline-none rounded-xl py-3 px-4 text-sm text-[#F5F2ED] text-right pr-10"
              />
              <Mail className="w-4 h-4 text-[#C5A059]/50 absolute right-3.5" />
            </div>
          </div>

          {mode !== "forgot" && (
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-xs font-bold text-[#C5A059]/80">كلمة المرور</label>
                {mode === "login" && (
                  <button
                    id="btn-goto-forgot"
                    type="button"
                    onClick={() => setMode("forgot")}
                    className="text-[10px] text-[#C5A059] hover:underline font-bold cursor-pointer"
                  >
                    نسيت كلمة المرور؟
                  </button>
                )}
              </div>
              <div className="relative flex items-center">
                <input
                  id="auth-password-input"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#0F0D0C] border border-[#C5A059]/30 focus:border-[#C5A059] outline-none rounded-xl py-3 px-4 text-sm text-[#F5F2ED] text-right pr-10"
                />
                <KeyRound className="w-4 h-4 text-[#C5A059]/50 absolute right-3.5" />
              </div>
            </div>
          )}

          <button
            id="btn-auth-submit"
            type="submit"
            className="w-full bg-[#C5A059] hover:bg-[#D5B069] text-[#0F0D0C] font-bold py-3.5 rounded-xl text-xs transition-all shadow-md cursor-pointer mt-2"
          >
            {mode === "login" && "تسجيل الدخول الفوري"}
            {mode === "register" && "إنشاء الحساب والبدء"}
            {mode === "forgot" && "إرسال رابط استعادة المرور"}
          </button>
        </form>

        {mode === "forgot" && (
          <button
            id="btn-forgot-back"
            onClick={() => setMode("login")}
            className="w-full text-center text-xs font-bold text-[#C5A059] hover:underline cursor-pointer relative z-10"
          >
            العودة لصفحة تسجيل الدخول
          </button>
        )}
      </div>
    </div>
  );
}
