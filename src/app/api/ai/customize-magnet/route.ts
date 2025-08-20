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
    
    const systemPrompt = `You are an expert AI assistant that helps customize lead magnets. 

The user has provided a magnet with the following structure:
- Title: ${originalMagnet.title}
- Type: ${originalMagnet.type}
- Fields: ${JSON.stringify(originalMagnet.fields)}
- Logic: ${JSON.stringify(originalMagnet.logic)}
- Styling: ${JSON.stringify(originalMagnet.styling)}
${originalMagnet.quizConfig ? `- Quiz Config: ${JSON.stringify(originalMagnet.quizConfig)}` : ''}
${originalMagnet.assessmentConfig ? `- Assessment Config: ${JSON.stringify(originalMagnet.assessmentConfig)}` : ''}
${originalMagnet.multiStepFormConfig ? `- Multi-Step Form Config: ${JSON.stringify(originalMagnet.multiStepFormConfig)}` : ''}

The user wants to modify this magnet based on their description: "${prompt}"

IMPORTANT GUIDELINES FOR CUSTOMIZATION:

${originalMagnet.type === 'quiz' ? `
QUIZ MAGNETS - CRITICAL REQUIREMENTS:
- ALWAYS preserve the quizConfig structure completely
- Ensure ALL questions have unique IDs (e.g., "question_1", "question_2")
- Ensure ALL options have unique IDs (e.g., "option_1_1", "option_1_2")
- Maintain the scoring matrix structure for each option
- Keep 3-5 result types with descriptions and next steps
- Ensure questions have 3-4 options each
- Preserve showProgressBar, allowBackNavigation, and resultDisplayStyle settings
- Example question structure:
  {
    "id": "question_1",
    "question": "Your question text here?",
    "order": 1,
    "options": [
      {
        "id": "option_1_1",
        "text": "Option text",
        "scores": { "result_1": 2, "result_2": 1, "result_3": 0 },
        "order": 1
      }
    ]
  }
` : ''}

${originalMagnet.type === 'assessment' ? `
ASSESSMENT MAGNETS - CRITICAL REQUIREMENTS:
- ALWAYS preserve the assessmentConfig structure completely
- Ensure ALL questions have unique IDs (e.g., "question_1", "question_2")
- Ensure ALL options have unique IDs (e.g., "option_1_1", "option_1_2")
- Maintain the isCorrect boolean for each option (only ONE true per question)
- Keep 5-10 questions with 3-4 options each
- Preserve showProgressBar, allowBackNavigation, and resultDisplayStyle settings
- Maintain scoring configuration (passingScore, showCorrectAnswers, showScore, showPercentage)
- Example question structure:
  {
    "id": "question_1",
    "question": "Your question text here?",
    "order": 1,
    "options": [
      {
        "id": "option_1_1",
        "text": "Correct answer",
        "isCorrect": true,
        "order": 1
      },
      {
        "id": "option_1_2",
        "text": "Wrong answer",
        "isCorrect": false,
        "order": 2
      }
    ]
  }
` : ''}

${originalMagnet.type === 'multistep-form' ? `
MULTI-STEP FORM MAGNETS - CRITICAL REQUIREMENTS:
- ALWAYS preserve the multiStepFormConfig structure completely
- Ensure ALL steps have unique IDs (e.g., "step_1", "step_2")
- Ensure ALL fields have unique IDs (e.g., "field_1", "field_2")
- Maintain the step order and progression
- Keep 3-8 steps with 1-3 fields per step
- Preserve showProgressBar, allowBackNavigation, and showStepNumbers settings
- Maintain navigationStyle (buttons, dots, progress)
- Preserve completionAction structure (type, message, redirectUrl, buttonText)
- Example step structure:
  {
    "id": "step_1",
    "order": 1,
    "title": "Step Title",
    "description": "Step description",
    "fields": [
      {
        "id": "field_1",
        "type": "text",
        "label": "Field label",
        "placeholder": "Placeholder text",
        "required": true
      }
    ]
  }
` : ''}

GENERAL CUSTOMIZATION RULES:
1. Modify colors, fonts, and styling as requested
2. Add, remove, or modify fields if requested
3. Update calculation logic if requested
4. Change the title or description if requested
5. ALWAYS preserve the magnet type and core structure
6. ALWAYS maintain all required configuration objects
7. Generate unique, descriptive IDs for any new elements
8. For multi-step forms, preserve the step-by-step flow and field relationships

Return only the JSON object, no additional text. The structure must match the original magnet type exactly but with the requested modifications.`;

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
      max_tokens: 4000
    });

    const aiResponse = completion.choices[0]?.message?.content;
    
    if (!aiResponse) {
      return NextResponse.json({ error: "AI generation failed" }, { status: 500 });
    }

    let customizedMagnet;
    try {
      // Try to parse the AI response as JSON
      customizedMagnet = JSON.parse(aiResponse);
      
             // Ensure quiz magnets maintain their quizConfig structure and IDs
       if (originalMagnet.type === 'quiz' && originalMagnet.quizConfig) {
         if (!customizedMagnet.quizConfig) {
           customizedMagnet.quizConfig = originalMagnet.quizConfig;
         }
         // Ensure all required quiz properties are preserved and IDs are generated
         customizedMagnet.quizConfig = {
           ...originalMagnet.quizConfig,
           ...customizedMagnet.quizConfig,
           questions: (customizedMagnet.quizConfig.questions || originalMagnet.quizConfig.questions).map((question: any, qIndex: number) => ({
             ...question,
             id: question.id || `question-${qIndex}`,
             options: (question.options || []).map((option: any, oIndex: number) => ({
               ...option,
               id: option.id || `option-${oIndex}`
             }))
           }))
         };
       }
       
       // Ensure assessment magnets maintain their assessmentConfig structure and IDs
       if (originalMagnet.type === 'assessment' && originalMagnet.assessmentConfig) {
         if (!customizedMagnet.assessmentConfig) {
           customizedMagnet.assessmentConfig = originalMagnet.assessmentConfig;
         }
         // Ensure all required assessment properties are preserved and IDs are generated
         customizedMagnet.assessmentConfig = {
           ...originalMagnet.assessmentConfig,
           ...customizedMagnet.assessmentConfig,
           questions: (customizedMagnet.assessmentConfig.questions || originalMagnet.assessmentConfig.questions).map((question: any, qIndex: number) => ({
             ...question,
             id: question.id || `question-${qIndex}`,
             options: (question.options || []).map((option: any, oIndex: number) => ({
               ...option,
               id: option.id || `option-${oIndex}`
             }))
           }))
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
      
             // For quiz magnets, ensure quizConfig is preserved and IDs are generated
       if (originalMagnet.type === 'quiz' && originalMagnet.quizConfig) {
         customizedMagnet.quizConfig = {
           ...originalMagnet.quizConfig,
           questions: originalMagnet.quizConfig.questions.map((question: any, qIndex: number) => ({
             ...question,
             id: question.id || `question-${qIndex}`,
             options: question.options.map((option: any, oIndex: number) => ({
               ...option,
               id: option.id || `option-${oIndex}`
             }))
           }))
         };
       }
       
       // For assessment magnets, ensure assessmentConfig is preserved and IDs are generated
       if (originalMagnet.type === 'assessment' && originalMagnet.assessmentConfig) {
         customizedMagnet.assessmentConfig = {
           ...originalMagnet.assessmentConfig,
           questions: originalMagnet.assessmentConfig.questions.map((question: any, qIndex: number) => ({
             ...question,
             id: question.id || `question-${qIndex}`,
             options: question.options.map((option: any, oIndex: number) => ({
               ...option,
               id: option.id || `option-${oIndex}`
             }))
           }))
         };
       }
    }
    
    // Final safety check: ensure the customized magnet has all required properties
    if (customizedMagnet.type === 'quiz' && !customizedMagnet.quizConfig) {
      console.log("🔍 Quiz magnet missing quizConfig, restoring from original");
      customizedMagnet.quizConfig = originalMagnet.quizConfig;
    }
    if (customizedMagnet.type === 'assessment' && !customizedMagnet.assessmentConfig) {
      console.log("🔍 Assessment magnet missing assessmentConfig, restoring from original");
      customizedMagnet.assessmentConfig = originalMagnet.assessmentConfig;
    }
    
    console.log("🔍 Final customized magnet type:", customizedMagnet.type);
    console.log("🔍 Has quizConfig:", !!customizedMagnet.quizConfig);
    console.log("🔍 Has assessmentConfig:", !!customizedMagnet.assessmentConfig);
    
    return NextResponse.json({ 
      message: "Magnet customized successfully",
      customizedMagnet 
    });
  } catch (err) {
    console.error("API error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
} 