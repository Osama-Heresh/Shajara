import React, { useState } from "react";
import { Tree, BgType, UserProfile } from "../types";
import { Plus, BookOpen, Clock, Users, Shield, Award, Sparkles, Download, Upload, CreditCard, KeyRound, User, LogOut } from "lucide-react";
import { createTree, deleteTree } from "../utils/storage";

interface DashboardProps {
  trees: Tree[];
  user: UserProfile;
  onSelectTree: (treeId: string) => void;
  onCreateTree: (name: string, bgType: BgType, bgUrl: string) => void;
  onDeleteTree: (treeId: string) => void;
  onUpdatePlan: (plan: "free" | "pro") => void;
  onLogout: () => void;
}

export default function Dashboard({
  trees,
  user,
  onSelectTree,
  onCreateTree,
  onDeleteTree,
  onUpdatePlan,
  onLogout,
}: DashboardProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTreeName, setNewTreeName] = useState("");
  const [newBgType, setNewBgType] = useState<BgType>("manuscript1");
  const [customBgBase64, setCustomBgBase64] = useState("");

  const handleCustomBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setCustomBgBase64(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTreeName.trim()) return;

    if (user.plan === "free" && trees.length >= 1) {
      alert("❌ خطتك المجانية تسمح بإنشاء شجرة واحدة فقط! الرجاء الترقية إلى الخطة الاحترافية للحصول على عدد أشجار غير محدود.");
      return;
    }

    onCreateTree(
      newTreeName.trim(),
      newBgType,
      newBgType === "custom" ? customBgBase64 : ""
    );

    setNewTreeName("");
    setCustomBgBase64("");
    setShowCreateForm(false);
  };

  // Export JSON Backup
  const handleBackupExport = () => {
    const dataStr = JSON.stringify(trees, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `نسخة_احتياطية_أشجار_العائلة_${new Date().toISOString().split("T")[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Import JSON Backup
  const handleBackupImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const imported = JSON.parse(event.target?.result as string);
        if (Array.isArray(imported)) {
          localStorage.setItem("family_tree_saas_trees", JSON.stringify(imported));
          window.location.reload();
        } else {
          alert("❌ الملف المرفوع غير صالح كنسخة احتياطية");
        }
      } catch (err) {
        alert("❌ خطأ في قراءة ملف النسخة الاحتياطية");
      }
    };
    reader.readAsText(file);
  };

  return (
    <div id="saas-dashboard-container" className="min-h-screen bg-[#0F0D0C] text-[#F5F2ED] flex flex-col dir-rtl p-4 md:p-8 select-none">
      
      {/* Top Navbar Header */}
      <header id="saas-header" className="max-w-6xl w-full mx-auto flex flex-col md:flex-row justify-between items-center bg-[#1A1614] border border-[#C5A059]/20 rounded-3xl p-6 shadow-xl gap-4 mb-8 relative">
        <div className="absolute inset-1 border border-dashed border-[#C5A059]/10 pointer-events-none rounded-2xl" />
        <div className="flex items-center gap-3 relative z-10">
          <div className="p-3 bg-[#C5A059] text-[#0F0D0C] rounded-2xl shadow-md">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-black font-sans text-[#C5A059]">منصة شجرة العائلة</h1>
            <p className="text-xs text-[#F5F2ED]/60 font-medium">سلسلة النسب والأصول العربية بطريقة آلية فاخرة</p>
          </div>
        </div>

        {/* User Account State */}
        <div className="flex flex-wrap items-center gap-3 relative z-10">
          <div className="bg-[#0F0D0C] border border-[#C5A059]/20 rounded-2xl px-4 py-2.5 flex items-center gap-2">
            <User className="w-4 h-4 text-[#C5A059]" />
            <div className="text-right">
              <div className="text-xs font-bold text-[#F5F2ED]">{user.fullName || user.email}</div>
              <div className="text-[10px] text-[#C5A059] font-bold flex items-center gap-1 mt-0.5">
                <Sparkles className="w-3 h-3 text-[#C5A059]" />
                <span>
                  {user.plan === "pro" ? "الخطة الاحترافية (غير محدود)" : "الخطة المجانية (محدودة)"}
                </span>
              </div>
            </div>
          </div>

          <button
            id="btn-logout"
            onClick={onLogout}
            title="تسجيل الخروج"
            className="p-3 bg-rose-950/20 hover:bg-rose-900/40 border border-rose-500/30 text-rose-300 rounded-2xl transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Grid Content */}
      <main className="max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left column: subscription and tools */}
        <div className="lg:col-span-1 space-y-8">
          
          {/* Subscription Plans Card */}
          <div id="subscription-card" className="bg-[#141211] border border-[#C5A059]/10 rounded-3xl p-6 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 bg-[#C5A059] text-[#0F0D0C] text-[10px] font-black uppercase tracking-wider px-3.5 py-1 rounded-bl-xl shadow-sm">
              باقة الاشتراك
            </div>

            <h3 className="text-base font-bold text-[#C5A059] mb-4 flex items-center gap-1.5 pt-2">
              <CreditCard className="w-4 h-4 text-[#C5A059]" />
              <span>ترقية الحساب والمميزات</span>
            </h3>

            <div className="space-y-4">
              {/* Free Plan detail */}
              <div className={`p-4 rounded-2xl border-2 transition-all ${
                user.plan === "free"
                  ? "border-[#C5A059] bg-[#C5A059]/10"
                  : "border-[#C5A059]/10 hover:border-[#C5A059]/30"
              }`}>
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm font-bold text-[#F5F2ED]">الخطة المجانية</span>
                  <span className="text-xs font-bold text-emerald-400">مفعلة حالياً</span>
                </div>
                <p className="text-[11px] text-[#F5F2ED]/60">شجرة واحدة • حتى 200 فرد • تحميل PDF مع علامة مائية</p>
                {user.plan !== "free" && (
                  <button
                    id="btn-switch-to-free"
                    onClick={() => onUpdatePlan("free")}
                    className="mt-3 w-full bg-[#0F0D0C] hover:bg-[#0F0D0C]/80 border border-[#C5A059]/20 text-[#F5F2ED] text-xs font-bold py-2 rounded-xl transition-colors cursor-pointer"
                  >
                    التحويل للباقة المجانية
                  </button>
                )}
              </div>

              {/* Pro Plan detail */}
              <div className={`p-4 rounded-2xl border-2 relative overflow-hidden transition-all ${
                user.plan === "pro"
                  ? "border-[#C5A059] bg-[#C5A059]/10"
                  : "border-[#C5A059]/10 hover:border-[#C5A059]/30"
              }`}>
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm font-bold text-[#F5F2ED] flex items-center gap-1">
                    <span>الخطة الاحترافية (Pro)</span>
                    <Award className="w-4 h-4 text-[#C5A059] animate-bounce" />
                  </span>
                  {user.plan === "pro" && (
                    <span className="text-xs font-bold text-[#C5A059]">مفعلة</span>
                  )}
                </div>
                <p className="text-[11px] text-[#F5F2ED]/60 leading-relaxed">
                  أشجار غير محدودة • أفراد غير محدودين • تصدير PDF فائق الدقة وبدون علامة مائية للطباعة الاحترافية واللوحات • نسخ احتياطي آلي.
                </p>
                {user.plan !== "pro" && (
                  <button
                    id="btn-upgrade-to-pro"
                    onClick={() => onUpdatePlan("pro")}
                    className="mt-3.5 w-full bg-gradient-to-l from-[#C5A059] to-[#8E6E3D] hover:brightness-110 text-[#0F0D0C] text-xs font-bold py-2.5 rounded-xl transition-all shadow-md cursor-pointer"
                  >
                    الترقية الفورية لـ Pro (تجريبي)
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Backup Management Card */}
          <div id="backup-card" className="bg-[#141211] border border-[#C5A059]/10 rounded-3xl p-6 shadow-xl">
            <h3 className="text-base font-bold text-[#C5A059] mb-3 flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-[#C5A059]" />
              <span>النسخ الاحتياطي والأمان</span>
            </h3>
            <p className="text-xs text-[#F5F2ED]/60 leading-relaxed mb-4">
              حافظ على سرية وتأمين بيانات عائلتك العريقة. يمكنك تصدير الشجرة كملف نسخة احتياطية آمنة واستعادتها في أي وقت.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <button
                id="btn-export-backup"
                onClick={handleBackupExport}
                className="flex items-center justify-center gap-1.5 bg-[#1A1614] hover:bg-[#1A1614]/80 border border-[#C5A059]/30 hover:border-[#C5A059]/50 text-[#C5A059] font-bold text-xs py-3 rounded-2xl transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>حفظ نسخة</span>
              </button>

              <label
                id="lbl-import-backup"
                className="flex items-center justify-center gap-1.5 bg-[#0F0D0C] hover:bg-[#0f0d0c]/80 border border-[#C5A059]/20 text-[#F5F2ED]/80 font-bold text-xs py-3 rounded-2xl transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>استعادة نسخة</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleBackupImport}
                  className="hidden"
                />
              </label>
            </div>
          </div>

        </div>

        {/* Right column: family trees catalog */}
        <div className="lg:col-span-2 space-y-8">
          
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-lg font-black text-[#C5A059]">أشجاري المحفوظة</h2>
              <p className="text-xs text-[#F5F2ED]/60 font-medium">اختر شجرة عائلة لتعديلها أو أنشئ شجرة جديدة</p>
            </div>

            <button
              id="btn-open-create-form"
              onClick={() => setShowCreateForm(true)}
              className="flex items-center gap-1.5 bg-[#C5A059] hover:bg-[#D5B069] text-[#0F0D0C] rounded-2xl px-5 py-3 text-xs font-black transition-all shadow-md cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إنشاء شجرة جديدة</span>
            </button>
          </div>

          {/* Create tree dynamic form */}
          {showCreateForm && (
            <form id="create-tree-form" onSubmit={handleCreateSubmit} className="bg-[#141211] border-2 border-[#C5A059]/40 rounded-3xl p-6 shadow-2xl space-y-5 animate-fade-in relative">
              <div className="absolute inset-1 border border-dashed border-[#C5A059]/10 pointer-events-none rounded-2xl" />
              <h3 className="text-base font-bold text-[#C5A059] relative z-10">إعداد شجرة عائلية جديدة</h3>
              
              <div className="relative z-10">
                <label className="block text-xs font-bold text-[#C5A059]/85 mb-2">اسم العائلة</label>
                <input
                  id="new-tree-name-input"
                  type="text"
                  required
                  value={newTreeName}
                  onChange={(e) => setNewTreeName(e.target.value)}
                  placeholder="مثال: عائلة آل سعود، عائلة الغانم..."
                  className="w-full bg-[#0F0D0C] hover:bg-[#0f0d0c]/80 focus:bg-[#0F0D0C] border border-[#C5A059]/30 focus:border-[#C5A059] outline-none rounded-xl px-4 py-3 text-sm text-[#F5F2ED]"
                />
              </div>

              <div className="relative z-10">
                <label className="block text-xs font-bold text-[#C5A059]/85 mb-2.5">اختر نمط المخطوطة الفاخرة</label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  
                  <button
                    id="theme-opt-m1"
                    type="button"
                    onClick={() => setNewBgType("manuscript1")}
                    className={`p-3 rounded-2xl border-2 text-right transition-all flex flex-col justify-between h-24 cursor-pointer ${
                      newBgType === "manuscript1" ? "border-[#C5A059] bg-[#C5A059]/10" : "border-[#C5A059]/10 hover:border-[#C5A059]/20 bg-[#0F0D0C]"
                    }`}
                  >
                    <span className="text-xs font-bold text-[#C5A059]">المخطوطة الرملية</span>
                    <span className="text-[10px] text-[#F5F2ED]/40">بيج كلاسيكي دافئ</span>
                  </button>

                  <button
                    id="theme-opt-m2"
                    type="button"
                    onClick={() => setNewBgType("manuscript2")}
                    className={`p-3 rounded-2xl border-2 text-right transition-all flex flex-col justify-between h-24 cursor-pointer ${
                      newBgType === "manuscript2" ? "border-[#C5A059] bg-emerald-950/20" : "border-[#C5A059]/10 hover:border-[#C5A059]/20 bg-[#0F0D0C]"
                    }`}
                  >
                    <span className="text-xs font-bold text-emerald-400">المخطوطة الزمردية</span>
                    <span className="text-[10px] text-[#F5F2ED]/40">أخضر ملكي بلمسات ذهبية</span>
                  </button>

                  <button
                    id="theme-opt-m3"
                    type="button"
                    onClick={() => setNewBgType("manuscript3")}
                    className={`p-3 rounded-2xl border-2 text-right transition-all flex flex-col justify-between h-24 cursor-pointer ${
                      newBgType === "manuscript3" ? "border-[#C5A059] bg-blue-950/20" : "border-[#C5A059]/10 hover:border-[#C5A059]/20 bg-[#0F0D0C]"
                    }`}
                  >
                    <span className="text-xs font-bold text-blue-400">المخطوطة الكحلية</span>
                    <span className="text-[10px] text-[#F5F2ED]/40">أزرق داكن إمبراطوري</span>
                  </button>

                  <button
                    id="theme-opt-custom"
                    type="button"
                    onClick={() => setNewBgType("custom")}
                    className={`p-3 rounded-2xl border-2 text-right transition-all flex flex-col justify-between h-24 cursor-pointer ${
                      newBgType === "custom" ? "border-[#C5A059] bg-[#C5A059]/10" : "border-[#C5A059]/10 hover:border-[#C5A059]/20 bg-[#0F0D0C]"
                    }`}
                  >
                    <span className="text-xs font-bold text-gray-300">خلفية مخصصة</span>
                    <span className="text-[10px] text-[#F5F2ED]/40">تحميل صورة مخصصة</span>
                  </button>

                </div>
              </div>

              {newBgType === "custom" && (
                <div className="bg-[#0F0D0C] border border-[#C5A059]/20 rounded-2xl p-4 relative z-10">
                  <label className="block text-xs font-bold text-[#C5A059] mb-2">ارفع صورة الخلفية الخاصة بك</label>
                  <input
                    id="custom-bg-uploader"
                    type="file"
                    accept="image/*"
                    onChange={handleCustomBgUpload}
                    className="text-xs text-[#F5F2ED]/60 block w-full file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#1A1614] file:text-[#C5A059] hover:file:bg-[#1A1614]/80"
                  />
                  {customBgBase64 && (
                    <div className="mt-3 flex items-center gap-2">
                      <div className="w-10 h-10 rounded border overflow-hidden">
                        <img src={customBgBase64} alt="Preview" className="w-full h-full object-cover" />
                      </div>
                      <span className="text-xs text-emerald-400 font-bold">تم تحميل الصورة الخلفية بنجاح!</span>
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-[#C5A059]/10 relative z-10">
                <button
                  id="btn-cancel-create"
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="bg-[#0F0D0C] hover:bg-[#0f0d0c]/80 text-[#F5F2ED] border border-[#C5A059]/20 font-bold text-xs rounded-xl px-5 py-3 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  id="btn-submit-create"
                  type="submit"
                  className="bg-[#C5A059] hover:bg-[#D5B069] text-[#0F0D0C] font-bold text-xs rounded-xl px-6 py-3 transition-colors cursor-pointer shadow-md"
                >
                  تأكيد وإنشاء
                </button>
              </div>
            </form>
          )}

          {/* Trees catalog Grid */}
          <div id="trees-list-grid" className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {trees.map((t) => {
              const totalMembers = t.members.length;
              const aliveMembers = t.members.filter(m => m.status === "alive").length;
              const deceasedMembers = t.members.filter(m => m.status === "deceased").length;

              return (
                <div
                  key={t.id}
                  id={`tree-card-${t.id}`}
                  className="bg-[#141211] border border-[#C5A059]/15 rounded-3xl p-6 shadow-lg hover:shadow-xl transition-all hover:-translate-y-1 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex justify-between items-start mb-3">
                      <h3 className="text-base font-black text-[#C5A059] font-serif">{t.name}</h3>
                      <span className="text-[10px] font-bold bg-[#C5A059]/10 text-[#C5A059] px-2.5 py-1 rounded-full uppercase border border-[#C5A059]/20">
                        {t.bgType === "manuscript1" && "مخطوطة رملية"}
                        {t.bgType === "manuscript2" && "مخطوطة زمردية"}
                        {t.bgType === "manuscript3" && "مخطوطة كحلية"}
                        {t.bgType === "custom" && "خلفية مخصصة"}
                      </span>
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-3 gap-2 bg-[#0F0D0C] border border-[#C5A059]/10 rounded-2xl p-3 mb-4 text-center">
                      <div>
                        <div className="text-sm font-black text-[#C5A059]">{totalMembers}</div>
                        <div className="text-[9px] text-[#F5F2ED]/40 font-bold mt-0.5">الإجمالي</div>
                      </div>
                      <div>
                        <div className="text-sm font-black text-emerald-400">{aliveMembers}</div>
                        <div className="text-[9px] text-[#F5F2ED]/40 font-bold mt-0.5">الأحياء</div>
                      </div>
                      <div>
                        <div className="text-sm font-black text-gray-400">{deceasedMembers}</div>
                        <div className="text-[9px] text-[#F5F2ED]/40 font-bold mt-0.5">المتوفين</div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#C5A059]/10 pt-4 mt-auto">
                    <span className="text-[10px] text-[#F5F2ED]/40 font-bold flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#C5A059]/50" />
                      <span>آخر تعديل: {new Date(t.lastModified).toLocaleDateString("ar-EG")}</span>
                    </span>

                    <div className="flex gap-2">
                      <button
                        id={`btn-delete-tree-${t.id}`}
                        onClick={() => {
                          if (confirm(`هل أنت متأكد من حذف شجرة العائلة "${t.name}" بالكامل؟`)) {
                            onDeleteTree(t.id);
                          }
                        }}
                        className="text-[10px] font-bold text-rose-400 hover:bg-rose-950/30 px-2 py-1 rounded transition-colors"
                      >
                        حذف
                      </button>
                      <button
                        id={`btn-open-tree-${t.id}`}
                        onClick={() => onSelectTree(t.id)}
                        className="bg-[#C5A059] hover:bg-[#D5B069] text-[#0F0D0C] text-xs font-bold px-4 py-2 rounded-xl transition-colors shadow-sm cursor-pointer"
                      >
                        فتح وتصميم
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

        </div>

      </main>
    </div>
  );
}
