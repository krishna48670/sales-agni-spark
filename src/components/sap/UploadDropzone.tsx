import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, Upload } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { recordUpload, scoreScriptTranscript } from "@/lib/sap.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";

type Kind = "script_10sec" | "call_recording" | "proof_screenshot" | "presentation";

export function UploadDropzone({
  kind, dayId, label, accept, withTranscript,
}: {
  kind: Kind; dayId?: string | null; label: string;
  accept?: string; withTranscript?: boolean;
}) {
  const record = useServerFn(recordUpload);
  const score = useServerFn(scoreScriptTranscript);
  const [file, setFile] = useState<File | null>(null);
  const [notes, setNotes] = useState("");
  const [transcript, setTranscript] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ score: number; feedback: string } | null>(null);

  const submit = async () => {
    if (!file) return toast.error("Choose a file first");
    setBusy(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      const path = `${u.user!.id}/${kind}/${Date.now()}-${file.name}`;
      const { error: upErr } = await supabase.storage.from("sap-uploads").upload(path, file);
      if (upErr) throw new Error(upErr.message);
      const rec = await record({ data: { kind, file_path: path, day_id: dayId ?? null, notes } });
      if (withTranscript && transcript.trim()) {
        const r = await score({ data: { upload_id: rec.upload.id, transcript } });
        setResult({ score: r.score, feedback: r.feedback });
      }
      toast.success("Uploaded.");
      setFile(null);
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  };

  return (
    <Card className="space-y-3 p-5">
      <div>
        <p className="font-medium">{label}</p>
        <Input className="mt-2" type="file" accept={accept} onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </div>
      {withTranscript && (
        <Textarea placeholder="Paste your 10-sec script transcript here…" rows={3}
          value={transcript} onChange={(e) => setTranscript(e.target.value)} />
      )}
      <Textarea placeholder="Notes (optional)" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
      <Button onClick={submit} disabled={busy || !file} className="bg-primary text-primary-foreground">
        {busy ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Upload className="mr-2 size-4" />} Upload
      </Button>
      {result && (
        <div className="rounded-md border border-primary/40 bg-primary/10 p-3 text-sm">
          <span className="font-semibold text-primary">Score: {Math.round(result.score)}/100</span>
          <p className="mt-1 text-muted-foreground">{result.feedback}</p>
        </div>
      )}
    </Card>
  );
}
