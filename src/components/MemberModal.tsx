import React, { useState, useEffect } from "react";
import { Member, MemberStatus } from "../types";
import { X, UserPlus, Info, CheckCircle2, Trash2 } from "lucide-react";
import { getWordCount, getLineageText } from "../utils/storage";

interface MemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: { name: string; status: MemberStatus; note: string; fatherId: string | null }) => void;
  onDelete?: () => void;
  member?: Member | null; // If editing
  fatherId?: string | null; // For context
  allMembers: Member[];
  relationType?: "son" | "brother" | null;
}

export default function MemberModal({
  isOpen,
  onClose,
  onSubmit,
  onDelete,
  member,
  fatherId,
  allMembers,
  relationType,
}: MemberModalProps) {
  const [name, setName] = useState("");
  const [status, setStatus] = useState<MemberStatus>("alive");
  const [note, setNote] = useState("");
  const [selectedFatherId, setSelectedFatherId] = useState<string | null>(null);

  // Name collision / Disambiguation States
  const [collisionFatherName, setCollisionFatherName] = useState("");
  const [candidates, setCandidates] = useState<{ id: string; name: string; lineage: string }[]>([]);

  useEffect(() => {
    if (isOpen) {
      if (member) {
        // Mode: Editing
        setName(member.name);
        setStatus(member.status);
        setNote(member.note || "");
        setSelectedFatherId(member.fatherId);
        setCandidates([]);
        setCollisionFatherName("");
      } else {
        // Mode: Adding
        setName("");
        setStatus("alive");
        setNote("");
        setCandidates([]);
        setCollisionFatherName("");

        if (relationType === "son") {
          setSelectedFatherId(fatherId || null);
        } else if (relationType === "brother" && fatherId) {
          // Brother has same father as the selected person
          const target = allMembers.find((m) => m.id === fatherId);
          setSelectedFatherId(target ? target.fatherId : null);
        } else {
          setSelectedFatherId(null);
        }
      }
    }
  }, [isOpen, member, fatherId, relationType, allMembers]);

  if (!isOpen) return null;

  // Real-time note validation
  const noteWordCount = getWordCount(note);
  const isNoteInvalid = noteWordCount > 5;

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || isNoteInvalid) return;

    onSubmit({
      name: name.trim(),
      status,
      note: note.trim(),
      fatherId: selectedFatherId,
    });
  };

  const handleNameCheck = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setName(val);
  };

  return (
    <div id="member-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 dir-rtl">
      
      {/* Modal Card */}
      <div id="member-modal-body" className="bg-[#141211] rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-[#C5A059]/20 flex flex-col select-none relative p-1">
        <div className="absolute inset-2 border border-dashed border-[#C5A059]/10 pointer-events-none rounded-2xl" />
        
        {/* Header */}
        <div className="p-5 bg-[#1A1614] border-b border-[#C5A059]/10 flex items-center justify-between relative z-10">
          <h3 className="text-lg font-bold font-sans text-[#C5A059] flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-[#C5A059]" />
            <span>{member ? "تعديل بيانات العضو" : "إضافة فرد جديد للشجرة"}</span>
          </h3>
          <button
            id="btn-close-modal"
            onClick={onClose}
            className="p-1 hover:bg-[#C5A059]/10 rounded-full text-[#C5A059]/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleFormSubmit} className="p-6 space-y-5 flex-1 relative z-10">
          
          {/* Node Context Information */}
          {!member && relationType && fatherId && (
            <div id="modal-context-banner" className="bg-[#C5A059]/10 border border-[#C5A059]/20 rounded-xl p-3 text-xs text-[#F5F2ED] font-medium">
              سيتم إضافة هذا الفرد كـ
              <span className="font-bold text-[#C5A059] mx-1">
                {relationType === "son" ? "ابن" : "أخ"}
              </span>
              لـ:
              <span className="font-bold text-[#C5A059] mx-1">
                {getLineageText(fatherId, allMembers, 3)}
              </span>
            </div>
          )}

          {/* Name Field */}
          <div>
            <label id="lbl-member-name" className="block text-xs font-bold text-[#C5A059]/80 mb-2">اسم الشخص (الاسم الأول فقط)</label>
            <input
              id="input-member-name"
              type="text"
              required
              value={name}
              onChange={handleNameCheck}
              placeholder="مثال: أحمد، فيصل، عبدالله..."
              className="w-full bg-[#0F0D0C] border border-[#C5A059]/30 focus:border-[#C5A059] outline-none rounded-xl px-4 py-3 text-sm text-[#F5F2ED] text-right"
            />
          </div>

          {/* Status Field (Alive / Deceased) */}
          <div>
            <label className="block text-xs font-bold text-[#C5A059]/80 mb-2">الحالة</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                id="btn-status-alive"
                type="button"
                onClick={() => setStatus("alive")}
                className={`py-3 rounded-xl border-2 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                  status === "alive"
                    ? "bg-[#C5A059]/10 border-[#C5A059] text-[#C5A059] shadow-sm"
                    : "bg-[#0F0D0C] border-[#C5A059]/10 text-[#F5F2ED]/60 hover:bg-[#0F0D0C]/80"
                }`}
              >
                <div className={`w-2.5 h-2.5 rounded-full ${status === "alive" ? "bg-emerald-500 animate-ping" : "bg-gray-400"}`} />
                <span>حي يرزق</span>
              </button>

              <button
                id="btn-status-deceased"
                type="button"
                onClick={() => setStatus("deceased")}
                className={`py-3 rounded-xl border-2 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                  status === "deceased"
                    ? "bg-gray-800/20 border-gray-500 text-gray-300 shadow-sm"
                    : "bg-[#0F0D0C] border-[#C5A059]/10 text-[#F5F2ED]/60 hover:bg-[#0F0D0C]/80"
                }`}
              >
                <div className="w-2.5 h-2.5 rounded-full bg-gray-500" />
                <span>متوفى (رحمه الله)</span>
              </button>
            </div>
          </div>

          {/* Optional Note (Strict 5 word limit) */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-xs font-bold text-[#C5A059]/80">ملاحظة اختيارية (الحد الأقصى 5 كلمات)</label>
              <span className={`text-[10px] font-bold ${isNoteInvalid ? "text-rose-600" : "text-[#C5A059]/60"}`}>
                {noteWordCount} من 5 كلمات
              </span>
            </div>
            <input
              id="input-member-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="مثال: مختار القرية، الكويت 1982..."
              className={`w-full bg-[#0F0D0C] border outline-none rounded-xl px-4 py-3 text-sm text-[#F5F2ED] text-right ${
                isNoteInvalid ? "border-rose-500 ring-2 ring-rose-500/20" : "border-[#C5A059]/30 focus:border-[#C5A059]"
              }`}
            />
            {isNoteInvalid && (
              <p className="text-[11px] text-rose-600 font-bold mt-1.5 flex items-center gap-1">
                <Info className="w-3 h-3" />
                <span>لا يسمح بأكثر من خمس كلمات للملاحظة!</span>
              </p>
            )}
          </div>

          {/* Submit Action Buttons */}
          <div className="pt-4 flex items-center justify-between gap-3 border-t border-[#C5A059]/10">
            {member && onDelete && (
              <button
                id="btn-delete-member"
                type="button"
                onClick={onDelete}
                className="flex items-center gap-1.5 bg-rose-950/20 hover:bg-rose-900/40 border border-rose-500/30 text-rose-300 font-bold text-xs rounded-xl px-4 py-3 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>حذف الفرد</span>
              </button>
            )}
            
            <div className="flex items-center gap-2 mr-auto">
              <button
                id="btn-cancel"
                type="button"
                onClick={onClose}
                className="bg-[#0F0D0C] hover:bg-[#0f0d0c]/80 text-[#F5F2ED] border border-[#C5A059]/20 font-bold text-xs rounded-xl px-5 py-3 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                id="btn-submit-member"
                type="submit"
                disabled={isNoteInvalid || !name.trim()}
                className="bg-[#C5A059] hover:bg-[#D5B069] disabled:bg-[#0F0D0C] disabled:text-[#F5F2ED]/20 text-[#0F0D0C] font-bold text-xs rounded-xl px-6 py-3 transition-colors cursor-pointer shadow-md"
              >
                حفظ التغييرات
              </button>
            </div>
          </div>

        </form>
      </div>
    </div>
  );
}
export { getWordCount, getLineageText };
