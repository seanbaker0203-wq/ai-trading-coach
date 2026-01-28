import { useState, useRef, useCallback } from 'react';

export function useVoiceRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = useCallback(async () => {
    try {
      // 1. Request Microphone Permission
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // 2. Setup Recorder
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      // 3. Handle Data
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        // Here is where we will trigger the upload later
        console.log("Recording finished. Blob size:", blob.size);
      };

      // 4. Start
      recorder.start();
      setIsRecording(true);
      
    } catch (err) {
      console.error("Error accessing microphone:", err);
      alert("Microphone access denied. Please check your browser settings.");
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      
      // Stop all audio tracks to release the red "recording" indicator in browser tab
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  }, [isRecording]);

  return { isRecording, startRecording, stopRecording, audioBlob };
}