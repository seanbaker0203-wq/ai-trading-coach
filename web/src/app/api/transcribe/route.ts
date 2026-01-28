import { NextResponse } from "next/server";
import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) return NextResponse.json({ error: "No audio file" }, { status: 400 });

    const buffer = Buffer.from(await file.arrayBuffer());
    const audioFile = await toFile(buffer, "audio.webm");

    const transcription = await openai.audio.transcriptions.create({
      file: audioFile as Blob,
      model: "whisper-1",
    });

    return NextResponse.json({ text: transcription.text });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

async function toFile(buffer: Buffer, filename: string) {
  return new File([buffer as any], filename, { type: "audio/webm" });
}
