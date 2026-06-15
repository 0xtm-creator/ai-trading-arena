"use client";

export default function Commentary({ text }: { text: string }) {
  if (!text) return null;

  // Parse markdown bold (**text**) in the text
  const parsed = text.replace(
    /\*\*(.*?)\*\*/g,
    '<strong class="text-white">$1</strong>'
  );

  return (
    <div className="animate-slide-up rounded-xl border border-arena-gold/30 bg-gradient-to-r from-arena-gold/5 to-arena-gold/[0.02] p-4">
      <div className="flex items-start gap-3">
        <span className="text-2xl shrink-0 mt-0.5">🎙️</span>
        <div>
          <div className="text-xs text-arena-gold uppercase tracking-wider font-semibold mb-1">
            The Voice — Arena Commentary
          </div>
          <p
            className="text-base text-gray-200 leading-relaxed"
            dangerouslySetInnerHTML={{ __html: parsed }}
          />
        </div>
      </div>
    </div>
  );
}
