import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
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
    
    const user = await prisma.user.findUnique({ where: { clerkId: userId } });
    
    if (!user || user.role !== "admin") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }
    
    const body = await request.json();
    const { prompt, type = "calculator" } = body;
    
    if (!prompt) {
      return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
    }
    
    // Call OpenAI to generate magnet configuration
    const completion = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: `You are an expert at creating interactive magnets (calculators, quizzes, checklists, assessments, documents, and interactive tools). Generate a JSON configuration for a magnet based on the user's description.

The response should be a valid JSON object with this structure:
{
  "id": "unique_id",
  "title": "Magnet Title",
  "description": "Description of what this magnet does",
  "type": "calculator|quiz|checklist|assessment|document|interactive",
  "fields": [
    {
      "id": "field_1",
      "type": "number|text|select|checkbox|radio|slider|file",
      "label": "Field Label",
      "placeholder": "Optional placeholder",
      "required": true|false,
      "unit": "unit of measurement (e.g., $, %, kg, years, etc.)",
      "description": "Brief description of what this field is for",
      "options": ["option1", "option2"] // for select/radio/checkbox
      "min": 0, // for number/slider
      "max": 100, // for number/slider
      "step": 1, // for number/slider
      "defaultValue": "default value"
    }
  ],
  "logic": [
    {
      "id": "logic_1",
      "condition": "field_1 > 0", // Simple JavaScript condition
      "action": "calculate",
      "target": "result",
      "value": "field_1 * 2", // Simple calculation using field IDs
      "resultUnit": "unit for the result (e.g., $, %, kg, etc.)",
      "resultDescription": "Description of what the result represents"
    }
  ],
  "styling": {
    "primaryColor": "#EF4444",
    "secondaryColor": "#FEE2E2",
    "backgroundColor": "#FFFFFF",
    "resultBackgroundColor": "#EF4444",
    "textColor": "#1F2937",
    "borderRadius": 12,
    "fontFamily": "Inter",
    "showLogo": false,
    "logoUrl": "optional_logo_url",
    "theme": "red"
  }
}

CHECKLIST EXAMPLE STRUCTURE:
{
  "id": "checklist_1",
  "title": "SEO Audit Checklist",
  "description": "Complete SEO audit checklist for website optimization",
  "type": "checklist",
  "fields": [
    {
      "id": "meta_tags",
      "type": "checkbox",
      "label": "Meta Tags Optimization",
      "required": true,
      "options": ["Title tag optimized", "Meta description added", "H1 tags properly used", "Alt text for images", "Schema markup implemented"],
      "description": "Check all meta tag optimizations"
    },
    {
      "id": "content_quality",
      "type": "checkbox", 
      "label": "Content Quality",
      "required": true,
      "options": ["Content is original", "Keywords naturally integrated", "Readable content structure", "Internal linking strategy", "Regular content updates"],
      "description": "Verify content quality factors"
    }
  ],
  "logic": [
    {
      "id": "progress_calc",
      "condition": "true",
      "action": "calculate",
      "target": "result",
      "value": "let completed = 0; let total = 0; Object.keys({meta_tags, content_quality}).forEach(field => { if(Array.isArray(meta_tags)) completed += meta_tags.length; if(Array.isArray(content_quality)) completed += content_quality.length; total += 10; }); (completed/total) * 100",
      "resultUnit": "%",
      "resultDescription": "SEO Audit Completion Progress"
    }
  ]
}

MAGNET TYPE GUIDELINES:

CALCULATORS:
- Focus on mathematical calculations with clear inputs and outputs
- Include units and detailed result descriptions
- Use logic like: "field1 * field2 + field3" for calculations
- Always include resultUnit and resultDescription
- Examples: ROI, budget, health tools, mortgage calculators

QUIZZES:
- Create interactive questions with scoring logic
- Use radio buttons for multiple choice questions
- Include scoring logic that adds up correct answers
- Generate personalized results based on score ranges
- Use logic like: "score = 0; if(answer1 === 'correct') score += 10; if(answer2 === 'correct') score += 10;"
- Include resultDescription that interprets the score (e.g., "Expert Level", "Beginner Level")
- Examples: personality tests, knowledge quizzes, skill assessments

CHECKLISTS:
- Build progress-tracking tools with checkboxes
- Use checkbox fields for items to complete
- Each field should be type "checkbox" with descriptive options
- Include progress calculation logic
- Use logic like: "completed = 0; total = 5; if(item1) completed++; if(item2) completed++; progress = (completed/total) * 100;"
- Include resultDescription that shows completion percentage and next steps
- Examples: task tracking, onboarding checklists, audit lists
- IMPORTANT: For checklists, ensure ALL fields are type "checkbox" with meaningful options

ASSESSMENTS:
- Create evaluation tools with rating scales and detailed feedback
- Use slider or radio fields for rating inputs
- Include complex scoring algorithms with multiple criteria
- Use logic like: "score = (rating1 + rating2 + rating3) / 3; if(score >= 8) level = 'Expert'; else if(score >= 6) level = 'Intermediate'; else level = 'Beginner';"
- Include detailed resultDescription with recommendations
- Examples: business analysis, skills assessment, performance reviews

DOCUMENTS:
- Generate document upload magnets with ONLY file upload fields
- Do NOT include text fields for name, email, or contact information
- Use file fields for document uploads (resume, business plan, etc.)
- Use logic like: "if(uploaded_file) result = 'Document received successfully';"
- Include resultDescription that explains what happens after document upload
- Examples: resume review, business plan analysis, document consultation
- Contact information will be collected through the selected lead capture form

INTERACTIVE TOOLS:
- Build dynamic tools with conditional logic and real-time updates
- Use various input types (sliders, radio, checkboxes, text)
- Include complex conditional logic
- Use logic like: "if(feature1 && feature2) result = 'Premium Plan'; else if(feature1) result = 'Standard Plan'; else result = 'Basic Plan';"
- Include resultDescription that explains the dynamic outcome
- Examples: calculators, planners, comparison tools

IMPORTANT: 
- Generate a clear, descriptive title for the magnet
- Use descriptive field IDs like "age", "weight", "height", "gender", "investment", "returns" instead of generic field_1, field_2, etc.
- Make conditions simple like "age > 0" or "gender === 'Male'"
- Always include appropriate units for fields (e.g., $ for money, % for percentages, kg for weight, etc.)
- Always include resultUnit and resultDescription for calculation results
- Use RANDOM colors from these themes: "red", "blue", "green", "purple", "orange", "teal", "indigo", "pink", "yellow", "cyan"
- Generate detailed result descriptions that explain what the result means
- Make the result section informative and actionable
- For gender fields, always use radio buttons with options ["Male", "Female"]
- For age, weight, height fields, use sliders with appropriate ranges (age: 1-100, weight: 20-200, height: 50-250)
- For rating fields, use sliders with range 1-10 or radio buttons with options ["Poor", "Fair", "Good", "Excellent"]
- For checklist items, use checkboxes with descriptive labels
- For quiz questions, use radio buttons with multiple choice options
- For checklists, ensure each field has type "checkbox" with meaningful options like ["Task 1", "Task 2", "Task 3"]`
        },
        {
          role: "user",
          content: `Create a ${type} magnet based on this description: ${prompt}${type === "checklist" ? "\n\nIMPORTANT: For checklists, ensure ALL fields are type 'checkbox' with meaningful options. Each field should represent a category of tasks with multiple checkbox options." : ""}${type === "document" ? "\n\nIMPORTANT: For document magnets, include ONLY 'file' type fields for document uploads. Do NOT include any text fields for name, email, or contact information. Contact information will be collected through the selected lead capture form. Focus on document review and consultation services." : ""}`
        }
      ],
      temperature: 0.7,
      max_tokens: 2000
    });
    
    const aiResponse = completion.choices[0]?.message?.content;
    
    if (!aiResponse) {
      throw new Error("No response from OpenAI");
    }
    
    // Parse the JSON response from AI
    let magnetConfig;
    try {
      // Extract JSON from the response (in case AI wraps it in markdown)
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        magnetConfig = JSON.parse(jsonMatch[0]);
      } else {
        magnetConfig = JSON.parse(aiResponse);
      }
    } catch (parseError) {
      console.error("Error parsing AI response:", parseError);
      console.log("AI Response:", aiResponse);
      throw new Error("Invalid JSON response from AI");
    }
    
    // Validate the generated configuration
    if (!magnetConfig.title || !magnetConfig.type || !magnetConfig.fields || !magnetConfig.logic) {
      throw new Error("Invalid magnet configuration generated");
    }
    
    // Add unique ID if not provided
    if (!magnetConfig.id) {
      magnetConfig.id = `magnet_${Date.now()}`;
    }
    
    return NextResponse.json({ 
      message: "Magnet generated successfully",
      magnet: magnetConfig
    });
    
  } catch (err) {
    console.error("AI generation error:", err);
    const errorMessage = err instanceof Error ? err.message : "Unknown error";
    console.error("Error details:", {
      message: errorMessage,
      stack: err instanceof Error ? err.stack : undefined,
      type: typeof err
    });
    return NextResponse.json({ 
      error: "Error generating magnet with AI. Please try again.",
      details: errorMessage
    }, { status: 500 });
  }
} 