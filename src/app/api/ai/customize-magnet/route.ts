import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(request: Request) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    
    const body = await request.json();
    const { originalMagnet, prompt, templateId } = body;
    
    if (!originalMagnet || !prompt) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    
    const systemPrompt = `You are an AI assistant that helps customize lead magnets. 
    
    The user has provided a magnet with the following structure:
    - Title: ${originalMagnet.title}
    - Type: ${originalMagnet.type}
    - Fields: ${JSON.stringify(originalMagnet.fields)}
    - Logic: ${JSON.stringify(originalMagnet.logic)}
    - Styling: ${JSON.stringify(originalMagnet.styling)}
    ${originalMagnet.quizConfig ? `- Quiz Config: ${JSON.stringify(originalMagnet.quizConfig)}` : ''}
    
    The user wants to modify this magnet based on their description: "${prompt}"
    
    Please return a JSON object with the customized magnet configuration. You can:
    1. Modify colors, fonts, and styling
    2. Add, remove, or modify fields
    3. Update calculation logic
    4. Change the title or description
    ${originalMagnet.type === 'quiz' ? `5. For quizzes, you can modify quizConfig including results, questions, options, and scoring` : ''}
    
    IMPORTANT: For quiz magnets, preserve the quizConfig structure and ensure all quiz-specific properties are maintained.
    
    Return only the JSON object, no additional text. The structure should match the original magnet but with the requested modifications.`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: `Please customize this magnet based on: ${prompt}`
        }
      ],
      temperature: 0.7,
      max_tokens: 2000
    });

    const aiResponse = completion.choices[0]?.message?.content;
    
    if (!aiResponse) {
      return NextResponse.json({ error: "AI generation failed" }, { status: 500 });
    }

    let customizedMagnet;
    try {
      // Try to parse the AI response as JSON
      customizedMagnet = JSON.parse(aiResponse);
      
      // Ensure quiz magnets maintain their quizConfig structure
      if (originalMagnet.type === 'quiz' && originalMagnet.quizConfig) {
        if (!customizedMagnet.quizConfig) {
          customizedMagnet.quizConfig = originalMagnet.quizConfig;
        }
        // Ensure all required quiz properties are preserved
        customizedMagnet.quizConfig = {
          ...originalMagnet.quizConfig,
          ...customizedMagnet.quizConfig
        };
      }
    } catch (error) {
      // If parsing fails, create a modified version manually
      customizedMagnet = {
        ...originalMagnet,
        title: originalMagnet.title + " (Customized)",
        description: originalMagnet.description + " - Modified based on your request"
      };
      
      // Apply some basic modifications based on common keywords
      if (prompt.toLowerCase().includes("blue")) {
        customizedMagnet.styling = { ...customizedMagnet.styling, primaryColor: "#3B82F6" };
      }
      if (prompt.toLowerCase().includes("green")) {
        customizedMagnet.styling = { ...customizedMagnet.styling, primaryColor: "#10B981" };
      }
      if (prompt.toLowerCase().includes("larger") || prompt.toLowerCase().includes("bigger")) {
        customizedMagnet.styling = { ...customizedMagnet.styling, fontSize: "text-lg" };
      }
      if (prompt.toLowerCase().includes("smaller")) {
        customizedMagnet.styling = { ...customizedMagnet.styling, fontSize: "text-sm" };
      }
      
      // For quiz magnets, ensure quizConfig is preserved
      if (originalMagnet.type === 'quiz' && originalMagnet.quizConfig) {
        customizedMagnet.quizConfig = originalMagnet.quizConfig;
      }
    }
    
    return NextResponse.json({ 
      message: "Magnet customized successfully",
      customizedMagnet 
    });
  } catch (err) {
    console.error("API error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
} 