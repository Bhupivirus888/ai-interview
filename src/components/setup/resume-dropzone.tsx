"use client";
import { useRef, useState } from "react";
import { FileUp, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/client/api";
import type { Profile } from "@/lib/schemas/profile";
import { cn } from "@/lib/utils";

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPT = ".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

interface UploadResult {
  id: string;
  fileName: string;
  profile: Profile;
  warning?: string;
}

export function ResumeDropzone({ onUploaded, compact }: { onUploaded: (r: UploadResult) => void; compact?: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File) => {
    setError(null);
    if (!/\.(pdf|docx)$/i.test(file.name)) return setError("Please choose a PDF or DOCX file.");
    if (file.size > MAX_BYTES) return setError("That file is larger than 5 MB.");
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const result = await api<UploadResult>("/api/resume/upload", { method: "POST", body: form, timeoutMs: 90_000 });
      if (result.warning) toast.warning(result.warning);
      else toast.success("Resume read.");
      onUploaded(result);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div>
      <button
        type="button"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file) void upload(file);
        }}
        className={cn(
          "flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed text-center transition-colors focus-visible:outline-2 focus-visible:outline-ring",
          compact ? "p-4" : "p-10",
          dragging ? "border-primary bg-primary/5" : "border-input hover:border-primary/60 hover:bg-accent/40",
        )}
      >
        {uploading ? (
          <>
            <Loader2 className="size-7 animate-spin text-primary" />
            <span className="font-medium">Reading your resume…</span>
            <span className="text-sm text-muted-foreground">This usually takes 5–15 seconds.</span>
          </>
        ) : (
          <>
            <FileUp className="size-7 text-primary" />
            <span className="font-medium">{compact ? "Upload a different resume" : "Drop your resume here or click to choose"}</span>
            {!compact && <span className="text-sm text-muted-foreground">PDF or DOCX, up to 5 MB</span>}
          </>
        )}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-label="Resume file"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void upload(file);
        }}
      />
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
