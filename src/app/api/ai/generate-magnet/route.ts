import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Check if OpenAI API key is configured
if (!process.env.OPENAI_API_KEY) {
  console.error("❌ OPENAI_API_KEY environment variable is not set");
}

export async function POST(request: Request) {
  try {
    console.log("🔍 AI Generate Magnet API called");
    
    const { userId } = await auth();
    console.log("🔍 User ID from auth:", userId);
    
    if (!userId) {
      console.log("❌ No user ID found");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    
    const user = await prisma.user.findUnique({ where: { clerkId: userId } });
    console.log("🔍 User found:", user ? { id: user.id, role: user.role } : "NOT FOUND");
    
    if (!user) {
      console.log("❌ User not found in database");
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    
    // Allow both admin and regular users to generate magnets
    console.log("🔍 User role:", user.role);
    
    const body = await request.json();
    const { prompt, type = "calculator" } = body;
    
    console.log("🔍 Request body:", { prompt, type });
    
    if (!prompt) {
      console.log("❌ No prompt provided");
      return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
    }
    
    console.log("🔍 Calling OpenAI API...");
    
    // Call OpenAI to generate magnet configuration
    let completion;
    try {
      completion = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: `You are an expert at creating interactive magnets (calculators, quizzes, checklists, assessments, and documents). Generate a JSON configuration for a magnet based on the user's description.

The response should be a valid JSON object with this structure:
{
  "id": "unique_id",
  "title": "Magnet Title",
  "description": "Description of what this magnet does",
          "type": "calculator|quiz|checklist|assessment|document|multistep-form",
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
  },
  "quizConfig": {
    "results": [
      {
        "id": "result_1",
        "name": "Result Name",
        "description": "Description of this result type",
        "nextSteps": "What to do next with this result",
        "color": "#3B82F6",
        "order": 1
      }
    ],
    "questions": [
      {
        "id": "question_1",
        "question": "Question text?",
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
    ],
    "showProgressBar": true,
    "allowBackNavigation": true,
    "resultDisplayStyle": "detailed"
  }
             }
             
             MULTI-STEP FORM EXAMPLE STRUCTURE:
             {
               "id": "multistep_form_1",
               "title": "Customer Onboarding Survey",
               "description": "Step-by-step customer onboarding process to understand needs and preferences",
               "type": "multistep-form",
               "fields": [],
               "logic": [],
               "styling": {
                 "primaryColor": "#8B5CF6",
                 "secondaryColor": "#EDE9FE",
                 "backgroundColor": "#FFFFFF",
                 "resultBackgroundColor": "#8B5CF6",
                 "textColor": "#1F2937",
                 "borderRadius": 12,
                 "fontFamily": "Inter",
                 "showLogo": false,
                 "theme": "purple"
               },
               "multiStepFormConfig": {
                 "steps": [
                   {
                     "id": "step_1",
                     "order": 1,
                     "title": "Welcome",
                     "description": "Let's get started with some basic information about you",
                     "fields": [
                       {
                         "id": "full_name",
                         "type": "name",
                         "label": "What's your full name?",
                         "placeholder": "Enter your full name",
                         "required": true
                       },
                       {
                         "id": "email",
                         "type": "email",
                         "label": "What's your email address?",
                         "placeholder": "Enter your email address",
                         "required": true
                       }
                     ]
                   },
                   {
                     "id": "step_2",
                     "order": 2,
                     "title": "Company Information",
                     "description": "Tell us about your company and role",
                     "fields": [
                       {
                         "id": "company_name",
                         "type": "text",
                         "label": "What company do you work for?",
                         "placeholder": "Enter your company name",
                         "required": false
                       },
                       {
                         "id": "job_title",
                         "type": "text",
                         "label": "What's your job title?",
                         "placeholder": "Enter your job title",
                         "required": false
                       },
                       {
                         "id": "company_size",
                         "type": "select",
                         "label": "How many employees does your company have?",
                         "placeholder": "Select company size",
                         "required": false,
                         "options": ["1-10", "11-50", "51-200", "201-1000", "1000+"]
                       }
                     ]
                   },
                   {
                     "id": "step_3",
                     "order": 3,
                     "title": "Goals & Challenges",
                     "description": "Help us understand your current situation and goals",
                     "fields": [
                       {
                         "id": "primary_goal",
                         "type": "radio",
                         "label": "What's your primary goal right now?",
                         "required": true,
                         "options": [
                           "Increase sales and revenue",
                           "Improve customer satisfaction",
                           "Streamline operations",
                           "Launch new products/services",
                           "Other"
                         ]
                       },
                       {
                         "id": "biggest_challenge",
                         "type": "textarea",
                         "label": "What's your biggest challenge in achieving this goal?",
                         "placeholder": "Describe your challenge in detail",
                         "required": false
                       }
                     ]
                   }
                 ],
                 "showProgressBar": true,
                 "allowBackNavigation": true,
                 "showStepNumbers": true,
                 "navigationStyle": "buttons",
                 "completionAction": {
                   "type": "message",
                   "message": "Thank you for completing our onboarding survey! We'll review your responses and get back to you within 24 hours with personalized recommendations.",
                   "buttonText": "Submit Another Response"
                 },
                 "styling": {
                   "primaryColor": "#8B5CF6",
                   "backgroundColor": "#FFFFFF",
                   "textColor": "#1F2937",
                   "buttonTextColor": "#FFFFFF",
                   "borderRadius": 12,
                   "fontFamily": "Inter",
                   "showLogo": false,
                   "theme": "light"
                 }
               }
             }
             
             QUIZ EXAMPLE STRUCTURE:
             {
               "id": "quiz_1",
               "title": "What's Your Marketing Style?",
               "description": "Discover your unique marketing approach and get personalized recommendations",
               "type": "quiz",
               "fields": [],
               "logic": [],
               "styling": {
                 "primaryColor": "#3B82F6",
                 "secondaryColor": "#DBEAFE",
                 "backgroundColor": "#FFFFFF",
                 "resultBackgroundColor": "#3B82F6",
                 "textColor": "#1F2937",
                 "borderRadius": 12,
                 "fontFamily": "Inter",
                 "showLogo": false,
                 "theme": "blue"
               },
               "quizConfig": {
                 "results": [
                   {
                     "id": "data_driven",
                     "name": "Data-Driven",
                     "description": "You prefer making decisions based on analytics and metrics",
                     "nextSteps": "Download our analytics toolkit and join our data-driven marketing webinar",
                     "color": "#3B82F6",
                     "order": 1
                   },
                   {
                     "id": "creative",
                     "name": "Creative",
                     "description": "You focus on innovative and artistic marketing approaches",
                     "nextSteps": "Get our creative marketing guide and access to our design resources",
                     "color": "#10B981",
                     "order": 2
                   },
                   {
                     "id": "relationship",
                     "name": "Relationship-Focused",
                     "description": "You prioritize building connections and community",
                     "nextSteps": "Join our community building workshop and networking events",
                     "color": "#F59E0B",
                     "order": 3
                   }
                 ],
                 "questions": [
                   {
                     "id": "work_style",
                     "question": "How do you approach marketing decisions?",
                     "order": 1,
                     "options": [
                       {
                         "id": "data_analysis",
                         "text": "Analyze data and metrics first",
                         "scores": { "data_driven": 3, "creative": 0, "relationship": 1 },
                         "order": 1
                       },
                       {
                         "id": "creative_intuition",
                         "text": "Follow creative intuition and trends",
                         "scores": { "data_driven": 0, "creative": 3, "relationship": 1 },
                         "order": 2
                       },
                       {
                         "id": "customer_feedback",
                         "text": "Listen to customer feedback and relationships",
                         "scores": { "data_driven": 1, "creative": 1, "relationship": 3 },
                         "order": 3
                       }
                     ]
                   }
                 ],
                 "showProgressBar": true,
                 "allowBackNavigation": true,
                 "resultDisplayStyle": "detailed"
               }
             }
             
             ASSESSMENT EXAMPLE STRUCTURE:
             {
               "id": "assessment_1",
               "title": "Team Performance 360-Degree Assessment",
               "description": "Comprehensive team performance evaluation with feedback from multiple perspectives",
               "type": "assessment",
               "fields": [],
               "logic": [],
               "styling": {
                 "primaryColor": "#10B981",
                 "secondaryColor": "#D1FAE5",
                 "backgroundColor": "#FFFFFF",
                 "resultBackgroundColor": "#10B981",
                 "textColor": "#1F2937",
                 "borderRadius": 12,
                 "fontFamily": "Inter",
                 "showLogo": false,
                 "theme": "green"
               },
               "assessmentConfig": {
                 "questions": [
                   {
                     "id": "leadership_skills",
                     "question": "How would you rate your leadership effectiveness in guiding team members?",
                     "order": 1,
                     "options": [
                       {
                         "id": "leadership_exemplary",
                         "text": "Exemplary - Consistently inspires and guides team to success",
                         "isCorrect": true,
                         "order": 1
                       },
                       {
                         "id": "leadership_proficient",
                         "text": "Proficient - Generally effective leadership with room for growth",
                         "isCorrect": false,
                         "order": 2
                       },
                       {
                         "id": "leadership_developing",
                         "text": "Developing - Some leadership skills need improvement",
                         "isCorrect": false,
                         "order": 3
                       },
                       {
                         "id": "leadership_needs_improvement",
                         "text": "Needs Improvement - Significant leadership development required",
                         "isCorrect": false,
                         "order": 4
                       }
                     ]
                   },
                   {
                     "id": "communication_effectiveness",
                     "question": "Rate your ability to communicate clearly and effectively with team members",
                     "order": 2,
                     "options": [
                       {
                         "id": "communication_exemplary",
                         "text": "Exemplary - Clear, concise, and impactful communication",
                         "isCorrect": true,
                         "order": 1
                       },
                       {
                         "id": "communication_proficient",
                         "text": "Proficient - Generally clear and effective communication",
                         "isCorrect": false,
                         "order": 2
                       },
                       {
                         "id": "communication_developing",
                         "text": "Developing - Communication could be more effective",
                         "isCorrect": false,
                         "order": 3
                       },
                       {
                         "id": "communication_needs_improvement",
                         "text": "Needs Improvement - Communication skills need development",
                         "isCorrect": false,
                         "order": 4
                       }
                     ]
                   },
                   {
                     "id": "team_collaboration",
                     "question": "How well do you collaborate and work with team members?",
                     "order": 3,
                     "options": [
                       {
                         "id": "collaboration_exemplary",
                         "text": "Exemplary - Excellent team player and collaborator",
                         "isCorrect": true,
                         "order": 1
                       },
                       {
                         "id": "collaboration_proficient",
                         "text": "Proficient - Good teamwork and collaboration skills",
                         "isCorrect": false,
                         "order": 2
                       },
                       {
                         "id": "collaboration_developing",
                         "text": "Developing - Teamwork skills could be improved",
                         "isCorrect": false,
                         "order": 3
                       },
                       {
                         "id": "collaboration_needs_improvement",
                         "text": "Needs Improvement - Teamwork requires development",
                         "isCorrect": false,
                         "order": 4
                       }
                     ]
                   },
                   {
                     "id": "problem_solving",
                     "question": "Rate your problem-solving and decision-making abilities",
                     "order": 4,
                     "options": [
                       {
                         "id": "problem_solving_exemplary",
                         "text": "Exemplary - Creative and effective problem-solving",
                         "isCorrect": true,
                         "order": 1
                       },
                       {
                         "id": "problem_solving_proficient",
                         "text": "Proficient - Generally effective problem-solving",
                         "isCorrect": false,
                         "order": 2
                       },
                       {
                         "id": "problem_solving_developing",
                         "text": "Developing - Problem-solving could be enhanced",
                         "isCorrect": false,
                         "order": 3
                       },
                       {
                         "id": "problem_solving_needs_improvement",
                         "text": "Needs Improvement - Problem-solving needs development",
                         "isCorrect": false,
                         "order": 4
                       }
                     ]
                   },
                   {
                     "id": "adaptability",
                     "question": "How well do you adapt to change and new situations?",
                     "order": 5,
                     "options": [
                       {
                         "id": "adaptability_exemplary",
                         "text": "Exemplary - Embraces and leads change effectively",
                         "isCorrect": true,
                         "order": 1
                       },
                       {
                         "id": "adaptability_proficient",
                         "text": "Proficient - Generally adapts well to change",
                         "isCorrect": false,
                         "order": 2
                       },
                       {
                         "id": "adaptability_developing",
                         "text": "Developing - Adaptation skills could improve",
                         "isCorrect": false,
                         "order": 3
                       },
                       {
                         "id": "adaptability_needs_improvement",
                         "text": "Needs Improvement - Adaptation requires development",
                         "isCorrect": false,
                         "order": 4
                       }
                     ]
                   }
                 ],
                 "showProgressBar": true,
                 "allowBackNavigation": true,
                 "resultDisplayStyle": "performance",
                 "scoring": {
                   "passingScore": 70,
                   "showCorrectAnswers": true,
                   "showScore": true,
                   "showPercentage": true
                 }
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
               - IMPORTANT: For quizzes, include quizConfig with results, questions, and scoring matrix
               - Quiz structure should include:
                 - 3 result types (e.g., "Creative", "Analytical", "Social")
                 - 5-8 questions with 3-4 options each
                 - Scoring matrix where each option contributes points to different results
                 - Each result should have description and next steps
               
               - IMPORTANT: For assessments, include assessmentConfig with questions and correct answers
               - Assessment structure should include:
                 - 5-10 questions with 3-4 options each
                 - One correct answer per question (isCorrect: true)
                 - Scoring configuration (passing score, display options)
                 - Performance-based results (correct/incorrect count, percentage)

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

MULTI-STEP FORMS:
- Create engaging step-by-step lead capture forms (like Typeform)
- Use multiple steps with 1-3 fields per step for better UX
- Include various field types: text, email, phone, select, radio, checkbox, textarea
- Each step should have a clear title and description
- Use conditional logic to show/hide fields based on previous answers
- Include completion actions: thank you message or redirect URL
- Examples: customer surveys, lead qualification, onboarding forms
- IMPORTANT: For multi-step forms, include multiStepFormConfig with:
  - 3-8 steps with meaningful progression
  - 1-3 fields per step (don't overwhelm users)
  - Mix of required and optional fields
  - Clear step titles and descriptions
  - Completion action (message or redirect)
  - Professional styling and navigation

DOCUMENTS:
- Generate VERY SIMPLE document magnet templates with NO fields
- The admin will upload the actual document separately
- Include ONLY basic styling and gating strategy setup
- Use logic like: "if(true) result = 'Document available for download';"
- Include resultDescription that explains what happens after document access
- Examples: business plan template, marketing guide, financial workbook
- Contact information will be collected through the selected lead capture form
- DO NOT include any input fields - this is purely a document gating system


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
          content: `Create a ${type} magnet based on this description: ${prompt}${type === "checklist" ? "\n\nIMPORTANT: For checklists, ensure ALL fields are type 'checkbox' with meaningful options. Each field should represent a category of tasks with multiple checkbox options." : ""}${type === "document" ? "\n\nIMPORTANT: For document magnets, create a VERY SIMPLE template with NO fields. This is a document gating system where the admin uploads the document. Include only basic styling and gating strategy setup. The document content will be uploaded separately by the admin." : ""}`
        }
      ],
        temperature: 0.7,
        max_tokens: 2000
      });
    } catch (openaiError) {
      console.error("❌ OpenAI API error:", openaiError);
      throw new Error(`OpenAI API error: ${openaiError instanceof Error ? openaiError.message : 'Unknown error'}`);
    }
    
    const aiResponse = completion.choices[0]?.message?.content;
    console.log("🔍 OpenAI response received, length:", aiResponse?.length);
    
    if (!aiResponse) {
      console.log("❌ No response from OpenAI");
      throw new Error("No response from OpenAI");
    }
    
    console.log("🔍 AI Response preview:", aiResponse.substring(0, 200) + "...");
    
    // Parse the JSON response from AI
    let magnetConfig;
    try {
      // Extract JSON from the response (in case AI wraps it in markdown)
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        console.log("🔍 Found JSON match, parsing...");
        magnetConfig = JSON.parse(jsonMatch[0]);
      } else {
        console.log("🔍 No JSON match, trying direct parse...");
        magnetConfig = JSON.parse(aiResponse);
      }
      console.log("🔍 Parsed magnet config:", { 
        type: magnetConfig.type, 
        title: magnetConfig.title,
        hasFields: !!magnetConfig.fields,
        hasLogic: !!magnetConfig.logic,
        hasQuizConfig: !!magnetConfig.quizConfig,
        hasAssessmentConfig: !!magnetConfig.assessmentConfig
      });
    } catch (parseError) {
      console.error("❌ Error parsing AI response:", parseError);
      console.log("❌ AI Response:", aiResponse);
      throw new Error("Invalid JSON response from AI");
    }
    
    // Validate the generated configuration based on type
    if (!magnetConfig.title || !magnetConfig.type) {
      throw new Error("Invalid magnet configuration: missing title or type");
    }
    
    // Validate based on magnet type
    if (magnetConfig.type === "calculator") {
      if (!magnetConfig.fields || !magnetConfig.logic) {
        throw new Error("Invalid calculator configuration: missing fields or logic");
      }
    } else if (magnetConfig.type === "quiz") {
      if (!magnetConfig.quizConfig || !magnetConfig.quizConfig.questions || !magnetConfig.quizConfig.results) {
        throw new Error("Invalid quiz configuration: missing quizConfig, questions, or results");
      }
    } else if (magnetConfig.type === "assessment") {
      if (!magnetConfig.assessmentConfig || !magnetConfig.assessmentConfig.questions) {
        throw new Error("Invalid assessment configuration: missing assessmentConfig or questions");
      }
    } else if (magnetConfig.type === "checklist") {
      if (!magnetConfig.fields) {
        throw new Error("Invalid checklist configuration: missing fields");
      }
    } else if (magnetConfig.type === "document") {
      // Documents don't need fields or logic - they're simple gating systems
      if (!magnetConfig.styling) {
        throw new Error("Invalid document configuration: missing styling");
      }
    } else if (magnetConfig.type === "multistep-form") {
      if (!magnetConfig.multiStepFormConfig || !magnetConfig.multiStepFormConfig.steps) {
        throw new Error("Invalid multi-step form configuration: missing multiStepFormConfig or steps");
      }
    } else {
      throw new Error(`Unknown magnet type: ${magnetConfig.type}`);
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