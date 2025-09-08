# 🧲 AI-Driven Lead Magnet Generator

A powerful **SaaS platform** that uses **OpenAI GPT-4** to automatically generate interactive lead magnets from natural language prompts. Create calculators, quizzes, assessments, checklists, multi-step forms, and document gates in minutes, not hours.

![Next.js](https://img.shields.io/badge/Next.js-15.4-black?logo=next.js)
![React](https://img.shields.io/badge/React-19.0-blue?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.0-38B2AC?logo=tailwind-css)
![Prisma](https://img.shields.io/badge/Prisma-6.12-2D3748?logo=prisma)
![OpenAI](https://img.shields.io/badge/OpenAI-GPT--4-412991?logo=openai)

## ✨ Features

### 🤖 **AI-Powered Generation**
- **Natural Language to Code**: Describe your magnet in plain English, get fully functional tools
- **6 Magnet Types**: Calculators, Quizzes, Assessments, Checklists, Multi-step Forms, Documents
- **Smart Styling**: AI generates appropriate colors, themes, and layouts
- **Mathematical Security**: Uses `mathjs` instead of `eval()` for safe expression evaluation

### 🎯 **Magnet Types & Capabilities**

| Type | Description | Use Cases |
|------|-------------|-----------|
| **🧮 Calculators** | Interactive mathematical tools | ROI, Mortgage, BMI, Investment, Pricing |
| **❓ Quizzes** | Personality tests with scoring | Lead qualification, Product matching, Skill assessment |
| **📊 Assessments** | Knowledge tests with correct answers | Training evaluation, Certification, Performance review |
| **✅ Checklists** | Progress tracking tools | SEO audits, Onboarding, Process validation |
| **📋 Multi-step Forms** | Typeform-style lead capture | Customer surveys, Lead qualification, Data collection |
| **📄 Documents** | Gated file downloads | Templates, Guides, Whitepapers, Resources |

### 🎨 **Advanced Customization**
- **Visual Builders**: Drag-and-drop editors for each magnet type
- **Real-time Preview**: See changes instantly as you build
- **Custom Styling**: Colors, fonts, themes, branding
- **Gating Strategies**: No-gate, Gate-before, Gate-after-output
- **Lead Forms**: Multiple form templates with customizable fields

### 🌐 **Embedding & Distribution**
- **Web Components**: Modern `<magnet-widget>` for seamless embedding
- **Standalone Pages**: Direct shareable URLs (`/p/[slug]`)
- **Iframe Support**: Traditional iframe embedding
- **Responsive Design**: Works perfectly on all devices
- **Cross-Origin**: Proper CORS configuration for external websites

### 📈 **Lead Management & Analytics**
- **Comprehensive Lead Capture**: Contact info + detailed responses
- **Analytics Dashboard**: Conversion tracking, performance metrics
- **Lead Export**: Download leads in various formats
- **Multi-step Tracking**: Track completion rates across form steps
- **Real-time Notifications**: Instant lead alerts

### 💳 **Subscription & Billing**
- **Stripe Integration**: Secure payment processing
- **Multiple Plans**: Free, Pro, Enterprise tiers
- **Usage Tracking**: Monitor magnet creation and lead limits
- **Webhook Handling**: Automatic subscription status updates
- **Trial Periods**: Free trials with automatic conversion

## 🏗️ **Tech Stack**

### **Frontend**
- **Next.js 15** - React framework with App Router
- **React 19** - Latest React with concurrent features
- **TypeScript 5** - Type-safe development
- **Tailwind CSS 4** - Utility-first styling
- **Clerk** - Authentication and user management

### **Backend**
- **Next.js API Routes** - Serverless backend functions
- **Prisma ORM** - Type-safe database operations
- **PostgreSQL** - Robust relational database
- **OpenAI GPT-4** - AI-powered magnet generation
- **mathjs** - Safe mathematical expression evaluation

### **Integrations**
- **Stripe** - Payment processing and subscriptions
- **Clerk** - User authentication and management
- **OpenAI** - AI-powered content generation
- **Vercel** - Deployment and hosting platform

## 🚀 **Quick Start**

### **1. Environment Setup**

Create a `.env.local` file in the root directory:

```env
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/lead_magnet_db"

# Clerk Authentication
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
CLERK_SECRET_KEY=your_clerk_secret_key

# OpenAI API
OPENAI_API_KEY=your_openai_api_key

# Stripe (Optional - for payments)
STRIPE_SECRET_KEY=your_stripe_secret_key
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret

# Next.js
NEXTAUTH_SECRET=your_nextauth_secret
NEXTAUTH_URL=http://localhost:3003
NEXT_PUBLIC_BASE_URL=http://localhost:3003
```

### **2. Installation**

```bash
# Install dependencies
npm install

# Generate Prisma client
npx prisma generate

# Set up database
npx prisma db push

# Start development server
npm run dev
```

The app will be available at `http://localhost:3003`

### **3. Database Setup**

```bash
# Initialize database with migrations
npx prisma migrate dev

# Optional: Seed with sample data
node scripts/init-db.js
```

## 📖 **Usage Examples**

### **Create a Calculator**
```
"Create a property investment ROI calculator with purchase price, rental income, expenses, and appreciation rate"
```

### **Build a Quiz**
```
"Design a personality quiz to determine leadership style with 5 questions and 3 result types"
```

### **Make an Assessment**
```
"Create a customer service skills assessment with 10 questions and performance scoring"
```

### **Generate a Checklist**
```
"Build an SEO audit checklist with technical, content, and performance categories"
```

## 🗂️ **Project Structure**

```
src/
├── app/                          # Next.js App Router
│   ├── (auth)/                  # Authentication pages
│   ├── api/                     # API routes
│   │   ├── ai/                  # AI generation endpoints
│   │   ├── magnets/             # Magnet management
│   │   ├── leads/               # Lead capture
│   │   ├── stripe/              # Payment processing
│   │   └── templates/           # Template management
│   ├── create-magnet/           # Magnet creation interface
│   ├── my-magnets/              # User magnet dashboard
│   ├── magnet/[id]/             # Magnet customization
│   ├── p/[slug]/                # Public standalone pages
│   └── embed/[magnetId]/        # Embed preview pages
├── components/                   # Reusable UI components
│   ├── magnet/                  # Magnet-specific components
│   │   ├── builders/            # Visual magnet builders
│   │   ├── renderers/           # Magnet display components
│   │   └── forms/               # Lead capture forms
│   └── ui/                      # General UI components
├── lib/                         # Utility libraries
├── types/                       # TypeScript type definitions
└── hooks/                       # Custom React hooks
```

## 🔧 **API Endpoints**

### **Magnet Management**
- `POST /api/ai/generate-magnet` - Generate magnet with AI
- `GET /api/magnets` - List user magnets
- `POST /api/magnets/publish` - Publish magnet
- `GET /api/magnets/embed/[id]` - Get embed data
- `GET /api/magnets/standalone/[slug]` - Get standalone data

### **Lead Capture**
- `POST /api/leads` - Capture lead data
- `GET /api/leads` - Retrieve leads with analytics

### **User Management**
- `GET /api/user/role` - Get user role
- `POST /api/users/ensure` - Ensure user exists in DB

### **Subscriptions**
- `POST /api/stripe/create-checkout-session` - Start subscription
- `POST /api/stripe/webhooks` - Handle Stripe events
- `GET /api/subscriptions/current` - Get current subscription

## 🌐 **Embedding Magnets**

### **Web Component (Recommended)**
```html
<magnet-widget 
  magnet-id="your-magnet-id" 
  user-id="your-user-id" 
  base-url="https://your-domain.com">
</magnet-widget>
<script src="https://your-domain.com/api/magnets/widget.js"></script>
```

### **Iframe**
```html
<iframe 
  src="https://your-domain.com/p/magnet-slug" 
  width="100%" 
  height="600"
  frameborder="0">
</iframe>
```

### **Standalone Page**
```
https://your-domain.com/p/magnet-slug
```

## 🔒 **Security Features**

- **Safe Expression Evaluation**: Uses `mathjs` instead of `eval()`
- **Input Sanitization**: All user inputs are properly sanitized
- **CORS Protection**: Configurable cross-origin policies
- **Authentication**: Secure user authentication with Clerk
- **Rate Limiting**: API rate limiting to prevent abuse
- **SQL Injection Protection**: Prisma ORM prevents SQL injection

## 📊 **Performance**

- **Server-Side Rendering**: Fast initial page loads
- **Static Generation**: Pre-built pages for better SEO
- **Code Splitting**: Automatic code splitting for faster loading
- **Image Optimization**: Automatic image optimization
- **Caching**: Intelligent caching strategies

## 🚢 **Deployment**

### **Vercel (Recommended)**
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

### **Docker**
```bash
# Build Docker image
docker build -t lead-magnet-generator .

# Run container
docker run -p 3000:3000 lead-magnet-generator
```

## 🤝 **Contributing**

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 **License**

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 **Acknowledgments**

- **OpenAI** for GPT-4 API
- **Vercel** for hosting and deployment
- **Clerk** for authentication services
- **Stripe** for payment processing
- **Prisma** for database management

---

## 🆘 **Support**

- **Documentation**: Check the `/docs` folder for detailed guides
- **Issues**: Report bugs via GitHub Issues
- **Discussions**: Join community discussions
- **Email**: support@your-domain.com

**Built with ❤️ using Next.js, React, and AI** 