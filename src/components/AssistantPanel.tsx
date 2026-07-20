import React, { useState } from "react";
import { Sparkles, Send, Loader2, ArrowLeftRight, HelpCircle } from "lucide-react";
import { AssistantAction } from "../types";

interface AssistantPanelProps {
  onApplyAction: (action: AssistantAction) => Promise<{ success: boolean; message: string; payload?: any }>;
}

interface Message {
  id: string;
  sender: "user" | "assistant";
  text: string;
  loading?: boolean;
}

export default function AssistantPanel({ onApplyAction }: AssistantPanelProps) {
  const [inputText, setInputText] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "init",
      sender: "assistant",
      text: "مرحباً بك في المساعد الذكي لشجرة العائلة! 🌟\n\nيمكنك كتابة طلباتك باللغة العربية البسيطة وسأقوم بتعديل الشجرة وتوزيع الأغصان وتحديث الأقارب فوراً وبشكل تلقائي.\n\nجرب كتابة شيء مثل:\n• «أضف ابناً اسمه أحمد إلى عبدالله»\n• «غير اسم محمد إلى عادل»\n• «اجعل عبدالله متوفى»\n• «احذف أحمد من الشجرة»",
    },
  ]);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isLoading) return;

    const userQuery = inputText.trim();
    setInputText("");

    // Append User Message
    const userMsgId = `user-${Date.now()}`;
    setMessages((prev) => [...prev, { id: userMsgId, sender: "user", text: userQuery }]);

    // Append Assistant Loading Message
    const assistantMsgId = `assistant-${Date.now()}`;
    setMessages((prev) => [...prev, { id: assistantMsgId, sender: "assistant", text: "جاري تحليل الطلب بالذكاء الاصطناعي وتحديث الشجرة...", loading: true }]);
    
    setIsLoading(true);

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ command: userQuery }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error || "فشل الاتصال بمزود الذكاء الاصطناعي");
      }

      // We got the structured action from Gemini, now apply it to the React tree state!
      const result = await onApplyAction(data as AssistantAction);

      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantMsgId
            ? {
                ...msg,
                loading: false,
                text: result.success
                  ? `✅ تم تنفيذ طلبك بنجاح:\n${result.message}`
                  : `❌ عذراً، تعذر إكمال الطلب:\n${result.message}`,
              }
            : msg
        )
      );
    } catch (err: any) {
      console.error(err);
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantMsgId
            ? {
                ...msg,
                loading: false,
                text: `❌ حدث خطأ أثناء الاتصال بالذكاء الاصطناعي:\n${err.message || "الرجاء التأكد من اتصال الإنترنت وإعدادات التطبيق."}`,
              }
            : msg
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div id="ai-assistant-container" className="w-full h-full flex flex-col bg-[#141211] border-r border-[#C5A059]/10 shadow-lg select-none dir-rtl">
      
      {/* Header Banner */}
      <div id="ai-assistant-header" className="p-4 bg-gradient-to-l from-[#1A1614] to-[#141211] border-b border-[#C5A059]/20 text-white flex items-center justify-between shadow-md">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-[#C5A059]/10 rounded-lg">
            <Sparkles className="w-5 h-5 text-[#C5A059] animate-pulse" />
          </div>
          <div>
            <h2 className="text-sm font-bold font-sans text-[#C5A059]">المساعد الذكي للشجرة</h2>
            <p className="text-[10px] text-[#F5F2ED]/60">تحديث الشجرة آلياً باللغة العربية</p>
          </div>
        </div>
        <div className="text-[10px] bg-[#C5A059]/20 text-[#C5A059] border border-[#C5A059]/30 px-2.5 py-0.5 rounded-full font-bold">
          Gemini 2.5
        </div>
      </div>

      {/* Messages Logs Area */}
      <div id="ai-messages-scrollarea" className="flex-1 p-4 overflow-y-auto space-y-4 bg-[#0F0D0C]">
        {messages.map((msg) => (
          <div
            key={msg.id}
            id={`chat-msg-${msg.id}`}
            className={`flex ${msg.sender === "user" ? "justify-start" : "justify-end"}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-sm leading-relaxed whitespace-pre-wrap ${
                msg.sender === "user"
                  ? "bg-[#C5A059] text-[#0F0D0C] font-bold rounded-tr-none"
                  : "bg-[#141211] text-[#F5F2ED] border border-[#C5A059]/10 rounded-tl-none"
              }`}
            >
              {msg.loading ? (
                <div className="flex items-center gap-2 text-[#C5A059] font-semibold text-xs">
                  <Loader2 className="w-4 h-4 animate-spin text-[#C5A059]" />
                  <span>{msg.text}</span>
                </div>
              ) : (
                msg.text
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Quick Prompt Ideas bar */}
      <div className="p-2 border-t border-[#C5A059]/10 bg-[#1A1614] flex gap-1.5 overflow-x-auto select-none no-scrollbar">
        {[
          "أضف ابناً اسمه فيصل",
          "اجعل أحمد متوفى",
          "غير اسم محمد إلى خالد"
        ].map((idea, i) => (
          <button
            key={i}
            id={`quick-idea-btn-${i}`}
            onClick={() => setInputText(idea)}
            className="text-[11px] font-bold text-[#C5A059] bg-[#0F0D0C] hover:bg-[#C5A059]/10 border border-[#C5A059]/20 rounded-full px-3 py-1 cursor-pointer whitespace-nowrap transition-colors"
          >
            {idea}
          </button>
        ))}
      </div>

      {/* Input Submit Form */}
      <form id="ai-assistant-input-form" onSubmit={handleSubmit} className="p-3 bg-[#1A1614] border-t border-[#C5A059]/10 flex gap-2 items-center">
        <input
          id="ai-assistant-text-input"
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          disabled={isLoading}
          placeholder="اكتب أمراً بالعربية لتعديل الشجرة..."
          className="flex-1 bg-[#0F0D0C] hover:bg-[#0f0d0c]/80 focus:bg-[#0F0D0C] text-sm text-[#F5F2ED] border border-[#C5A059]/30 focus:border-[#C5A059] outline-none rounded-xl px-4 py-3 text-right"
        />
        <button
          id="btn-ai-send"
          type="submit"
          disabled={!inputText.trim() || isLoading}
          className="p-3 bg-[#C5A059] hover:bg-[#D5B069] disabled:bg-[#0F0D0C] disabled:text-[#F5F2ED]/20 text-[#0F0D0C] rounded-xl transition-all cursor-pointer shadow-md"
        >
          <Send className="w-4 h-4 rotate-180" />
        </button>
      </form>
    </div>
  );
}
