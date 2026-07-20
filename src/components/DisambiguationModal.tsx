import React from "react";
import { X, HelpCircle, UserCheck } from "lucide-react";

interface Candidate {
  id: string;
  name: string;
  lineage: string;
}

interface DisambiguationModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetName: string;
  candidates: Candidate[];
  onSelect: (candidateId: string) => void;
}

export default function DisambiguationModal({
  isOpen,
  onClose,
  targetName,
  candidates,
  onSelect,
}: DisambiguationModalProps) {
  if (!isOpen) return null;

  return (
    <div id="disambiguation-backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 dir-rtl">
      
      {/* Modal Card */}
      <div id="disambiguation-modal-body" className="bg-[#141211] rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-[#C5A059]/20 flex flex-col select-none relative p-1">
        <div className="absolute inset-2 border border-dashed border-[#C5A059]/10 pointer-events-none rounded-2xl" />
        
        {/* Header */}
        <div className="p-5 bg-[#1A1614] border-b border-[#C5A059]/10 flex items-center justify-between relative z-10">
          <h3 className="text-base font-bold font-sans text-[#C5A059] flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-[#C5A059] animate-bounce" />
            <span>حل تداخل الأسماء المتكررة</span>
          </h3>
          <button
            id="btn-close-disambiguation"
            onClick={onClose}
            className="p-1 hover:bg-[#C5A059]/10 rounded-full text-[#C5A059]/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content list */}
        <div className="p-6 space-y-4 relative z-10">
          <p className="text-xs text-[#F5F2ED]/70 leading-relaxed">
            تم العثور على أكثر من فرد يحمل اسم <span className="font-extrabold text-[#C5A059]">«{targetName}»</span> في شجرة العائلة.
            <br />
            الرجاء اختيار الفرد المقصود بناءً على سلسلة نسبه المعروضة أدناه لإتمام العملية بدقة:
          </p>

          <div className="space-y-2.5 max-h-64 overflow-y-auto">
            {candidates.map((c) => (
              <button
                key={c.id}
                id={`disambiguation-option-${c.id}`}
                onClick={() => {
                  onSelect(c.id);
                  onClose();
                }}
                className="w-full text-right p-3.5 bg-[#0F0D0C] hover:bg-[#C5A059]/10 border border-[#C5A059]/10 hover:border-[#C5A059]/40 rounded-xl flex items-center justify-between transition-all cursor-pointer group"
              >
                <div className="flex flex-col gap-1">
                  <span className="text-sm font-bold text-[#C5A059]">{c.name}</span>
                  <span className="text-xs text-[#F5F2ED]/50 font-medium">{c.lineage}</span>
                </div>
                <UserCheck className="w-4 h-4 text-[#C5A059] opacity-0 group-hover:opacity-100 transition-opacity" />
              </button>
            ))}
          </div>

          <div className="pt-3 flex justify-end">
            <button
              id="btn-cancel-disambiguation"
              onClick={onClose}
              className="bg-[#0F0D0C] hover:bg-[#0f0d0c]/80 text-[#F5F2ED] border border-[#C5A059]/20 font-bold text-xs rounded-xl px-5 py-2.5 cursor-pointer"
            >
              إلغاء العملية
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
