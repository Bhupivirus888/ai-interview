const SAMPLES = [
  { code: "en", label: "English", text: "Walk me through the hardest bug you fixed last year. How did you find it?" },
  { code: "hi", label: "Hindi", text: "अपने सबसे मुश्किल प्रोजेक्ट के बारे में बताइए। उसमें आपकी भूमिका क्या थी?" },
  { code: "hinglish", label: "Hinglish", text: "Apne last project mein state management kaise handle kiya tha? Redux use kiya ya Context?" },
];

/** Shows that the interviewer asks and listens in English, Hindi or Hinglish. */
export function LanguageSection() {
  return (
    <section className="mt-24 grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:items-center">
      <div>
        <h2 className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">Answer in the language you think in.</h2>
        <p className="mt-3 max-w-md text-muted-foreground">
          The interviewer asks, listens and gives feedback in English, Hindi or Hinglish. Technical terms stay in English, the way
          you would say them at work.
        </p>
      </div>
      <ul className="divide-y divide-border/60 overflow-hidden rounded-2xl border border-border/70 bg-card/50 backdrop-blur-xl">
        {SAMPLES.map((s) => (
          <li key={s.code} className="grid gap-1 px-5 py-4 sm:grid-cols-[7rem_1fr] sm:gap-4">
            <span className="font-mono text-xs leading-6 text-muted-foreground">
              <span className="text-primary">{s.code}</span> ›
            </span>
            <p className="leading-relaxed" lang={s.code === "hi" ? "hi" : "en"}>
              {s.text}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
