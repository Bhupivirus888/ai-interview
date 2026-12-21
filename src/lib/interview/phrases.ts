import type { Language } from "@/lib/schemas/enums";

export const PHRASES: Record<Language, { nudge: string; closing: string; timeUp: string }> = {
  ENGLISH: {
    nudge: "Take your time. Should I repeat the question?",
    closing: "That's the end of our interview, thank you. Your report is ready.",
    timeUp: "We're out of time. Please finish your answer.",
  },
  HINDI: {
    nudge: "आराम से सोचिए। क्या मैं प्रश्न दोहराऊँ?",
    closing: "हमारा इंटरव्यू यहीं समाप्त होता है, धन्यवाद। आपकी रिपोर्ट तैयार है।",
    timeUp: "समय समाप्त हो गया है। कृपया अपना उत्तर पूरा कीजिए।",
  },
  HINGLISH: {
    nudge: "Aaram se sochiye. Kya main question repeat karoon?",
    closing: "Humara interview yahin khatam hota hai, thank you. Aapki report ready hai.",
    timeUp: "Time khatam ho gaya hai. Please apna answer complete kijiye.",
  },
};
