"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { Mic, Square, AlertTriangle, CheckCircle, Loader2, BookOpen, Camera } from "lucide-react";
import { useVoiceRecorder } from "@/hooks/useVoiceRecorder";

export default function Dashboard() {
  const { isRecording, startRecording, stopRecording, audioBlob } = useVoiceRecorder();
  const [messages, setMessages] = useState<any[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [playbook, setPlaybook] = useState<any>(null);

  // Ref for the hidden file input
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    async function fetchPlaybook() {
      try {
        const res = await fetch("/api/coach");
        const data = await res.json();
        if (data.rules) setPlaybook(data);
      } catch (e) { console.error("Failed to fetch playbook"); }
    }
    fetchPlaybook();
  }, []);

  // Handle Audio Upload
  useEffect(() => {
    if (audioBlob) handleUpload(audioBlob, null);
  }, [audioBlob]);

  // Handle Image Upload
  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleUpload(null, e.target.files[0]);
    }
  };

  const handleUpload = async (audio: Blob | null, image: File | null) => {
    setIsProcessing(true);
    const formData = new FormData();

    if (audio) formData.append("file", audio, "input.webm");
    if (image) formData.append("image", image);

    // If we have an image, add a placeholder message immediately
    if (image) {
      setMessages(prev => [...prev, { transcript: "[Uploading Chart Screenshot...]", isUser: true }]);
    }

    try {
      const response = await fetch("/api/coach", { method: "POST", body: formData });
      const data = await response.json();

      setMessages(prev => {
        // Remove the placeholder if it was an image upload
        const filtered = image ? prev.slice(0, -1) : prev;
        return [...filtered, {
          transcript: data.transcript || "[Chart Analysis]",
          status: data.status,
          response_text: data.response_text
        }];
      });
    } catch (error: unknown) {
      const err = error instanceof Error ? error : new Error(String(error));
      alert(`❌ AI ERROR: ${err.message}`);
    } finally {
      setIsProcessing(false);
      // Reset file input
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 flex gap-4">
      {/* LEFT ZONE: Live Stream */}
      <section className="flex-1 flex flex-col gap-4">
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="py-4 flex items-center gap-4">
            <div className="font-semibold text-slate-400">Current Composure:</div>
            <Progress value={75} className="h-4 flex-1 bg-slate-800" />
            <span className="text-emerald-400 font-mono font-bold">75% (Flow)</span>
          </CardContent>
        </Card>

        <Card className="flex-1 bg-slate-900 border-slate-800 flex flex-col">
          <CardHeader className="border-b border-slate-800 pb-2">
            <CardTitle className="text-sm uppercase tracking-wider text-slate-500 flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${isRecording ? "bg-red-500 animate-pulse" : "bg-slate-500"}`}></span>
              Live Coaching Session
            </CardTitle>
          </CardHeader>

          <ScrollArea className="flex-1 p-4">
            <div className="space-y-6">
              {messages.length === 0 && (
                <div className="text-center text-slate-600 mt-20">
                  <p>Ready for the open.</p>
                  <p className="text-sm">Speak or upload a chart to verify your strategy.</p>
                </div>
              )}
              {messages.map((msg, i) => (
                <div key={i} className="space-y-2">
                  <div className="flex justify-end">
                    <div className="bg-slate-800 text-slate-200 px-4 py-2 rounded-2xl rounded-tr-none max-w-[80%]">
                      {msg.transcript}
                    </div>
                  </div>
                  {msg.status && (
                    <div className="flex justify-start">
                      <div className={`border px-4 py-3 rounded-2xl rounded-tl-none max-w-[80%] space-y-2 ${
                        msg.status === 'APPROVED' ? 'border-emerald-500/50 bg-emerald-950/20' :
                        msg.status === 'STOP' ? 'border-red-500/50 bg-red-950/20' :
                        'border-yellow-500/50 bg-yellow-950/20'
                      }`}>
                        <div className={`flex items-center gap-2 font-bold text-xs uppercase ${
                          msg.status === 'APPROVED' ? 'text-emerald-400' :
                          msg.status === 'STOP' ? 'text-red-400' : 'text-yellow-400'
                        }`}>
                           {msg.status === 'APPROVED' ? <CheckCircle className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                           {msg.status}
                        </div>
                        <p className="text-slate-200 text-sm">{msg.response_text}</p>
                      </div>
                    </div>
                  )}
                </div>
              ))}
              {isProcessing && (
                <div className="flex justify-center py-4"><Loader2 className="w-6 h-6 animate-spin text-slate-500" /></div>
              )}
            </div>
          </ScrollArea>

          <div className="p-4 border-t border-slate-800 bg-slate-900/50 flex justify-center pb-8 gap-4 items-center">
             {/* Hidden File Input */}
             <input
               type="file"
               accept="image/*"
               className="hidden"
               ref={fileInputRef}
               onChange={handleImageSelect}
             />

             {/* Camera Button */}
             <Button
               size="icon"
               variant="outline"
               className="h-12 w-12 rounded-full border-slate-700 bg-slate-800 hover:bg-slate-700"
               onClick={() => fileInputRef.current?.click()}
               disabled={isProcessing}
             >
               <Camera className="w-5 h-5 text-slate-400" />
             </Button>

             {/* Mic Button */}
             <Button
                size="lg"
                onClick={isRecording ? stopRecording : startRecording}
                disabled={isProcessing}
                className={`h-20 w-20 rounded-full border-4 shadow-xl transition-all active:scale-95 ${
                  isRecording
                    ? "bg-red-600 hover:bg-red-700 border-red-800 animate-pulse"
                    : "bg-slate-800 hover:bg-slate-700 border-slate-700"
                }`}
              >
                {isRecording ? <Square className="w-8 h-8 fill-current" /> : <Mic className="w-8 h-8 text-slate-400" />}
              </Button>
          </div>
        </Card>
      </section>

      {/* RIGHT ZONE: Dynamic Playbook */}
      <aside className="w-[400px] flex flex-col gap-4">
        <Card className="flex-1 bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-500" />
              Active Playbook
            </CardTitle>
            {playbook && <Badge variant="outline" className="mt-2 text-slate-400 font-normal">{playbook.title}</Badge>}
          </CardHeader>
          <CardContent className="space-y-4">
             {!playbook ? (
               <div className="text-slate-500 text-sm flex items-center gap-2">
                 <Loader2 className="w-4 h-4 animate-spin" /> Loading Strategy...
               </div>
             ) : (
               playbook.rules.map((rule: any) => (
                 <div key={rule.id} className="p-3 rounded bg-slate-950 border border-slate-800 flex gap-3">
                    <span className="font-mono text-emerald-500 text-xs mt-1">#{rule.id}</span>
                    <p className="text-sm text-slate-300">{rule.rule}</p>
                 </div>
               ))
             )}
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
