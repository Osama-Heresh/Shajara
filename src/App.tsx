import React, { useState, useEffect } from "react";
import { Member, Tree, UserProfile, AssistantAction, BgType } from "./types";
import {
  getUserProfile,
  getTrees,
  saveUserProfile,
  saveTrees,
  updateTree,
  getLineageText,
  registerUser,
} from "./utils/storage";
import Auth from "./components/Auth";
import Dashboard from "./components/Dashboard";
import TreeCanvas, { THEME_STYLES } from "./components/TreeCanvas";
import AssistantPanel from "./components/AssistantPanel";
import MemberModal from "./components/MemberModal";
import DisambiguationModal from "./components/DisambiguationModal";
import { ArrowRight, BookOpen, Clock, Users, Sparkles, LogOut, ArrowLeft, BrainCircuit } from "lucide-react";

export default function App() {
  // SaaS States
  const [user, setUser] = useState<UserProfile | null>(null);
  const [trees, setTrees] = useState<Tree[]>([]);
  const [activeTreeId, setActiveTreeId] = useState<string | null>(null);

  // Modal control states
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  const [activeMember, setActiveMember] = useState<Member | null>(null);
  const [modalRelationType, setModalRelationType] = useState<"son" | "brother" | null>(null);
  const [modalFatherId, setModalFatherId] = useState<string | null>(null);

  // Disambiguation states
  const [isDisambiguationOpen, setIsDisambiguationOpen] = useState(false);
  const [disambiguationTargetName, setDisambiguationTargetName] = useState("");
  const [disambiguationCandidates, setDisambiguationCandidates] = useState<{ id: string; name: string; lineage: string }[]>([]);
  const [disambiguationCallback, setDisambiguationCallback] = useState<((selectedId: string) => void) | null>(null);

  // Side Panels states
  const [isAiSidebarOpen, setIsAiSidebarOpen] = useState(true);

  // Load state on mount
  useEffect(() => {
    const profile = getUserProfile();
    if (profile) {
      setUser(profile);
      setTrees(getTrees());
    } else {
      // Create default user profile to avoid forcing registration initially
      const seedUser = registerUser("مستخدم المنصة الفاخرة", "family@arabia.sa");
      setUser(seedUser);
      setTrees(getTrees());
    }
  }, []);

  const handleAuthSuccess = (profile: UserProfile) => {
    setUser(profile);
    setTrees(getTrees());
  };

  const handleLogout = () => {
    setUser(null);
    setTrees([]);
    setActiveTreeId(null);
    localStorage.removeItem("family_tree_saas_user");
  };

  const handleCreateTree = (name: string, bgType: BgType, bgUrl: string) => {
    const activeTrees = getTrees();
    const newTree: Tree = {
      id: `tree-${Date.now()}`,
      name,
      bgType,
      bgUrl,
      members: [
        { id: `root-${Date.now()}`, name: "عدنان", status: "deceased", fatherId: null, note: "جد العشيرة" }
      ],
      lastModified: new Date().toISOString(),
    };
    const updated = [...activeTrees, newTree];
    saveTrees(updated);
    setTrees(updated);
    setActiveTreeId(newTree.id);
  };

  const handleDeleteTree = (treeId: string) => {
    const activeTrees = getTrees();
    const filtered = activeTrees.filter(t => t.id !== treeId);
    saveTrees(filtered);
    setTrees(filtered);
    if (activeTreeId === treeId) {
      setActiveTreeId(null);
    }
  };

  const handleUpdatePlan = (newPlan: "free" | "pro") => {
    if (!user) return;
    const updated: UserProfile = { ...user, plan: newPlan };
    saveUserProfile(updated);
    setUser(updated);
  };

  // Safe tree members updater (keeps lastModified current and saves to localStorage)
  const updateTreeMembers = (updatedMembers: Member[]) => {
    if (!activeTreeId) return;
    const updatedTrees = trees.map((t) => {
      if (t.id === activeTreeId) {
        return {
          ...t,
          members: updatedMembers,
          lastModified: new Date().toISOString(),
        };
      }
      return t;
    });
    saveTrees(updatedTrees);
    setTrees(updatedTrees);
  };

  const activeTree = trees.find((t) => t.id === activeTreeId);

  // Manual Trigger Add Member Dialog
  const handleOpenAddMember = (fatherId: string | null, relation: "son" | "brother") => {
    if (user?.plan === "free" && activeTree && activeTree.members.length >= 200) {
      alert("❌ لقد وصلت للحد الأقصى (200 عضو) في الخطة المجانية. يرجى الترقية إلى الخطة الاحترافية لإضافة المزيد.");
      return;
    }
    setModalRelationType(relation);
    setModalFatherId(fatherId);
    setActiveMember(null);
    setIsMemberModalOpen(true);
  };

  // Manual Trigger Edit Member Dialog
  const handleOpenEditMember = (memberId: string) => {
    if (!activeTree) return;
    const target = activeTree.members.find((m) => m.id === memberId);
    if (target) {
      setActiveMember(target);
      setModalRelationType(null);
      setModalFatherId(null);
      setIsMemberModalOpen(true);
    }
  };

  // Handle Form Submission for Member Modal (Add or Edit)
  const handleMemberSubmit = (formData: { name: string; status: Member["status"]; note: string; fatherId: string | null }) => {
    if (!activeTree) return;

    if (activeMember) {
      // Mode: EDIT
      const updated = activeTree.members.map((m) =>
        m.id === activeMember.id
          ? { ...m, name: formData.name, status: formData.status, note: formData.note }
          : m
      );
      updateTreeMembers(updated);
    } else {
      // Mode: ADD
      const newMember: Member = {
        id: `m-${Date.now()}`,
        name: formData.name,
        status: formData.status,
        note: formData.note,
        fatherId: formData.fatherId,
      };
      const updated = [...activeTree.members, newMember];
      updateTreeMembers(updated);
    }
    setIsMemberModalOpen(false);
  };

  const handleMemberDelete = (memberId: string) => {
    if (!activeTree) return;
    
    // Relink target's children to target's father to prevent tree breakages
    const target = activeTree.members.find(m => m.id === memberId);
    if (!target) return;

    if (confirm(`هل أنت متأكد من حذف العضو «${target.name}» من الشجرة وإعادة ربط فروعه تلقائياً؟`)) {
      const updated = activeTree.members
        .filter((m) => m.id !== memberId)
        .map((m) => (m.fatherId === memberId ? { ...m, fatherId: target.fatherId } : m));
      
      updateTreeMembers(updated);
      setIsMemberModalOpen(false);
    }
  };

  // AI assistant command orchestrator
  const handleApplyAiAction = async (action: AssistantAction): Promise<{ success: boolean; message: string }> => {
    if (!activeTree) return { success: false, message: "يرجى فتح شجرة عائلة أولاً." };

    const { action: actionType, payload } = action;
    const members = activeTree.members;

    if (actionType === "ADD_SON") {
      const targetName = payload.targetName;
      const sonName = payload.name;
      if (!targetName || !sonName) {
        return { success: false, message: "بيانات الإضافة غير مكتملة. الرجاء تحديد اسم الأب واسم الابن." };
      }

      const matches = members.filter((m) => m.name.trim() === targetName.trim());
      if (matches.length === 0) {
        return { success: false, message: `عذراً، لم نعثر على أي أب باسم «${targetName}» في الشجرة حالياً.` };
      }

      if (matches.length === 1) {
        const father = matches[0];
        const newSon: Member = {
          id: `m-${Date.now()}`,
          name: sonName,
          status: payload.status || "alive",
          fatherId: father.id,
          note: payload.note || "",
        };
        updateTreeMembers([...members, newSon]);
        return { success: true, message: `تمت إضافة الابن «${sonName}» للأب «${father.name}» بنجاح.` };
      } else {
        // Parent Ambiguity/Name Collision! Trigger disambiguation prompt
        return new Promise((resolve) => {
          const candidates = matches.map((m) => ({
            id: m.id,
            name: m.name,
            lineage: getLineageText(m.id, members),
          }));

          setDisambiguationTargetName(targetName);
          setDisambiguationCandidates(candidates);
          setDisambiguationCallback(() => (selectedId: string) => {
            const chosenFather = members.find((x) => x.id === selectedId)!;
            const newSon: Member = {
              id: `m-${Date.now()}`,
              name: sonName,
              status: payload.status || "alive",
              fatherId: chosenFather.id,
              note: payload.note || "",
            };
            updateTreeMembers([...members, newSon]);
            resolve({
              success: true,
              message: `تمت إضافة الابن «${sonName}» للأب «${chosenFather.name}» بعد حل تداخل الأسماء بنجاح.`,
            });
          });
          setIsDisambiguationOpen(true);
        });
      }
    }

    if (actionType === "ADD_BROTHER") {
      const targetName = payload.targetName;
      const brotherName = payload.name;
      if (!targetName || !brotherName) {
        return { success: false, message: "بيانات الإضافة غير مكتملة." };
      }

      const matches = members.filter((m) => m.name.trim() === targetName.trim());
      if (matches.length === 0) {
        return { success: false, message: `تعذر العثور على فرد باسم «${targetName}» لإضافة أخ له.` };
      }

      if (matches.length === 1) {
        const relative = matches[0];
        const newBrother: Member = {
          id: `m-${Date.now()}`,
          name: brotherName,
          status: payload.status || "alive",
          fatherId: relative.fatherId,
          note: payload.note || "",
        };
        updateTreeMembers([...members, newBrother]);
        return { success: true, message: `تمت إضافة الأخ «${brotherName}» للعضو «${relative.name}» بنجاح.` };
      } else {
        return new Promise((resolve) => {
          const candidates = matches.map((m) => ({
            id: m.id,
            name: m.name,
            lineage: getLineageText(m.id, members),
          }));

          setDisambiguationTargetName(targetName);
          setDisambiguationCandidates(candidates);
          setDisambiguationCallback(() => (selectedId: string) => {
            const chosenRelative = members.find((x) => x.id === selectedId)!;
            const newBrother: Member = {
              id: `m-${Date.now()}`,
              name: brotherName,
              status: payload.status || "alive",
              fatherId: chosenRelative.fatherId,
              note: payload.note || "",
            };
            updateTreeMembers([...members, newBrother]);
            resolve({
              success: true,
              message: `تمت إضافة الأخ «${brotherName}» للعضو «${chosenRelative.name}» بنجاح.`,
            });
          });
          setIsDisambiguationOpen(true);
        });
      }
    }

    if (actionType === "DELETE_MEMBER") {
      const targetName = payload.targetName;
      if (!targetName) return { success: false, message: "يرجى تحديد العضو المراد حذفه." };

      const matches = members.filter((m) => m.name.trim() === targetName.trim());
      if (matches.length === 0) {
        return { success: false, message: `لم يتم العثور على شخص باسم «${targetName}» لحذفه.` };
      }

      if (matches.length === 1) {
        const target = matches[0];
        const updated = members
          .filter((m) => m.id !== target.id)
          .map((m) => (m.fatherId === target.id ? { ...m, fatherId: target.fatherId } : m));
        updateTreeMembers(updated);
        return { success: true, message: `تم حذف العضو «${target.name}» من الشجرة وإعادة توجيه فروعه تلقائياً.` };
      } else {
        return new Promise((resolve) => {
          const candidates = matches.map((m) => ({
            id: m.id,
            name: m.name,
            lineage: getLineageText(m.id, members),
          }));

          setDisambiguationTargetName(targetName);
          setDisambiguationCandidates(candidates);
          setDisambiguationCallback(() => (selectedId: string) => {
            const target = members.find((x) => x.id === selectedId)!;
            const updated = members
              .filter((m) => m.id !== target.id)
              .map((m) => (m.fatherId === target.id ? { ...m, fatherId: target.fatherId } : m));
            updateTreeMembers(updated);
            resolve({
              success: true,
              message: `تم حذف العضو «${target.name}» بعد توضيح الشخص بنجاح.`,
            });
          });
          setIsDisambiguationOpen(true);
        });
      }
    }

    if (actionType === "UPDATE_STATUS") {
      const targetName = payload.targetName;
      const statusValue = payload.status;
      if (!targetName || !statusValue) return { success: false, message: "بيانات تحديث الحالة ناقصة." };

      const matches = members.filter((m) => m.name.trim() === targetName.trim());
      if (matches.length === 0) {
        return { success: false, message: `عذراً، لم نعثر على أي شخص باسم «${targetName}» لتحديث حالته.` };
      }

      const label = statusValue === "alive" ? "حي يرزق" : "متوفى";

      if (matches.length === 1) {
        const target = matches[0];
        const updated = members.map((m) => (m.id === target.id ? { ...m, status: statusValue } : m));
        updateTreeMembers(updated);
        return { success: true, message: `تم تحديث حالة العضو «${target.name}» إلى «${label}» بنجاح.` };
      } else {
        return new Promise((resolve) => {
          const candidates = matches.map((m) => ({
            id: m.id,
            name: m.name,
            lineage: getLineageText(m.id, members),
          }));

          setDisambiguationTargetName(targetName);
          setDisambiguationCandidates(candidates);
          setDisambiguationCallback(() => (selectedId: string) => {
            const target = members.find((x) => x.id === selectedId)!;
            const updated = members.map((m) => (m.id === target.id ? { ...m, status: statusValue } : m));
            updateTreeMembers(updated);
            resolve({
              success: true,
              message: `تم تحديث حالة العضو «${target.name}» إلى «${label}» بنجاح.`,
            });
          });
          setIsDisambiguationOpen(true);
        });
      }
    }

    if (actionType === "RENAME_MEMBER") {
      const targetName = payload.targetName;
      const newName = payload.name;
      if (!targetName || !newName) return { success: false, message: "يرجى تحديد الاسم القديم والجديد لتعديله." };

      const matches = members.filter((m) => m.name.trim() === targetName.trim());
      if (matches.length === 0) {
        return { success: false, message: `لم يتم العثور على فرد باسم «${targetName}» لتغيير اسمه.` };
      }

      if (matches.length === 1) {
        const target = matches[0];
        const updated = members.map((m) => (m.id === target.id ? { ...m, name: newName } : m));
        updateTreeMembers(updated);
        return { success: true, message: `تم تعديل الاسم من «${target.name}» إلى «${newName}» بنجاح.` };
      } else {
        return new Promise((resolve) => {
          const candidates = matches.map((m) => ({
            id: m.id,
            name: m.name,
            lineage: getLineageText(m.id, members),
          }));

          setDisambiguationTargetName(targetName);
          setDisambiguationCandidates(candidates);
          setDisambiguationCallback(() => (selectedId: string) => {
            const target = members.find((x) => x.id === selectedId)!;
            const updated = members.map((m) => (m.id === target.id ? { ...m, name: newName } : m));
            updateTreeMembers(updated);
            resolve({
              success: true,
              message: `تم تعديل اسم العضو إلى «${newName}» بعد حل تداخل الأسماء بنجاح.`,
            });
          });
          setIsDisambiguationOpen(true);
        });
      }
    }

    return { success: false, message: "نوع العملية الممررة غير معروف للمساعد." };
  };

  // If user profile is not ready, display beautiful auth splash portal
  if (!user) {
    return <Auth onAuthSuccess={handleAuthSuccess} />;
  }

  // If no active family tree is open, show the control panel dashboard catalog
  if (!activeTreeId || !activeTree) {
    return (
      <Dashboard
        trees={trees}
        user={user}
        onSelectTree={setActiveTreeId}
        onCreateTree={handleCreateTree}
        onDeleteTree={handleDeleteTree}
        onUpdatePlan={handleUpdatePlan}
        onLogout={handleLogout}
      />
    );
  }

  // Calculate stats for Active Tree Workstation
  const totalMembersCount = activeTree.members.length;
  const aliveMembersCount = activeTree.members.filter((m) => m.status === "alive").length;
  const deceasedMembersCount = activeTree.members.filter((m) => m.status === "deceased").length;
  const activeTheme = THEME_STYLES[activeTree.bgType] || THEME_STYLES.manuscript1;

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#0F0D0C] select-none text-right dir-rtl">
      
      {/* Designing workstation top-bar header */}
      <header
        id="workstation-header"
        className="px-6 py-4 border-b flex flex-col md:flex-row justify-between items-center gap-4 shadow-md z-10"
        style={{ backgroundColor: "#1A1614", borderColor: "#C5A05933" }}
      >
        <div className="flex items-center gap-4">
          <button
            id="btn-back-to-dashboard"
            onClick={() => setActiveTreeId(null)}
            className="flex items-center gap-1.5 hover:bg-[#C5A059]/10 text-[#C5A059] font-bold text-xs py-2 px-4 rounded-xl border border-[#C5A059]/30 cursor-pointer transition-all"
          >
            <ArrowRight className="w-4 h-4 ml-1 text-[#C5A059]" />
            <span>لوحة التحكم</span>
          </button>

          <div>
            <h1 className="text-base font-black font-serif text-[#C5A059] flex items-center gap-2">
              <span>شجرة عائلة {activeTree.name}</span>
            </h1>
            <p className="text-[10px] text-[#F5F2ED]/60 font-medium mt-0.5">صمم ونظم شجرتك وشاهد تحديث الفروع الفوري</p>
          </div>
        </div>

        {/* Tree live statistics */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex bg-[#0F0D0C] border border-[#C5A059]/20 rounded-2xl px-4 py-2 text-xs divide-x divide-x-reverse divide-[#C5A059]/20 text-center select-none shadow-inner">
            <div className="px-3">
              <span className="text-[#F5F2ED]/40 block text-[9px] font-bold">إجمالي الأفراد</span>
              <span className="text-sm font-black text-[#C5A059] mt-0.5 block">{totalMembersCount}</span>
            </div>
            <div className="px-3">
              <span className="text-[#F5F2ED]/40 block text-[9px] font-bold">الأحياء</span>
              <span className="text-sm font-black text-emerald-400 mt-0.5 block">{aliveMembersCount}</span>
            </div>
            <div className="px-3">
              <span className="text-[#F5F2ED]/40 block text-[9px] font-bold">المتوفين</span>
              <span className="text-sm font-black text-gray-400 mt-0.5 block">{deceasedMembersCount}</span>
            </div>
          </div>

          <button
            id="btn-toggle-ai-sidebar"
            onClick={() => setIsAiSidebarOpen(!isAiSidebarOpen)}
            className={`flex items-center gap-1.5 border font-bold text-xs py-2 px-4 rounded-xl cursor-pointer transition-all ${
              isAiSidebarOpen
                ? "bg-[#C5A059] text-[#0F0D0C] border-[#C5A059] shadow-md"
                : "bg-transparent text-[#C5A059] hover:bg-[#C5A059]/10 border-[#C5A059]/30"
            }`}
          >
            <BrainCircuit className="w-4 h-4" />
            <span>{isAiSidebarOpen ? "إخفاء المساعد" : "إظهار المساعد"}</span>
          </button>
        </div>
      </header>

      {/* Primary Workspace splitting canvas and sidebar panel */}
      <div className="flex-1 w-full flex overflow-hidden">
        
        {/* Full automated Canvas design stage */}
        <div className="flex-1 h-full relative overflow-hidden bg-[#0F0D0C]">
          <TreeCanvas
            tree={activeTree}
            userPlan={user.plan}
            onAddMember={handleOpenAddMember}
            onEditMember={handleOpenEditMember}
            onDeleteMember={handleMemberDelete}
          />
        </div>

        {/* AI intelligent command sidebar panel */}
        {isAiSidebarOpen && (
          <div className="w-full md:w-80 h-full border-r border-[#C5A059]/10 shrink-0 bg-[#141211]">
            <AssistantPanel onApplyAction={handleApplyAiAction} />
          </div>
        )}

      </div>

      {/* Global Modals for full operations */}
      
      {/* 1. Add / Edit Member Settings Dialog */}
      <MemberModal
        isOpen={isMemberModalOpen}
        onClose={() => setIsMemberModalOpen(false)}
        onSubmit={handleMemberSubmit}
        onDelete={() => activeMember && handleMemberDelete(activeMember.id)}
        member={activeMember}
        fatherId={modalFatherId}
        allMembers={activeTree.members}
        relationType={modalRelationType}
      />

      {/* 2. Disambiguation Selector for Multiple Names */}
      <DisambiguationModal
        isOpen={isDisambiguationOpen}
        onClose={() => {
          setIsDisambiguationOpen(false);
          setDisambiguationCallback(null);
        }}
        targetName={disambiguationTargetName}
        candidates={disambiguationCandidates}
        onSelect={(id) => {
          if (disambiguationCallback) {
            disambiguationCallback(id);
          }
        }}
      />

    </div>
  );
}
export { getLineageText };
