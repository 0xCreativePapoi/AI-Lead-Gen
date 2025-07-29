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
    const { prompt } = body;
    
    if (!prompt) {
      return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
    }
    
    // Call OpenAI to generate magnet configuration
    const completion = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: `You are an expert at creating interactive calculators and forms. Generate a JSON configuration for a magnet based on the user's description.

The response should be a valid JSON object with this structure:
{
  "id": "unique_id",
  "title": "Calculator Title",
  "description": "Description of what this magnet does",
  "type": "calculator|quiz|form|poll",
  "fields": [
    {
      "id": "field_1",
      "type": "number|text|select|checkbox|radio|slider",
      "label": "Field Label",
      "placeholder": "Optional placeholder",
      "required": true|false,
      "unit": "unit of measurement (e.g., $, %, kg, years, etc.)",
      "description": "Brief description of what this field is for",
      "options": ["option1", "option2"] // for select/radio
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

IMPORTANT: 
- Generate a clear, descriptive title for the calculator (e.g., "Mortgage Payment Calculator", "BMI Calculator", "ROI Calculator")
- Use descriptive field IDs like "age", "weight", "height", "gender", "investment", "returns" instead of generic field_1, field_2, etc.
- Make conditions simple like "age > 0" or "gender === 'Male'"
- Make calculations simple and accurate for the specific calculator type
- Always include appropriate units for fields (e.g., $ for money, % for percentages, kg for weight, etc.)
- Always include resultUnit and resultDescription for calculation results
- For calculators, always include at least one logic rule that calculates a result
- For quizzes, include scoring logic
- For forms, include validation logic
- Use RANDOM colors from these themes: "red", "blue", "green", "purple", "orange", "teal", "indigo", "pink", "yellow", "cyan"
- Generate detailed result descriptions that explain what the result means
- Include cost breakdowns when applicable (e.g., daily rate, add-ons, taxes)
- Make the result section informative and actionable
- For car rental calculators, use logic like: "rental_days * daily_rate + (addons.length * 10 * rental_days)" where rental_days=days, daily_rate=rate, addons=selected add-ons
- For ROI calculators, use logic like: "((returns - investment) / investment) * 100" where investment=initial investment, returns=final returns
- For calorie calculators, use logic like: "gender === 'Male' ? (10 * weight + 6.25 * height - 5 * age + 5) : (10 * weight + 6.25 * height - 5 * age - 161)" where weight=kg, height=cm, age=years, gender=Male/Female
- For BMI calculators, use logic like: "weight / Math.pow(height / 100, 2)" where weight=kg, height=cm
- Make sure the logic condition is always true (like "true" or "1 > 0") so the calculation always runs
- For mortgage calculators, use logic like: "loan_amount * (interest_rate/100/12) * Math.pow(1 + interest_rate/100/12, loan_term*12) / (Math.pow(1 + interest_rate/100/12, loan_term*12) - 1)" where loan_amount=principal, interest_rate=annual_rate, loan_term=years
- For gender fields, always use radio buttons with options ["Male", "Female"]
- For age, weight, height fields, use sliders with appropriate ranges (age: 1-100, weight: 20-200, height: 50-250)`
        },
        {
          role: "user",
          content: prompt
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
    if (!magnetConfig.name || !magnetConfig.type || !magnetConfig.fields || !magnetConfig.logic) {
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
    return NextResponse.json({ 
      error: "Error generating magnet with AI. Please try again." 
    }, { status: 500 });
  }
} 