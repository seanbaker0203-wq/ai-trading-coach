import { NextResponse } from "next/server";
import OpenAI from "openai";
import { createClient } from "@supabase/supabase-js";

// 1. Setup OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// 2. POST: The "Brain" (Listens, Looks, Thinks, Saves)
export async function POST(request: Request) {
  console.log(">>> 🚀 API HIT: Processing Input...");

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json({ error: "Supabase keys missing" }, { status: 500 });
    }

    const supabase = createClient(supabaseUrl, supabaseKey);
    const formData = await request.formData();

    // Grab inputs
    const file = formData.get("file") as File | null;
    const imageFile = formData.get("image") as File | null;

    if (!file && !imageFile) {
      return NextResponse.json({ error: "No audio or image found" }, { status: 400 });
    }

    // ---------------------------------------------------------
    // STEP A.1: Fetch Playbook (Rules)
    // ---------------------------------------------------------
    const { data: playbooks } = await supabase
      .from("playbooks")
      .select("*")
      .limit(1);

    const activePlaybook =
      playbooks && playbooks.length > 0
        ? playbooks[0]
        : { title: "Default", rules: [] };

    // ---------------------------------------------------------
    // STEP A.2: Fetch Pattern Library (Your Training Data)
    // ---------------------------------------------------------
    const { data: patterns } = await supabase
      .from("trade_patterns")
      .select("category, user_notes, ai_description")
      .order("created_at", { ascending: false })
      .limit(5); // Feed the last 5 relevant patterns to the AI

    // Turn your patterns into a text summary for the AI
    const patternContext = patterns
      ?.map(
        (p, i) =>
          `Pattern #${i + 1} (${p.category}):
       - User Criteria: "${p.user_notes}"
       - Visual Features: "${p.ai_description}"`
      )
      .join("\n\n");

    // ---------------------------------------------------------
    // STEP B: Process Inputs (Audio + Image)
    // ---------------------------------------------------------
    let userText = "";
    let imageBase64: string | null = null;

    if (file) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const audioFile = await toFile(buffer, "audio.webm");
      const transcription = await openai.audio.transcriptions.create({
        file: audioFile as Blob,
        model: "whisper-1",
      });
      userText = transcription.text;
    }

    if (imageFile) {
      const arrayBuffer = await imageFile.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      imageBase64 = buffer.toString("base64");
      console.log(">>> 👁️ IMAGE RECEIVED");
    }

    // ---------------------------------------------------------
    // STEP C: Analyze with Vision & Context
    // ---------------------------------------------------------

    const messages: OpenAI.ChatCompletionMessageParam[] = [
      {
        role: "system",
        content: `You are a strict 'AI Trading Coach'.

        ACTIVE STRATEGY: ${activePlaybook.title}
        RULES: ${JSON.stringify(activePlaybook.rules)}

        USER'S REFERENCE PATTERNS (The "Gold Standard"):
        ${patternContext || "No reference patterns saved yet."}

        INSTRUCTIONS:
        1. FIRST, describe exactly what you see in the uploaded image.
        2. SECOND, compare it to the USER'S REFERENCE PATTERNS. Does it look like the "Good Entry" examples they provided?
        3. THIRD, check against the STRATEGY RULES.

        If the chart matches a known "Good Pattern" from the library, acknowledge it explicitly (e.g., "This matches your Reference Pattern #1...").
        If it violates a rule OR deviates from the reference patterns, issue a WARNING.

        OUTPUT FORMAT (JSON ONLY):
        {
          "status": "APPROVED" | "WARNING" | "STOP",
          "reasoning": "Comparison to Library & Rules...",
          "response_text": "Direct feedback to the user."
        }`,
      },
    ];

    const userContent: OpenAI.ChatCompletionContentPart[] = [];
    if (userText) userContent.push({ type: "text", text: userText });
    if (imageBase64) {
      userContent.push({
        type: "image_url",
        image_url: { url: `data:image/jpeg;base64,${imageBase64}` },
      });
    }

    messages.push({ role: "user", content: userContent });

    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: messages,
      response_format: { type: "json_object" },
      max_tokens: 600,
    });

    let rawContent = completion.choices[0].message.content || "{}";
    rawContent = rawContent.replace(/```json/g, "").replace(/```/g, "").trim();
    const aiResponse = JSON.parse(rawContent);

    // ---------------------------------------------------------
    // STEP D: Save to Database
    // ---------------------------------------------------------
    await supabase.from("session_logs").insert({
      input_type: imageBase64 ? "vision+voice" : "voice",
      transcript: userText || "[Image Analysis]",
      ai_feedback: `[${aiResponse.status}] ${aiResponse.response_text}`,
      compliance_check: aiResponse.status === "APPROVED",
      sentiment_score: 0,
    });

    return NextResponse.json({
      transcript: userText,
      ...aiResponse,
    });
  } catch (error: unknown) {
    console.error(">>> 💥 BACKEND ERROR:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// 3. GET: Fetch Rules
export async function GET() {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseKey)
      return NextResponse.json({ error: "Config missing" }, { status: 500 });
    const supabase = createClient(supabaseUrl, supabaseKey);
    const { data: playbooks } = await supabase
      .from("playbooks")
      .select("*")
      .limit(1);
    const activePlaybook =
      playbooks && playbooks.length > 0 ? playbooks[0] : null;
    return NextResponse.json(
      activePlaybook || { title: "No Playbook", rules: [] }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

async function toFile(buffer: Buffer, filename: string) {
  return new File([buffer as any], filename, { type: "audio/webm" });
}
