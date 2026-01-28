"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Upload, CheckCircle, Loader2, Mic, Square, Trash2 } from "lucide-react";
import { useVoiceRecorder } from "@/hooks/useVoiceRecorder";

type Pattern = {
  id: string | number;
  image_path: string;
  category: string;
  user_notes: string;
  ai_description: string;
};

export default function PatternLibrary() {
  // Upload State
  const [file, setFile] = useState<File | null>(null);
  const [notes, setNotes] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [status, setStatus] = useState("");

  // Gallery State
  const [patterns, setPatterns] = useState<Pattern[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Voice Hooks
  const { isRecording, startRecording, stopRecording, audioBlob } =
    useVoiceRecorder();
  const [isTranscribing, setIsTranscribing] = useState(false);

  // 1. Fetch Patterns on Load
  useEffect(() => {
    fetchPatterns();
  }, []);

  const fetchPatterns = async () => {
    try {
      const res = await fetch("/api/patterns");
      const data = await res.json();
      setPatterns(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  // 2. Handle Voice Transcription
  useEffect(() => {
    if (audioBlob) handleTranscribe(audioBlob);
  }, [audioBlob]);

  const handleTranscribe = async (blob: Blob) => {
    setIsTranscribing(true);
    const formData = new FormData();
    formData.append("file", blob, "audio.webm");

    try {
      const res = await fetch("/api/transcribe", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      setNotes((prev) => (prev ? prev + " " + data.text : data.text));
    } catch (e) {
      console.error(e);
    } finally {
      setIsTranscribing(false);
    }
  };

  // 3. Handle Upload
  const handleUpload = async () => {
    if (!file || !notes) return alert("Please select a file and add criteria.");
    setIsUploading(true);
    setStatus("");

    const formData = new FormData();
    formData.append("image", file);
    formData.append("notes", notes);
    formData.append("category", "Good Entry");

    try {
      const res = await fetch("/api/patterns", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (data.success) {
        setStatus("Success! Pattern added to library.");
        setFile(null);
        setNotes("");
        fetchPatterns(); // Refresh the grid
      }
    } catch (e) {
      alert("Upload failed");
    } finally {
      setIsUploading(false);
    }
  };

  // 4. Handle Delete
  const handleDelete = async (id: string | number) => {
    if (!confirm("Are you sure you want to delete this pattern?")) return;
    try {
      const res = await fetch(`/api/patterns?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        setPatterns((prev) => prev.filter((p) => p.id !== id));
      } else {
        alert("Delete failed");
      }
    } catch (e) {
      alert("Delete failed");
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* TOP SECTION: Uploader */}
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="w-5 h-5 text-emerald-500" />
              Add to Pattern Library
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">
                  1. Screenshot
                </label>
                <Input
                  type="file"
                  accept="image/*"
                  className="bg-slate-950 border-slate-800 text-slate-300"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">
                  2. Criteria (Voice/Text)
                </label>
                <div className="flex gap-2">
                  <Input
                    placeholder="Describe the setup..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="bg-slate-950 border-slate-800 flex-1"
                  />
                  <Button
                    variant={isRecording ? "destructive" : "secondary"}
                    onClick={isRecording ? stopRecording : startRecording}
                    disabled={isTranscribing}
                    className="w-12 px-0"
                  >
                    {isTranscribing ? (
                      <Loader2 className="animate-spin w-4 h-4" />
                    ) : isRecording ? (
                      <Square className="w-4 h-4 fill-current" />
                    ) : (
                      <Mic className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </div>
            </div>

            <Button
              onClick={handleUpload}
              disabled={isUploading || !file || !notes}
              className="w-full bg-emerald-600 hover:bg-emerald-700 font-semibold"
            >
              {isUploading ? (
                <Loader2 className="animate-spin mr-2 w-4 h-4" />
              ) : (
                "Save Pattern"
              )}
            </Button>

            {status && (
              <div className="p-3 bg-emerald-950/30 border border-emerald-500/30 rounded text-sm text-emerald-400 flex items-center">
                <CheckCircle className="w-4 h-4 mr-2" /> {status}
              </div>
            )}
          </CardContent>
        </Card>

        {/* BOTTOM SECTION: The Gallery */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-slate-300">
            {`Your "A+" Setups (${patterns.length})`}
          </h2>

          {isLoading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="animate-spin w-8 h-8 text-slate-500" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {patterns.map((pattern) => (
                <Card
                  key={pattern.id}
                  className="bg-slate-900 border-slate-800 overflow-hidden flex flex-col"
                >
                  {/* Image */}
                  <div className="relative aspect-video bg-black">
                    <img
                      src={pattern.image_path}
                      alt="Chart"
                      className="w-full h-full object-contain"
                    />
                  </div>

                  {/* Content */}
                  <CardContent className="p-4 flex-1 space-y-3">
                    <Badge
                      variant="outline"
                      className="text-emerald-400 border-emerald-500/30"
                    >
                      {pattern.category}
                    </Badge>

                    <div className="space-y-1">
                      <p className="text-xs font-bold text-slate-500 uppercase">
                        Your Notes:
                      </p>
                      <p className="text-sm text-slate-200 line-clamp-2">
                        {pattern.user_notes}
                      </p>
                    </div>

                    <div className="space-y-1">
                      <p className="text-xs font-bold text-slate-500 uppercase">
                        AI Description:
                      </p>
                      <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed">
                        {pattern.ai_description}
                      </p>
                    </div>
                  </CardContent>

                  {/* Footer */}
                  <div className="p-3 bg-slate-950 border-t border-slate-800 flex justify-end">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(pattern.id)}
                      className="text-red-400 hover:text-red-300 hover:bg-red-950/30"
                    >
                      <Trash2 className="w-4 h-4 mr-2" /> Delete
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
