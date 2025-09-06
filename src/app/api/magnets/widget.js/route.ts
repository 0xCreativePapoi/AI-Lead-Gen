import { NextResponse } from "next/server";

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS, PUT, PATCH',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
      'Access-Control-Max-Age': '86400'
    }
  });
}

export async function GET() {
  const widgetScript = `
class MagnetWidget extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    
    // Initialize properties
    this.isGated = true; // Start gated by default (will be adjusted based on gating strategy)
    this.isCalculating = false;
    this.values = {};
    this.result = null;
    this.storedContactInfo = null; // Store contact info for gate-before access
    this.hasUnlockedGating = false; // Flag to prevent gating redirect after unlock
    this.isRenderingAssessment = false; // Flag to prevent gating redirect during assessment rendering
  }

  connectedCallback() {
    const magnetId = this.getAttribute('magnet-id');
    const userId = this.getAttribute('user-id');
    
    // Determine the base URL - prioritize custom attribute, then detect from context
    let baseUrl = this.getAttribute('base-url');
    
    if (!baseUrl) {
      // Try to detect from script source first (most reliable for hosted scenarios)
      const scripts = document.querySelectorAll('script[src*="widget.js"]');
      if (scripts.length > 0) {
        const scriptSrc = scripts[0].src;
        try {
          const url = new URL(scriptSrc);
          baseUrl = url.origin;
          console.log('MagnetWidget: Detected base URL from script source:', baseUrl);
        } catch (e) {
          console.warn('MagnetWidget: Could not parse script URL:', e);
        }
      }
    }
    
    if (!baseUrl) {
      // Fallback to current page origin
      baseUrl = window.location.origin;
      console.log('MagnetWidget: Using current page origin as base URL:', baseUrl);
    }
    
    // Handle special cases
    if (baseUrl === 'null' || baseUrl === 'file://') {
      // If opened as file or null origin, try to detect from script
      const scripts = document.querySelectorAll('script[src*="widget.js"]');
      if (scripts.length > 0) {
        const scriptSrc = scripts[0].src;
        try {
          const url = new URL(scriptSrc);
          baseUrl = url.origin;
          console.log('MagnetWidget: Detected base URL from script (file:// case):', baseUrl);
        } catch (e) {
          // Final fallback for development
          baseUrl = 'http://localhost:3003';
          console.log('MagnetWidget: Using localhost fallback:', baseUrl);
        }
      } else {
        // Final fallback for development
        baseUrl = 'http://localhost:3003';
        console.log('MagnetWidget: Using localhost fallback (no script found):', baseUrl);
      }
    }
    
    // Ensure base URL has proper protocol
    if (baseUrl && !baseUrl.startsWith('http://') && !baseUrl.startsWith('https://')) {
      // Default to HTTPS for production, HTTP for localhost
      if (baseUrl.includes('localhost') || baseUrl.includes('127.0.0.1')) {
        baseUrl = 'http://' + baseUrl;
      } else {
        baseUrl = 'https://' + baseUrl;
      }
    }
    
    console.log('MagnetWidget: Final Base URL:', baseUrl);
    console.log('MagnetWidget: Magnet ID:', magnetId);
    console.log('MagnetWidget: User ID:', userId);
    
    // Sample lead forms for gating strategy
    const sampleLeadForms = [
      {
        id: "basic-lead-form",
        name: "Basic Lead Capture",
        fields: [
          {
            id: "email",
            type: "email",
            label: "Email Address",
            placeholder: "Enter your email",
            required: true
          },
          {
            id: "name",
            type: "text",
            label: "Full Name",
            placeholder: "Enter your full name",
            required: true
          }
        ]
      },
      {
        id: "detailed-lead-form",
        name: "Detailed Lead Capture",
        fields: [
          {
            id: "email",
            type: "email",
            label: "Email Address",
            placeholder: "Enter your email",
            required: true
          },
          {
            id: "name",
            type: "text",
            label: "Full Name",
            placeholder: "Enter your full name",
            required: true
          },
          {
            id: "company",
            type: "text",
            label: "Company",
            placeholder: "Enter your company name",
            required: false
          },
          {
            id: "phone",
            type: "phone",
            label: "Phone Number",
            placeholder: "Enter your phone number",
            required: false
          }
        ]
      }
    ];
    
    this.shadowRoot.innerHTML = \`
      <style>
        :host {
          display: block;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          background: #f9fafb;
          border-radius: 8px;
          padding: 20px;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
          max-width: 100%;
          width: 100%;
        }
        
        /* Assessment width constraints */
        .assessment-container {
          max-width: 100%;
          width: 100%;
        }
        
        .assessment-content {
          max-width: 42rem; /* max-w-2xl equivalent */
          margin: 0 auto;
        }
        
        .lead-modal {
          display: none;
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: rgba(0, 0, 0, 0.5);
          z-index: 1000;
        }
        
        .modal-content {
          background: white;
          margin: 10% auto;
          padding: 30px;
          border-radius: 12px;
          max-width: 500px;
          width: 90%;
        }
        
        .modal-header {
          text-align: center;
          margin-bottom: 30px;
        }
        
        .modal-title {
          font-size: 24px;
          font-weight: bold;
          margin-bottom: 10px;
          color: #333;
        }
        
        .modal-description {
          color: #666;
          line-height: 1.5;
        }
        
        .form-group {
          margin-bottom: 20px;
        }
        
        .form-label {
          display: block;
          margin-bottom: 5px;
          font-weight: bold;
          color: #333;
        }
        
        .form-input {
          width: 100%;
          padding: 10px;
          border: 1px solid #ddd;
          border-radius: 6px;
          font-size: 16px;
        }
        
        .form-input:focus {
          outline: none;
          border-color: #2196f3;
          box-shadow: 0 0 0 2px rgba(33, 150, 243, 0.2);
        }
        
        .required {
          color: #f44336;
        }
        
        .modal-actions {
          display: flex;
          gap: 15px;
          margin-top: 30px;
        }
        
        .btn {
          flex: 1;
          padding: 12px;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          font-size: 16px;
        }
        
        .btn-outline {
          background: white;
          color: #666;
          border: 1px solid #ddd;
        }
        
        .btn-outline:hover {
          background: #f5f5f5;
        }
        
        .btn-primary {
          background: #2196f3;
          color: white;
        }
        
        .btn-primary:hover {
          background: #1976d2;
        }
        .magnet-container {
          background: white;
          border-radius: 8px;
          padding: 24px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }
        
        /* Grid Layout */
        .max-w-6xl { max-width: 72rem; }
        .mx-auto { margin-left: auto; margin-right: auto; }
        .grid { display: grid; }
        .grid-cols-1 { grid-template-columns: repeat(1, minmax(0, 1fr)); }
        .gap-8 { gap: 2rem; }
        .space-y-6 > * + * { margin-top: 1.5rem; }
        
        /* Spacing */
        .p-0 { padding: 0; }
        .p-4 { padding: 1rem; }
        .p-6 { padding: 1.5rem; }
        .p-1 { padding: 0.25rem; }
        .p-2 { padding: 0.5rem; }
        .p-3 { padding: 0.75rem; }
        .p-5 { padding: 1.25rem; }
        .p-7 { padding: 1.75rem; }
        .p-8 { padding: 2rem; }
        .mb-8 { margin-bottom: 2rem; }
        .mb-6 { margin-bottom: 1.5rem; }
        .mb-4 { margin-bottom: 1rem; }
        .mb-2 { margin-bottom: 0.5rem; }
        .mb-1 { margin-bottom: 0.25rem; }
        .mb-3 { margin-bottom: 0.75rem; }
        .py-3 { padding-top: 0.75rem; padding-bottom: 0.75rem; }
        .px-6 { padding-left: 1.5rem; padding-right: 1.5rem; }
        .py-2 { padding-top: 0.5rem; padding-bottom: 0.5rem; }
        .px-4 { padding-left: 1rem; padding-right: 1rem; }
        .px-3 { padding-left: 0.75rem; padding-right: 0.75rem; }
        .py-1 { padding-top: 0.25rem; padding-bottom: 0.25rem; }
        .ml-1 { margin-left: 0.25rem; }
        .ml-2 { margin-left: 0.5rem; }
        .mr-2 { margin-right: 0.5rem; }
        
        /* Typography */
        .text-3xl { font-size: 1.875rem; line-height: 2.25rem; }
        .text-2xl { font-size: 1.5rem; line-height: 2rem; }
        .text-xl { font-size: 1.25rem; line-height: 1.75rem; }
        .text-lg { font-size: 1.125rem; line-height: 1.75rem; }
        .text-sm { font-size: 0.875rem; line-height: 1.25rem; }
        .text-xs { font-size: 0.75rem; line-height: 1rem; }
        .text-4xl { font-size: 2.25rem; line-height: 2.5rem; }
        .text-6xl { font-size: 3.75rem; line-height: 1; }
        .font-bold { font-weight: 700; }
        .font-semibold { font-weight: 600; }
        .font-medium { font-weight: 500; }
        
        /* Colors */
        .bg-white { background-color: #ffffff; }
        .bg-gray-900 { background-color: #111827; }
        .text-white { color: #ffffff; }
        .text-red-500 { color: #ef4444; }
        .text-gray-500 { color: #6b7280; }
        .text-gray-400 { color: #9ca3af; }
        .bg-yellow-50 { background-color: #fefce8; }
        .bg-yellow-900-20 { background-color: rgba(120, 113, 108, 0.2); }
        .border-yellow-200 { border-color: #fde68a; }
        .border-yellow-800 { border-color: #92400e; }
        .text-yellow-800 { color: #92400e; }
        .text-yellow-200 { color: #fde68a; }
        .bg-blue-600 { background-color: #2563eb; }
        .hover-bg-blue-700:hover { background-color: #1d4ed8; }
        .bg-black { background-color: #000000; }
        .hover-bg-gray-800:hover { background-color: #1f2937; }
        
        /* Dark Mode Support */
        @media (prefers-color-scheme: dark) {
          .dark-bg-gray-900 { background-color: #111827; }
          .dark-text-gray-400 { color: #9ca3af; }
          .dark-bg-yellow-900-20 { background-color: rgba(120, 113, 108, 0.2); }
          .dark-border-yellow-800 { border-color: #92400e; }
          .dark-text-yellow-200 { color: #fde68a; }
          .dark-bg-gray-950 { background-color: #030712; }
        }
        
        /* Borders and Shadows */
        .rounded-2xl { border-radius: 1rem; }
        .rounded-lg { border-radius: 0.5rem; }
        .border { border-width: 1px; border-style: solid; }
        .shadow-theme-xs { box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05); }
        
        /* Layout */
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .block { display: block; }
        .w-full { width: 100%; }
        .max-w-md { max-width: 28rem; }
        .flex { display: flex; }
        .items-center { align-items: center; }
        .justify-between { justify-content: space-between; }
        .space-y-2 > * + * { margin-top: 0.5rem; }
        .space-y-4 > * + * { margin-top: 1rem; }
        
        /* Additional Colors */
        .bg-gray-200 { background-color: #e5e7eb; }
        .bg-blue-50 { background-color: #eff6ff; }
        .bg-blue-100 { background-color: #dbeafe; }
        .border-white { border-color: #ffffff; }
        .border-blue-200 { border-color: #bfdbfe; }
        .border-blue-500 { border-color: #2563eb; }
        .border-blue-600 { border-color: #1d4ed8; }
        .border-gray-200 { border-color: #e5e7eb; }
        .border-gray-300 { border-color: #d1d5db; }
        .border-gray-400 { border-color: #9ca3af; }
        .border-gray-500 { border-color: #6b7280; }
        .border-gray-600 { border-color: #4b5563; }
        .border-gray-700 { border-color: #374151; }
        .border-gray-800 { border-color: #1f2937; }
        .border-gray-900 { border-color: #111827; }
        .border-gray-950 { border-color: #030712; }
        .border-gray-975 { border-color: #070a13; }
        .bg-blue-600 { background-color: #2563eb; }
        .text-blue-800 { color: #1e40af; }
        
        /* Additional Spacing */
        .px-1 { padding-left: 0.25rem; padding-right: 0.25rem; }
        .px-2 { padding-left: 0.5rem; padding-right: 0.5rem; }
        .py-1 { padding-top: 0.25rem; padding-bottom: 0.25rem; }
        
        /* Margin Classes */
        .mt-2 { margin-top: 0.5rem; }
        .mt-4 { margin-top: 1rem; }
        .mt-6 { margin-top: 1.5rem; }
        .mt-8 { margin-top: 2rem; }
        .mb-2 { margin-bottom: 0.5rem; }
        .mb-4 { margin-bottom: 1rem; }
        .mb-6 { margin-bottom: 1.5rem; }
        .mb-8 { margin-bottom: 2rem; }
        
        /* Form Elements */
        .outline-none { outline: 2px solid transparent; outline-offset: 2px; }
        .focus-ring-2:focus { box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.5); }
        .focus-ring-opacity-50:focus { box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.5); }
        .transition-all { transition-property: all; transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1); }
        .transition-colors { transition-property: color, background-color, border-color, text-decoration-color, fill, stroke; }
        .duration-200 { transition-duration: 200ms; }
        
        .w-full {
          width: 100% !important;       
          box-sizing: border-box !important;
        }
        
        /* Force ONLY the results display (not gating forms) in right panel to be white */
        /* Target the second div in the grid (right panel) specifically */
        .grid.grid-cols-1.lg-grid-cols-2 > div:last-child .bg-white.dark-bg-gray-900.rounded-2xl.shadow-theme-xs.p-8,
        .grid.grid-cols-1.lg-grid-cols-2 > div:last-child .bg-white.dark-bg-gray-900.rounded-2xl.shadow-theme-xs.p-8 * {
          color: #ffffff !important;
        }
        
        /* Ensure specific text elements in right panel are white */
        .grid.grid-cols-1.lg-grid-cols-2 > div:last-child .bg-white.dark-bg-gray-900.rounded-2xl.shadow-theme-xs.p-8 h1,
        .grid.grid-cols-1.lg-grid-cols-2 > div:last-child .bg-white.dark-bg-gray-900.rounded-2xl.shadow-theme-xs.p-8 h2,
        .grid.grid-cols-1.lg-grid-cols-2 > div:last-child .bg-white.dark-bg-gray-900.rounded-2xl.shadow-theme-xs.p-8 h3,
        .grid.grid-cols-1.lg-grid-cols-2 > div:last-child .bg-white.dark-bg-gray-900.rounded-2xl.shadow-theme-xs.p-8 h4,
        .grid.grid-cols-1.lg-grid-cols-2 > div:last-child .bg-white.dark-bg-gray-900.rounded-2xl.shadow-theme-xs.p-8 p,
        .grid.grid-cols-1.lg-grid-cols-2 > div:last-child .bg-white.dark-bg-gray-900.rounded-2xl.shadow-theme-xs.p-8 span,
        .grid.grid-cols-1.lg-grid-cols-2 > div:last-child .bg-white.dark-bg-gray-900.rounded-2xl.shadow-theme-xs.p-8 div {
          color: #ffffff !important;
        }
        
                 /* EXCEPTION: Lead capture form labels should be white, but input text dark */
         .grid.grid-cols-1.lg-grid-cols-2 > div:last-child .bg-white.dark-bg-gray-900.rounded-2xl.shadow-theme-xs.p-8 #lead-form label {
           color: #ffffff !important; /* White labels (Full Name, Email, Phone) */
         }
         
         /* Keep input text dark for readability */
         .grid.grid-cols-1.lg-grid-cols-2 > div:last-child .bg-white.dark-bg-gray-900.rounded-2xl.shadow-theme-xs.p-8 #lead-form input,
         .grid.grid-cols-1.lg-grid-cols-2 > div:last-child .bg-white.dark-bg-gray-900.rounded-2xl.shadow-theme-xs.p-8 #lead-form select,
         .grid.grid-cols-1.lg-grid-cols-2 > div:last-child .bg-white.dark-bg-gray-900.rounded-2xl.shadow-theme-xs.p-8 #lead-form textarea {
           color:#727272 !important; /* Dark text in form inputs for readability */
         }
         
         /* Button text should be white for consistency */
         .grid.grid-cols-1.lg-grid-cols-2 > div:last-child .bg-white.dark-bg-gray-900.rounded-2xl.shadow-theme-xs.p-8 #lead-form button {
           color: #ffffff !important; /* White text in buttons */
         }
        
        /* Opacity */
        .opacity-70 { opacity: 0.7; }
        .opacity-90 { opacity: 0.9; }
        .opacity-75 { opacity: 0.75; }
        .opacity-60 { opacity: 0.6; }
        
        /* Disabled States */
        .disabled-opacity-50:disabled { opacity: 0.5; }
        .disabled-cursor-not-allowed:disabled { cursor: not-allowed; }
        
        /* Cursor */
        .cursor-pointer { cursor: pointer; }
        button { cursor: pointer; }
        
        /* Button Hover Effects */
        .hover-scale:hover {
          transform: scale(1.05);
          transition: transform 0.1s ease-in-out;
        }
        
        /* Ensure smooth transitions for all buttons */
        button {
          transition: all 0.2s ease-in-out;
        }
        
        button:hover {
          opacity: 0.9;
          transform: translateY(-1px);
          box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
        }
        
        /* Assessment Option Styling */
        .assessment-option {
          position: relative;
          overflow: hidden;
        }
        
        /* Navigation Button Styling */
        .assessment-nav-btn:disabled {
          opacity: 0.5 !important;
          cursor: not-allowed !important;
          background-color: #9ca3af !important;
          color: #6b7280 !important;
        }
        
        .assessment-nav-btn:not(:disabled) {
          cursor: pointer !important;
        }
        
        .assessment-option::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: linear-gradient(45deg, transparent, rgba(59, 130, 246, 0.1), transparent);
          transform: translateX(-100%);
          transition: transform 0.3s ease;
        }
        
        .assessment-option:hover::before {
          transform: translateX(100%);
        }
        
        .assessment-option:active {
          transform: scale(0.98);
        }
        
        /* Selected state animation */
        .assessment-option.selected {
          animation: selectPulse 0.3s ease-out;
        }
        
        @keyframes selectPulse {
          0% { transform: scale(1); }
          50% { transform: scale(1.02); }
          100% { transform: scale(1); }
        }

        /* Quiz Option Styling */
        .quiz-option {
          position: relative;
          overflow: hidden;
          cursor: pointer;
          transition: all 0.2s ease-in-out;
        }
        
        .quiz-option:hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        }
        
        .quiz-option:active {
          transform: scale(0.98);
        }
        
        .quiz-option::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: linear-gradient(45deg, transparent, rgba(59, 130, 246, 0.1), transparent);
          transform: translateX(-100%);
          transition: transform 0.3s ease;
        }
        
        .quiz-option:hover::before {
          transform: translateX(100%);
        }
        
        /* Quiz Navigation Button Styling */
        .quiz-nav-btn:disabled {
          opacity: 0.5 !important;
          cursor: not-allowed !important;
          background-color: #9ca3af !important;
          color: #6b7280 !important;
        }
        
        .quiz-nav-btn:not(:disabled) {
          cursor: pointer !important;
        }
        
        /* Quiz Form Styling */
        .quiz-lead-form input {
          width: 100%;
          padding: 0.75rem 1rem;
          border: 1px solid #d1d5db;
          border-radius: 0.5rem;
          font-size: 1rem;
          transition: all 0.2s ease-in-out;
        }
        
        .quiz-lead-form input:focus {
          outline: none;
          border-color: #3b82f6;
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
        }
        
        .quiz-lead-form button {
          transition: all 0.2s ease-in-out;
        }
        
        .quiz-lead-form button:hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        }
        
        /* Quiz Results Styling */
        .quiz-results-container {
          max-width: 56rem !important;
          width: 100% !important;
        }
        
        .quiz-results-container .bg-white {
          border-radius: 1rem !important;
          box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1) !important;
        }
        
        .quiz-results-container .personality-result {
          text-align: center;
          margin-bottom: 2rem;
        }
        
        .quiz-results-container .personality-icon {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 5rem;
          height: 5rem;
          border-radius: 50%;
          margin-bottom: 1rem;
        }
        
        .quiz-results-container .personality-title {
          font-size: 1.875rem;
          font-weight: 700;
          color: #111827;
          margin-bottom: 0.5rem;
        }
        
        .quiz-results-container .personality-description {
          font-size: 1.125rem;
          color: #6b7280;
        }
        
        .quiz-results-container .category-breakdown {
          margin-bottom: 2rem;
        }
        
        .quiz-results-container .category-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0.75rem;
          background-color: #f9fafb;
          border-radius: 0.5rem;
          margin-bottom: 0.75rem;
        }
        
        .quiz-results-container .category-color {
          width: 0.75rem;
          height: 0.75rem;
          border-radius: 50%;
          margin-right: 0.75rem;
        }
        
        .quiz-results-container .category-name {
          font-weight: 500;
          color: #111827;
        }
        
        .quiz-results-container .category-score {
          font-weight: 700;
          color: #111827;
        }
        
        .quiz-results-container .next-steps {
          padding: 1.5rem;
          border-radius: 0.5rem;
          margin-bottom: 2rem;
          background-color: #eff6ff;
          border: 1px solid #dbeafe;
        }
        
        .quiz-results-container .next-steps h4 {
          font-size: 1.125rem;
          font-weight: 700;
          color: #1e40af;
          margin-bottom: 0.5rem;
          text-align: center;
        }
        
        .quiz-results-container .next-steps p {
          color: #1e3a8a;
          text-align: center;
        }
        
        /* Debug test buttons */
        .debug-test-btn {
          cursor: pointer;
          transition: all 0.2s ease-in-out;
        }
        
        .debug-test-btn:hover {
          opacity: 0.8;
          transform: translateY(-1px);
        }
        
        /* CSS Variables for Dynamic Colors */
        :host {
          --magnet-primary-color: #3B82F6;
          --magnet-secondary-color: #E5E7EB;
        }
        
        /* Range Input Styling */
        input[type="range"] {
          -webkit-appearance: none;
          appearance: none;
          height: 0.5rem;
          border-radius: 0.5rem;
          cursor: pointer;
          background: var(--magnet-secondary-color, #E5E7EB);
        }
        
        /* Slider Track Styling */
        input[type="range"]::-webkit-slider-track {
          -webkit-appearance: none;
          appearance: none;
          height: 0.5rem;
          border-radius: 0.5rem;
          background: var(--magnet-secondary-color, #E5E7EB);
        }
        
        input[type="range"]::-moz-range-track {
          height: 0.5rem;
          border-radius: 0.5rem;
          background: var(--magnet-secondary-color, #E5E7EB);
          border: none;
        }
        
        /* Radio and Checkbox Styling */
        input[type="radio"],
        input[type="checkbox"] {
          accent-color: var(--magnet-primary-color, #3B82F6);
          transform: scale(1.2);
        }
        
        input[type="range"]::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          height: 1rem;
          width: 1rem;
          border-radius: 50%;
          background: var(--magnet-primary-color, #3B82F6);
          cursor: pointer;
          border: 2px solid var(--magnet-primary-color, #3B82F6);
          transition: all 0.2s ease-in-out;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        }
        
        input[type="range"]::-webkit-slider-thumb:hover {
          transform: scale(1.1);
          box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
        }
        
        input[type="range"]::-webkit-slider-thumb:active {
          transform: scale(1.05);
        }
        
        input[type="range"]::-moz-range-thumb {
          height: 1rem;
          width: 1rem;
          border-radius: 50%;
          background: var(--magnet-primary-color, #3B82F6);
          cursor: pointer;
          border: 2px solid var(--magnet-primary-color, #3B82F6);
          transition: all 0.2s ease-in-out;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        }
        
        input[type="range"]::-moz-range-thumb:hover {
          transform: scale(1.1);
          box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
        }
        
        input[type="range"]::-moz-range-thumb:active {
          transform: scale(1.05);
        }
        
        /* Responsive */
        @media (min-width: 1024px) {
          .lg-grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        /* Background and Layout */
        .bg-gray-50 { background-color: #f9fafb; }
        .dark-bg-gray-950 { background-color: #030712; }
        .min-h-screen { min-height: 100vh; }
        .justify-center { justify-content: center; }
        .items-center { align-items: center; }
        .py-8 { padding-top: 2rem; padding-bottom: 2rem; }
        .px-4 { padding-left: 1rem; padding-right: 1rem; }
        .max-w-4xl { max-width: 56rem; }
        .w-full { width: 100%; }
        
        /* Grid Layout */
        // .grid { display: grid; }
        // .grid-cols-1 { grid-template-columns: repeat(1, minmax(0, 1fr)); }
        // .gap-8 { gap: 2rem; }
        
        /* Responsive Grid - Desktop */
        @media (min-width: 1024px) {
          .lg-grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        
        /* Assessment width constraints */
        .max-w-2xl { max-width: 42rem; }
        .max-w-4xl { max-width: 56rem; }
        .mx-auto { margin-left: auto; margin-right: auto; }
        .w-full { width: 100%; }
        .px-4 { padding-left: 1rem; padding-right: 1rem; }
        .py-8 { padding-top: 2rem; padding-bottom: 2rem; }
        
        /* Ensure consistent width for all assessment parts */
        .assessment-questions-container,
        .assessment-results-container,
        .assessment-lead-form-container {
          max-width: 56rem !important;
          width: 100% !important;
        }
        
        /* Missing CSS classes for assessment results */
        .bg-green-50 { background-color: #f0fdf4; }
        .bg-red-50 { background-color: #fef2f2; }
        .border-green-200 { border-color: #bbf7d0; }
        .border-red-200 { border-color: #fecaca; }
        .text-green-600 { color: #16a34a; }
        .text-red-600 { color: #dc2626; }
        .text-orange-600 { color: #ea580c; }
        .text-yellow-600 { color: #ca8a04; }
        .text-blue-600 { color: #2563eb; }
        .text-blue-900 { color: #1e3a8a; }
        .text-gray-900 { color: #111827; }
        .text-gray-600 { color: #4b5563; }
        .text-gray-700 { color: #374151; }
        .text-gray-300 { color: #d1d5db; }
        .dark\\:bg-gray-700 { background-color: #374151; }
        .dark\\:text-gray-300 { color: #d1d5db; }
        .dark\\:text-gray-400 { color: #9ca3af; }
        .dark\\:text-white { color: #ffffff; }
        .dark\\:bg-gray-900 { background-color: #111827; }
        .dark\\:text-blue-100 { color: #dbeafe; }
        .shadow-lg { box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05); }
        .shadow-sm { box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05); }
        .hover\\:shadow-md:hover { box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); }
        .hover\\:bg-gray-50:hover { background-color: #f9fafb; }
        .hover\\:border-gray-400:hover { border-color: #9ca3af; }
        .hover\\:bg-blue-700:hover { background-color: #1d4ed8; }
        .ml-3 { margin-left: 0.75rem; }
        .gap-4 { gap: 1rem; }
        .space-y-3 > * + * { margin-top: 0.75rem; }
        .items-start { align-items: flex-start; }
        .justify-center { justify-content: center; }
        .grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      </style>
      <div class="magnet-container">
        <div class="text-center">
          <div class="text-6xl mb-4">⏳</div>
          <h3 class="text-xl font-semibold mb-2">Loading...</h3>
          <p class="text-sm opacity-90">Please wait while we load your magnet.</p>
        </div>
      </div>
    \`;
    
    this.loadMagnet(magnetId, userId, baseUrl);
  }

  async loadMagnet(magnetId, userId, baseUrl) {
    try {
      // Check if using placeholder values
      if (magnetId === 'YOUR_MAGNET_ID' || userId === 'YOUR_USER_ID') {
        this.showPlaceholderMessage();
        return;
      }
      
      console.log('MagnetWidget: Loading magnet:', magnetId);
      console.log('MagnetWidget: User ID:', userId);
      console.log('MagnetWidget: Base URL:', baseUrl);
      
      const response = await fetch(baseUrl + '/api/magnets/embed/' + magnetId, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        mode: 'cors',
        credentials: 'omit'
      });
      
      console.log('MagnetWidget: Response status:', response.status);
      
      if (!response.ok) {
        if (response.status === 404) {
          this.showError('Magnet not found. Please check the magnet ID and try again.');
        } else if (response.status === 0) {
          // CORS or network error (often SSL/protocol issues)
          throw new Error('Network error. This could be due to SSL protocol mismatch, CORS issues, or incorrect base URL. Please check: 1) The base URL is correct, 2) The server supports HTTPS if using HTTPS, 3) CORS is properly configured.');
        } else {
          throw new Error('HTTP ' + response.status + ': ' + response.statusText);
        }
        return;
      }
      
      const data = await response.json();
      console.log('MagnetWidget: Response data:', data);
      
      if (!data.success) {
        this.showError('Magnet not found');
        return;
      }
      
      const magnet = data.magnet.content;
      console.log('MagnetWidget: Magnet data:', magnet);
      console.log('MagnetWidget: Magnet type from content:', magnet.type);
      console.log('MagnetWidget: Magnet keys from content:', Object.keys(magnet));
      
      // Initialize field values
      this.initializeFieldValues(magnet);
      
      // Add lead forms to magnet if not present
      if (!magnet.leadForms) {
        magnet.leadForms = sampleLeadForms;
      }
      this.renderMagnet(magnet, magnetId, userId, baseUrl);
    } catch (error) {
      console.error('MagnetWidget: Error loading magnet:', error);
      
      let errorMessage = 'Failed to load magnet: ';
      
      if (error.message.includes('Failed to fetch')) {
        if (baseUrl.includes('localhost')) {
          errorMessage += 'Network error. Please check if your local server is running on ' + baseUrl;
        } else {
          errorMessage += 'Network error. This could be due to: 1) SSL protocol mismatch (try using HTTPS), 2) CORS configuration, 3) Server not accessible. Current base URL: ' + baseUrl;
        }
      } else if (error.message.includes('Network error')) {
        errorMessage += error.message;
      } else if (error.message.includes('SSL')) {
        errorMessage += 'SSL protocol error. Please ensure the base URL uses the correct protocol (HTTP/HTTPS). Current: ' + baseUrl;
      } else {
        errorMessage += error.message;
      }
      
      this.showError(errorMessage);
    }
  }

  initializeFieldValues(magnet) {
    // Initialize values with defaults or field values
    this.values = {};
    if (magnet.fields && Array.isArray(magnet.fields)) {
      magnet.fields.forEach(field => {
        if (field.type === 'slider') {
          // For sliders, use defaultValue if available, otherwise use min value
          this.values[field.id] = field.defaultValue !== undefined ? field.defaultValue : (field.min || 0);
        } else if (field.type === 'checkbox') {
          // For checkboxes, initialize as empty array
          this.values[field.id] = [];
        } else if (field.type === 'radio') {
          // For radio buttons, initialize with first option if available
          this.values[field.id] = field.options && field.options.length > 0 ? field.options[0] : '';
        } else if (field.type === 'select') {
          // For select, initialize with first option if available
          this.values[field.id] = field.options && field.options.length > 0 ? field.options[0] : '';
        } else if (field.type === 'number') {
          // For number inputs, use defaultValue if available, otherwise 0
          this.values[field.id] = field.defaultValue !== undefined ? field.defaultValue : 0;
        } else if (field.type === 'file') {
          // For file uploads, initialize as undefined
          this.values[field.id] = undefined;
        } else {
          // For text and other fields, use defaultValue if available
          this.values[field.id] = field.defaultValue !== undefined ? field.defaultValue : '';
        }
      });
      console.log('MagnetWidget: Initialized field values:', this.values);
    }
  }

  showPlaceholderMessage() {
    const container = this.shadowRoot.querySelector('.magnet-container');
    container.innerHTML = \`
      <div class="text-center p-8">
        <div class="text-6xl mb-4">🔧</div>
        <h3 class="text-xl font-semibold mb-2">Setup Required</h3>
        <p class="text-sm opacity-90 mb-4">
          To test this web component, you need to:
        </p>
        <div class="text-left max-w-md mx-auto">
          <ol class="text-sm space-y-2">
            <li>1. Create a magnet in your dashboard</li>
            <li>2. Publish the magnet to get the embed code</li>
            <li>3. Replace <code class="bg-gray-200 px-1 rounded">YOUR_MAGNET_ID</code> with the actual magnet ID</li>
            <li>4. Replace <code class="bg-gray-200 px-1 rounded">YOUR_USER_ID</code> with the actual user ID</li>
          </ol>
        </div>
        <div class="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p class="text-sm text-blue-800">
            <strong>Example:</strong><br>
            <code class="bg-blue-100 px-2 py-1 rounded">&lt;magnet-widget magnet-id="abc123-def456" user-id="user789"&gt;&lt;/magnet-widget&gt;</code>
          </p>
        </div>
      </div>
    \`;
  }

  renderMagnet(magnet, magnetId, userId, baseUrl) {
    console.log('MagnetWidget: Rendering magnet');
    console.log('MagnetWidget: Magnet type:', magnet.type);
    console.log('MagnetWidget: Magnet keys:', Object.keys(magnet));
    console.log('MagnetWidget: Magnet data:', JSON.stringify(magnet, null, 2));
    console.log('MagnetWidget: Is gated:', this.isGated);
    console.log('MagnetWidget: Stored contact info:', !!this.storedContactInfo);
    
    // Debug multi-step form detection specifically
    console.log('🔍 MULTI-STEP FORM DETECTION DEBUG:');
    console.log('🔍 - magnet.type === "multistep-form":', magnet.type === "multistep-form");
    console.log('🔍 - magnet.multiStepFormConfig exists:', !!magnet.multiStepFormConfig);
    console.log('🔍 - magnet.multiStepFormConfig?.steps exists:', !!magnet.multiStepFormConfig?.steps);
    console.log('🔍 - magnet.multiStepFormConfig?.steps length:', magnet.multiStepFormConfig?.steps?.length);
    if (magnet.multiStepFormConfig) {
      console.log('🔍 - multiStepFormConfig keys:', Object.keys(magnet.multiStepFormConfig));
      console.log('🔍 - steps data:', magnet.multiStepFormConfig.steps);
    }
    
    // Check for multi-step form FIRST (before assessment detection)
    if (magnet.type === "multistep-form" || magnet.multiStepFormConfig) {
      console.log('MagnetWidget: 🎯 MULTI-STEP FORM DETECTED - Rendering multi-step form magnet');
      console.log('MagnetWidget: Multi-step form details:', {
        type: magnet.type,
        multiStepFormConfig: !!magnet.multiStepFormConfig,
        steps: !!magnet.multiStepFormConfig?.steps,
        name: magnet.name
      });
      this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderMultiStepForm(magnet, magnetId, userId, baseUrl);
      this.addMultiStepFormEventListeners(magnet, magnetId, userId, baseUrl);
      return; // Exit early - don't process as assessment
    }
    
    // Check for document magnet
    if (magnet.type === "document" || magnet.documentData) {
      console.log('MagnetWidget: 🎯 DOCUMENT MAGNET DETECTED - Rendering document magnet');
      console.log('MagnetWidget: Document magnet details:', {
        type: magnet.type,
        documentData: !!magnet.documentData,
        hasFile: !!magnet.documentData?.file,
        name: magnet.name
      });
      
      // For document magnets, check gating first (like standalone)
      if (this.isGated && this.isMagnetGated(magnet) && !this.hasUnlockedGating) {
        console.log('MagnetWidget: Document is gate-before, showing gating form first');
        this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderGateBeforeForm(magnet, magnetId, userId, baseUrl);
        this.addEventListeners(magnet, magnetId, userId, baseUrl);
        return;
      }
      
      // Document is not gated or gating is unlocked, render directly
      console.log('MagnetWidget: Rendering document magnet (gating bypassed)');
      this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderDocumentMagnet(magnet, magnetId, userId, baseUrl);
      this.addDocumentMagnetEventListeners(magnet, magnetId, userId, baseUrl);
      return; // Exit early - don't process as assessment
    }
    
    // Special handling for assessment magnets
    if (magnet.type === "assessment" || magnet.type === "Assessment" || magnet.type === "ASSESSMENT") {
      console.log('MagnetWidget: Assessment magnet detected by type');
      console.log('MagnetWidget: Magnet type:', magnet.type);
      console.log('MagnetWidget: Has assessmentConfig:', !!magnet.assessmentConfig);
      console.log('MagnetWidget: Has questions:', !!magnet.questions);
      console.log('MagnetWidget: Has fields:', !!magnet.fields);
      console.log('MagnetWidget: Magnet keys:', Object.keys(magnet));
      
      // For assessment and quiz magnets, check gating first
      // Only gate-before requires initial access restriction
      if (this.isGated && this.isMagnetGated(magnet) && !this.hasUnlockedGating) {
        console.log('MagnetWidget: Assessment/Quiz is gate-before, showing gating form first');
        this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderGateBeforeForm(magnet, magnetId, userId, baseUrl);
        this.addEventListeners(magnet, magnetId, userId, baseUrl);
        return;
      }
      
      // For gate-output, allow assessment/quiz access but results will be gated
      if (this.isGated && this.isMagnetGatedForResults(magnet)) {
        console.log('MagnetWidget: Assessment/Quiz is gate-output, allowing access to assessment/quiz');
        console.log('MagnetWidget: Results will be gated after completion');
        console.log('MagnetWidget: ✅ PROCEEDING TO RENDER ASSESSMENT/QUIZ FOR GATE-OUTPUT');
        
        // For gate-output, we don't need initial gating - users can take assessment/quiz first
        // The gating will happen when they try to see results
      }
      
      // Assessment/Quiz is not gated or gating is unlocked, render directly
      console.log('MagnetWidget: Rendering assessment/quiz magnet (gating bypassed)');
      console.log('MagnetWidget: Gating state - isGated:', this.isGated, 'hasUnlockedGating:', this.hasUnlockedGating);
      console.log('MagnetWidget: Gating strategy:', magnet.gatingStrategy?.type);
      console.log('MagnetWidget: isMagnetGated:', this.isMagnetGated(magnet));
      console.log('MagnetWidget: isMagnetGatedForResults:', this.isMagnetGatedForResults(magnet));
      console.log('MagnetWidget: ✅ RENDERING ASSESSMENT/QUIZ NORMALLY');
      
      // Set a flag to indicate we're rendering an assessment/quiz (not a gating form)
      this.isRenderingAssessment = true;
      
      // Check if this is a quiz or assessment
      if (magnet.type === "quiz" || magnet.quizConfig) {
        console.log('MagnetWidget: Rendering quiz magnet');
        console.log('MagnetWidget: Quiz magnet details:', {
          type: magnet.type,
          quizConfig: !!magnet.quizConfig,
          questions: !!magnet.questions,
          name: magnet.name
        });
        this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderQuiz(magnet, magnetId, userId, baseUrl);
        this.addQuizEventListeners(magnet, magnetId, userId, baseUrl);
        return; // Add return to prevent fallthrough
      } else {
        console.log('MagnetWidget: Rendering assessment magnet');
        this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderAssessment(magnet, magnetId, userId, baseUrl);
        this.addAssessmentEventListeners(magnet, magnetId, userId, baseUrl);
      }
      
      this.isRenderingAssessment = false;
      console.log('MagnetWidget: ✅ ASSESSMENT/QUIZ RENDERED SUCCESSFULLY');
      return;
    }
    
    // TEMPORARY: Force assessment rendering for testing
    if (magnet.name && magnet.name.toLowerCase().includes('assessment')) {
      console.log('MagnetWidget: Assessment magnet detected by name, forcing assessment render');
      console.log('MagnetWidget: Magnet name:', magnet.name);
      this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderAssessment(magnet, magnetId, userId, baseUrl);
      this.addAssessmentEventListeners(magnet, magnetId, userId, baseUrl);
      return;
    }
    
    // Also check if it has assessment-like properties even if type is not set (but exclude quiz magnets)
    if (magnet.type !== "quiz" && ((magnet.questions && magnet.questions.length > 0) || 
        (magnet.assessmentConfig && magnet.assessmentConfig.questions && magnet.assessmentConfig.questions.length > 0))) {
      console.log('MagnetWidget: Assessment-like magnet detected by properties');
      console.log('MagnetWidget: Magnet type:', magnet.type);
      console.log('MagnetWidget: Has questions:', !!magnet.questions);
      console.log('MagnetWidget: Has assessmentConfig:', !!magnet.assessmentConfig);
      
      // Render as assessment
      console.log('MagnetWidget: Rendering assessment-like magnet');
      this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderAssessment(magnet, magnetId, userId, baseUrl);
      this.addAssessmentEventListeners(magnet, magnetId, userId, baseUrl);
      return;
    }
    
    // FINAL FALLBACK: Check if this is an assessment by looking at the stored magnet reference
    if (this.magnet && (this.magnet.type === "assessment" || this.magnet.name?.toLowerCase().includes('assessment'))) {
      console.log('MagnetWidget: Assessment magnet detected by stored reference');
      console.log('MagnetWidget: Stored magnet type:', this.magnet.type);
      console.log('MagnetWidget: Stored magnet name:', this.magnet.name);
      
      // Render as assessment
      console.log('MagnetWidget: Rendering assessment from stored reference');
      this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderAssessment(magnet, magnetId, userId, baseUrl);
      this.addAssessmentEventListeners(magnet, magnetId, userId, baseUrl);
      return;
    }
    
    // Check if we should show gating forms (only when isGated is true AND we haven't unlocked yet)
    if (this.isGated && this.isMagnetGated(magnet) && !this.hasUnlockedGating) {
      if (magnet.gatingStrategy?.type === "gate-before") {
        console.log('MagnetWidget: Rendering Gate Before Access form');
        this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderGateBeforeForm(magnet, magnetId, userId, baseUrl);
        this.addEventListeners(magnet, magnetId, userId, baseUrl);
        return;
      }
    }
    
    // For gate-output, render the assessment normally (results will be gated later)
    if (this.isGated && this.isMagnetGatedForResults(magnet)) {
      console.log('MagnetWidget: Gate-output strategy detected, rendering assessment normally');
      console.log('MagnetWidget: Results will be gated after completion');
    }
    
    // If we've unlocked gating, log it
    if (this.hasUnlockedGating && this.isMagnetGated(magnet)) {
      console.log('MagnetWidget: Gating unlocked, bypassing gating forms');
      console.log('MagnetWidget: isGated:', this.isGated, 'hasUnlockedGating:', this.hasUnlockedGating);
    }
    
    // If not gated or no gating strategy, render the normal magnet/assessment/quiz
    console.log('MagnetWidget: Rendering normal magnet/assessment/quiz (not gated)');
    if (magnet.type === "quiz" || magnet.quizConfig) {
      // Render as quiz
      console.log('MagnetWidget: Rendering quiz after gate-before unlock');
      this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderQuiz(magnet, magnetId, userId, baseUrl);
      this.addQuizEventListeners(magnet, magnetId, userId, baseUrl);
    } else if (magnet.type === "assessment" || magnet.name?.toLowerCase().includes('assessment') || 
               magnet.questions || magnet.assessmentConfig) {
      // Render as assessment
      console.log('MagnetWidget: Rendering assessment after gate-before unlock');
      this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderAssessment(magnet, magnetId, userId, baseUrl);
      this.addAssessmentEventListeners(magnet, magnetId, userId, baseUrl);
    } else {
      // Render as normal magnet
      console.log('MagnetWidget: Rendering normal magnet after gate-before unlock');
      this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderNormalMagnet(magnet, magnetId, userId, baseUrl);
      this.addEventListeners(magnet, magnetId, userId, baseUrl);
    }
  }

  renderAssessment(magnet, magnetId, userId, baseUrl) {
    console.log('MagnetWidget: renderAssessment called');
    console.log('MagnetWidget: Assessment state:');
    console.log('MagnetWidget: - isGated:', this.isGated);
    console.log('MagnetWidget: - showLeadForm:', this.showLeadForm);
    console.log('MagnetWidget: - showResults:', this.showResults);
    console.log('MagnetWidget: - calculatedResult:', this.calculatedResult);
    console.log('MagnetWidget: - gatingStrategy:', magnet.gatingStrategy);
    console.log('MagnetWidget: - magnet type:', magnet.type);
    console.log('MagnetWidget: - magnet name:', magnet.name);
    console.log('MagnetWidget: - has questions:', !!magnet.questions);
    console.log('MagnetWidget: - has assessmentConfig:', !!magnet.assessmentConfig);
    
    // Get questions from assessment config or direct questions
    const questions = magnet.assessmentConfig?.questions || magnet.questions || [];
    
    // Validate questions
    if (!questions || questions.length === 0) {
      return \`
        <div class="max-w-2xl mx-auto p-6 bg-white dark:bg-gray-900 rounded-lg shadow-lg text-center">
          <div class="text-6xl mb-4">⚠️</div>
          <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Assessment Not Configured
          </h2>
          <p class="text-gray-600 dark:text-gray-300">
            This assessment needs to be configured with questions and options.
          </p>
        </div>
      \`;
    }

    // Check if we need to show lead form for gate-before
    if (magnet.gatingStrategy?.type === "gate-before" && this.isGated && !this.hasUnlockedGating) {
      // If we're specifically rendering an assessment, don't redirect to gating
      if (this.isRenderingAssessment) {
        console.log('MagnetWidget: ✅ Assessment rendering in progress - bypassing gating redirect');
        console.log('MagnetWidget: isRenderingAssessment:', this.isRenderingAssessment);
      } else {
        console.log('MagnetWidget: 🚨 REDIRECTING TO GATE-BEFORE FORM!');
        console.log('MagnetWidget: isGated:', this.isGated, 'gatingStrategy:', magnet.gatingStrategy?.type);
        console.log('MagnetWidget: hasUnlockedGating:', this.hasUnlockedGating);
        console.log('MagnetWidget: This should NOT happen after gating unlock!');
        return this.renderGateBeforeForm(magnet, magnetId, userId, baseUrl);
      }
    }
    
    // For gate-output, we should NOT redirect to gating initially
    // Users should be able to take the assessment first
    if (magnet.gatingStrategy?.type === "gate-output") {
      console.log('MagnetWidget: ✅ Gate-output strategy - allowing assessment access');
      console.log('MagnetWidget: - No initial gating required');
      console.log('MagnetWidget: - Results will be gated after completion');
    }
    
    // Debug gate-output strategy
    if (magnet.gatingStrategy?.type === "gate-output") {
      console.log('MagnetWidget: 🔍 Gate-output strategy detected in renderAssessment');
      console.log('MagnetWidget: - isGated:', this.isGated);
      console.log('MagnetWidget: - showLeadForm:', this.showLeadForm);
      console.log('MagnetWidget: - showResults:', this.showResults);
      console.log('MagnetWidget: - hasUnlockedGating:', this.hasUnlockedGating);
    }
    
    // If we've already unlocked gating, don't redirect back
    if (magnet.gatingStrategy?.type === "gate-before" && this.hasUnlockedGating) {
      console.log('MagnetWidget: ✅ Gating already unlocked, proceeding to assessment');
      console.log('MagnetWidget: isGated:', this.isGated, 'hasUnlockedGating:', this.hasUnlockedGating);
    }
    
    // Additional check to prevent redirecting back to gating
    if (magnet.gatingStrategy?.type === "gate-before" && !this.isGated) {
      console.log('MagnetWidget: ✅ Gate-before magnet but not gated - proceeding to assessment');
      console.log('MagnetWidget: isGated:', this.isGated, 'storedContactInfo:', !!this.storedContactInfo);
    }

    // Check if we need to show lead form for gate-output
    if (magnet.gatingStrategy?.type === "gate-output" && this.showLeadForm) {
      console.log('MagnetWidget: Showing gate-output lead form');
      return this.renderAssessmentLeadForm(magnet, magnetId, userId, baseUrl);
    }

    // Check if we need to show results
    if (this.showResults && this.calculatedResult) {
      console.log('MagnetWidget: Showing assessment results');
      return this.renderAssessmentResults(magnet, magnetId, userId, baseUrl);
    }

    // Default: Show assessment questions
    console.log('MagnetWidget: Showing assessment questions');
    return this.renderAssessmentQuestions(magnet, magnetId, userId, baseUrl);
  }

  renderAssessmentQuestions(magnet, magnetId, userId, baseUrl) {
    // Get questions from assessment config or direct questions
    const questions = magnet.assessmentConfig?.questions || magnet.questions || [];
    const currentQuestion = questions[this.currentQuestionIndex || 0];
    const totalQuestions = questions.length;
    
    console.log('MagnetWidget: Rendering question:', this.currentQuestionIndex || 0);
    console.log('MagnetWidget: Current question:', currentQuestion);
    console.log('MagnetWidget: Total questions:', totalQuestions);
    
    if (!currentQuestion || !currentQuestion.question) {
      return \`
        <div class="max-w-2xl mx-auto p-6 bg-white dark:bg-gray-900 rounded-lg shadow-lg text-center">
          <div class="text-6xl mb-4">⚠️</div>
          <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Question Not Found
          </h2>
          <p class="text-gray-600 dark:text-gray-300">
            The current question could not be loaded.
          </p>
        </div>
      \`;
    }
    
    const progress = ((this.currentQuestionIndex || 0) + 1) / totalQuestions * 100;
    const styling = magnet.styling || { primaryColor: "#3B82F6" };
    
    console.log('MagnetWidget: Progress calculation:');
    console.log('MagnetWidget: - Current question index:', this.currentQuestionIndex);
    console.log('MagnetWidget: - Total questions:', totalQuestions);
    console.log('MagnetWidget: - Progress:', progress.toFixed(1) + '%');
    console.log('MagnetWidget: - Styling:', styling);

    return \`
      <div class="flex justify-center items-center bg-gray-50 min-h-screen">
        <div class="flex items-center justify-center py-8">
          <div class="max-w-4xl w-full px-4">
            <div class="max-w-4xl mx-auto">
              <div class="bg-white dark:bg-gray-900 rounded-2xl shadow-lg p-8">
                <!-- Assessment Title -->
                <div class="text-center mb-6">
                  <h1 class="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                    \${magnet.title || 'Assessment'}
                  </h1>
                  \${magnet.description ? \`
                    <p class="text-sm text-gray-600 dark:text-gray-400">
                      \${magnet.description}
                    </p>
                  \` : ''}
                </div>
        
        <!-- Progress Bar - Always visible like standalone -->
        <div style="margin-bottom: 1.5rem; padding: 1rem;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
            <span style="font-size: 0.875rem; font-weight: 500; color: #374151;">
              Question \${(this.currentQuestionIndex || 0) + 1} of \${totalQuestions}
            </span>
            <span style="font-size: 0.875rem; color: #6b7280;">
              \${Math.round(progress)}%
            </span>
          </div>
          <div style="width: 100%; height: 8px; background-color: #e5e7eb; border-radius: 9999px; overflow: hidden;">
            <div 
              style="height: 100%; border-radius: 9999px; transition: width 0.3s ease; background-color: \${styling.primaryColor}; width: \${progress}%;"
            ></div>
          </div>
          
        </div>

        <!-- Question -->
        <div class="mb-8">
          <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-6 text-center">
            \${currentQuestion.question}
          </h2>
          
                  <!-- Question Status -->
        <div class="flex items-center justify-center mb-4">
          <div class="flex items-center space-x-2">
            <div class="flex items-center space-x-1">
              <div class="w-2 h-2 rounded-full \${this.answers && this.answers['question-' + (this.currentQuestionIndex || 0)] ? 'bg-green-500' : 'bg-gray-300'}"></div>
              <span class="text-xs text-gray-500">\${this.answers && this.answers['question-' + (this.currentQuestionIndex || 0)] ? 'Answered' : 'Not answered'}</span>
            </div>
          </div>
        </div>

        <div class="space-y-3">
          \${currentQuestion.options && currentQuestion.options.length > 0 ? 
            currentQuestion.options.map((option, index) => {
              const isSelected = this.answers && this.answers['question-' + (this.currentQuestionIndex || 0)] === (option.id || 'option-' + index);
              return \`
                              <button
                data-option-id="\${option.id || 'option-' + index}"
                data-question-id="question-\${this.currentQuestionIndex || 0}"
                class="assessment-option mb-2 w-full px-4 py-3 text-left border rounded-lg transition-all duration-200 \${isSelected ? 
                  'border-blue-500 bg-blue-50' : 
                  'border-gray-200 bg-white'
                }"
              >
                  <div class="flex items-center justify-between">
                    <span class="text-lg \${isSelected ? 'text-blue-900 dark:text-blue-100 font-medium border-blue-500' : 'text-gray-900 dark:text-white'}">
                      \${option.text || 'Option ' + (index + 1)}
                    </span>
                    
                  </div>
                </button>
              \`;
            }).join('') : \`
              <div class="text-center py-8 text-gray-500 dark:text-gray-400">
                <div class="text-4xl mb-2">⚠️</div>
                <p class="text-sm">No options configured for this question.</p>
              </div>
            \`
          }
        </div>
      </div>

      <!-- Navigation -->
      <div class="flex justify-between items-center">
        <button
          data-action="previous"
          \${(this.currentQuestionIndex || 0) === 0 ? 'disabled' : ''}
          class="assessment-nav-btn px-6 py-3 border border-gray-300 rounded-lg text-gray-700 bg-white hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:border-gray-300"
          data-debug-disabled="\${(this.currentQuestionIndex || 0) === 0}"
          data-debug-current-index="\${this.currentQuestionIndex || 0}"
        >
          ← Previous
        </button>
        
        <div class="text-center">
          <div class="text-sm font-medium text-gray-700">
            \${(this.currentQuestionIndex || 0) + 1} of \${totalQuestions}
          </div>
          <div class="text-xs text-gray-500">
            Progress
          </div>
        </div>
        
        <button
          data-action="next"
          \${(!this.answers || !this.answers['question-' + (this.currentQuestionIndex || 0)]) ? 'disabled' : ''}
          class="assessment-nav-btn px-6 py-3 bg-blue-600 border border-white hover:bg-blue-700 text-white font-medium rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-blue-600 disabled:border-blue-300 shadow-sm hover:shadow-md"
          data-question-id="question-\${this.currentQuestionIndex || 0}"
          data-debug-disabled="\${!this.answers || !this.answers['question-' + (this.currentQuestionIndex || 0)]}"
          data-debug-answers="\${JSON.stringify(this.answers)}"
          data-debug-current-question="question-\${this.currentQuestionIndex || 0}"
          data-debug-has-answers="\${!!this.answers}"
          data-debug-answer-for-current="\${this.answers && this.answers['question-' + (this.currentQuestionIndex || 0)]}"
        >
          \${(this.currentQuestionIndex || 0) === totalQuestions - 1 ? 'See Results' : 'Next →'}
        </button>
              </div>
        
        </div>

                
                
                
            </div>
          </div>
        </div>
      </div>
    \`;
  }

  renderAssessmentResults(magnet, magnetId, userId, baseUrl) {
    const styling = magnet.styling || {
      primaryColor: "#3B82F6",
      backgroundColor: "#FFFFFF",
      textColor: "#1F2937",
      borderRadius: 8,
      fontFamily: "Inter, sans-serif"
    };

    const config = magnet.assessmentConfig;
    const { score, correctAnswers, incorrectAnswers, passed, performance } = this.calculatedResult;
    
    const getPerformanceColor = () => {
      switch (performance) {
        case 'excellent': return 'text-green-600';
        case 'good': return 'text-blue-600';
        case 'average': return 'text-yellow-600';
        case 'below_average': return 'text-orange-600';
        case 'poor': return 'text-red-600';
        default: return 'text-red-600';
      }
    };

    const getPerformanceIcon = () => {
      switch (performance) {
        case 'excellent': return '🏆';
        case 'good': return '🎯';
        case 'average': return '📊';
        case 'below_average': return '⚠️';
        case 'poor': return '📉';
        default: return '📉';
      }
    };

    return \`
      <div class="flex justify-center items-center bg-gray-50 min-h-screen">
        <div class="flex items-center justify-center py-8">
          <div class="max-w-4xl w-full px-4">
            <div class="max-w-4xl mx-auto">
              <div class="bg-white rounded-2xl shadow-lg p-8">
                <!-- Assessment Title -->
                <div class="text-center mb-6">
                  <h1 class="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                    \${magnet.title || 'Assessment'}
                  </h1>
                </div>
                
                <!-- Progress Bar - Complete -->
                <div class="mb-6">
                  <div class="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div 
                      class="h-2 rounded-full transition-all duration-300"
                      style="width: 100%; background-color: \${styling.primaryColor}"
                    ></div>
                  </div>
                </div>
                
                <div class="text-center mb-8">
                  <div class="text-6xl mb-4">\${getPerformanceIcon()}</div>
                  <h2 class="text-3xl font-bold text-gray-900 dark:text-white mb-4">
                    Assessment Complete!
                  </h2>
                  
                  <div class="text-4xl font-bold mb-2 text-green-600">
                    \${score}%
                  </div>
                  
                  <div class="\${getPerformanceColor()} text-xl font-semibold mb-2">
                    \${performance.charAt(0).toUpperCase() + performance.slice(1).replace('_', ' ')} Performance
                  </div>
                  
                  <div class="\${passed ? 'text-green-600' : 'text-red-600'} text-lg font-medium">
                    \${passed ? '✅ PASSED' : '❌ DID NOT PASS'}
                  </div>
                  
                  <p class="text-sm text-gray-600 dark:text-gray-400 mt-2">
                    Passing Score: \${config.scoring?.passingScore || 70}%
                  </p>
                </div>

                <!-- Score Breakdown -->
                <div class="mb-8">
                  <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4 text-center">
                    Your Results Breakdown
                  </h3>
                  <div class="grid grid-cols-2 gap-4">
                    <div class="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                      <div class="text-2xl font-bold text-green-600">
                        \${correctAnswers}
                      </div>
                      <div class="text-sm text-green-600">
                        Correct Answers
                      </div>
                    </div>
                    <div class="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
                      <div class="text-2xl font-bold text-red-600">
                        \${incorrectAnswers}
                      </div>
                      <div class="text-sm text-red-600">
                        Incorrect Answers
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Detailed Results -->
                \${(config.scoring?.showCorrectAnswers || false) ? \`
                  <div class="mb-8">
                    <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4 text-center">
                      Question-by-Question Results
                    </h3>
                    <div class="space-y-3">
                      \${this.calculatedResult.answers.map((answer, index) => {
                        const question = config.questions.find(q => q.id === answer.questionId) || config.questions[index];
                        const isCorrect = answer.isCorrect;
                        
                        return \`
                          <div class="p-4 rounded-lg border \${isCorrect ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}">
                            <div class="flex items-start gap-3">
                              <div class="text-lg \${isCorrect ? 'text-green-600' : 'text-red-600'}">
                                \${isCorrect ? '✅' : '❌'}
                              </div>
                              <div class="flex-1">
                                <div class="font-medium text-gray-900 dark:text-white mb-2">
                                  Question \${index + 1}: \${question ? question.question : 'Unknown Question'}
                                </div>
                                <div class="text-sm text-gray-600 dark:text-gray-400">
                                  <div class="mb-1">
                                    <strong>Your Answer:</strong> \${answer.selectedOptionText || 'Not answered'}
                                  </div>
                                  \${!isCorrect ? \`
                                    <div class="text-green-600">
                                      <strong>Correct Answer:</strong> \${answer.correctOptionText || 'Unknown'}
                                    </div>
                                  \` : ''}
                                </div>
                              </div>
                            </div>
                          </div>
                        \`;
                      }).join('')}
                    </div>
                  </div>
                \` : ''}

                <div class="flex justify-center">
                  <button
                    data-action="restart-assessment"
                    class="restart-assessment-btn px-6 py-3 border border-gray-300 rounded-lg text-gray-700 bg-white hover:bg-gray-50 hover:border-gray-400 transition-all duration-200"
                  >
                    Take Assessment Again
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    \`;
  }

  renderQuiz(magnet, magnetId, userId, baseUrl) {
    console.log('MagnetWidget: renderQuiz called');
    console.log('MagnetWidget: Quiz state:');
    console.log('MagnetWidget: - currentQuestionIndex:', this.currentQuestionIndex);
    console.log('MagnetWidget: - showResults:', this.showResults);
    console.log('MagnetWidget: - showLeadForm:', this.showLeadForm);
    console.log('MagnetWidget: - calculatedResult:', this.calculatedResult);
    console.log('MagnetWidget: - magnet type:', magnet.type);
    console.log('MagnetWidget: - magnet name:', magnet.name);
    console.log('MagnetWidget: - has quizConfig:', !!magnet.quizConfig);
    console.log('MagnetWidget: - has questions:', !!magnet.questions);
    
    // Get questions from quiz config or direct questions
    const questions = magnet.quizConfig?.questions || magnet.questions || [];
    
    console.log('MagnetWidget: Quiz questions check:');
    console.log('MagnetWidget: - magnet.quizConfig:', magnet.quizConfig);
    console.log('MagnetWidget: - magnet.questions:', magnet.questions);
    console.log('MagnetWidget: - questions array:', questions);
    console.log('MagnetWidget: - questions length:', questions?.length);
    
    // Validate questions
    if (!questions || questions.length === 0) {
      console.log('MagnetWidget: ⚠️ No quiz questions found, showing error message');
      return \`
        <div class="max-w-2xl mx-auto p-6 bg-white dark:bg-gray-900 rounded-lg shadow-lg text-center">
          <div class="text-6xl mb-4">⚠️</div>
          <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Quiz Not Configured
          </h2>
          <p class="text-gray-600 dark:text-gray-300">
            This quiz needs to be configured with questions and options.
          </p>
          <div class="mt-4 p-4 bg-gray-100 rounded text-left text-sm">
            <p><strong>Debug Info:</strong></p>
            <p>Magnet Type: \${magnet.type}</p>
            <p>Has quizConfig: \${!!magnet.quizConfig}</p>
            <p>Has questions: \${!!magnet.questions}</p>
            <p>Questions Length: \${questions?.length || 0}</p>
          </div>
        </div>
      \`;
    }

    // Check if we need to show lead form for gate-before
    if (magnet.gatingStrategy?.type === "gate-before" && this.isGated && !this.hasUnlockedGating) {
      // If we're specifically rendering a quiz, don't redirect to gating
      if (this.isRenderingAssessment) {
        console.log('MagnetWidget: ✅ Quiz rendering in progress - bypassing gating redirect');
        console.log('MagnetWidget: isRenderingAssessment:', this.isRenderingAssessment);
      } else {
        console.log('MagnetWidget: 🚨 REDIRECTING TO GATE-BEFORE FORM!');
        console.log('MagnetWidget: isGated:', this.isGated, 'gatingStrategy:', magnet.gatingStrategy?.type);
        console.log('MagnetWidget: hasUnlockedGating:', this.hasUnlockedGating);
        console.log('MagnetWidget: This should NOT happen after gating unlock!');
        return this.renderGateBeforeForm(magnet, magnetId, userId, baseUrl);
      }
    }
    
    // If we've already unlocked gating, don't redirect back
    if (magnet.gatingStrategy?.type === "gate-before" && this.hasUnlockedGating) {
      console.log('MagnetWidget: ✅ Gating already unlocked, proceeding to quiz');
      console.log('MagnetWidget: isGated:', this.isGated, 'hasUnlockedGating:', this.hasUnlockedGating);
    }
    
    // Additional check to prevent redirecting back to gating
    if (magnet.gatingStrategy?.type === "gate-before" && !this.isGated) {
      console.log('MagnetWidget: ✅ Gate-before magnet but not gated - proceeding to quiz');
      console.log('MagnetWidget: isGated:', this.isGated, 'storedContactInfo:', !!this.storedContactInfo);
    }

    // Check if we need to show lead form for gate-output
    if (magnet.gatingStrategy?.type === "gate-output" && this.showLeadForm) {
      console.log('MagnetWidget: Showing gate-output lead form for quiz');
      return this.renderQuizLeadForm(magnet, magnetId, userId, baseUrl);
    }

    // Check if we need to show results
    if (this.showResults && this.calculatedResult) {
      console.log('MagnetWidget: Showing quiz results');
      return this.renderQuizResults(magnet, magnetId, userId, baseUrl);
    }

    // Default: Show quiz questions
    console.log('MagnetWidget: Showing quiz questions');
    return this.renderQuizQuestions(magnet, magnetId, userId, baseUrl);
  }

  renderQuizQuestions(magnet, magnetId, userId, baseUrl) {
    // Get questions from quiz config or direct questions
    const questions = magnet.quizConfig?.questions || magnet.questions || [];
    const currentQuestion = questions[this.currentQuestionIndex || 0];
    const totalQuestions = questions.length;
    
    console.log('MagnetWidget: Rendering quiz question:', this.currentQuestionIndex || 0);
    console.log('MagnetWidget: Current question:', currentQuestion);
    console.log('MagnetWidget: Total questions:', totalQuestions);
    
    if (!currentQuestion || !currentQuestion.question) {
      return \`
        <div class="max-w-2xl mx-auto p-6 bg-white dark:bg-gray-900 rounded-lg shadow-lg text-center">
          <div class="text-6xl mb-4">⚠️</div>
          <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Question Not Found
          </h2>
          <p class="text-gray-600 dark:text-gray-300">
            The current question could not be loaded.
          </p>
        </div>
      \`;
    }
    
    const progress = ((this.currentQuestionIndex || 0) + 1) / totalQuestions * 100;
    const styling = magnet.styling || { primaryColor: "#3B82F6" };
    
    console.log('MagnetWidget: Quiz progress calculation:');
    console.log('MagnetWidget: - Current question index:', this.currentQuestionIndex);
    console.log('MagnetWidget: - Total questions:', totalQuestions);
    console.log('MagnetWidget: - Progress:', progress.toFixed(1) + '%');
    console.log('MagnetWidget: - Styling:', styling);

    return \`
      <div class="flex justify-center items-center bg-gray-50 min-h-screen">
        <div class="flex items-center justify-center py-8">
          <div class="max-w-4xl w-full px-4">
            <div class="max-w-4xl mx-auto">
              <div class="bg-white dark:bg-gray-900 rounded-2xl shadow-lg p-8">
                <!-- Quiz Title -->
                <div class="text-center mb-6">
                  <h1 class="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                    \${magnet.title || 'Quiz'}
                  </h1>
                  \${magnet.description ? \`
                    <p class="text-sm text-gray-600 dark:text-gray-400">
                      \${magnet.description}
                    </p>
                  \` : ''}
                </div>
        
                <!-- Progress Bar - Always visible like standalone -->
                <div style="margin-bottom: 1.5rem; padding: 1rem;">
                  <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                    <span style="font-size: 0.875rem; font-weight: 500; color: #374151;">
                      Question \${(this.currentQuestionIndex || 0) + 1} of \${totalQuestions}
                    </span>
                    <span style="font-size: 0.875rem; color: #6b7280;">
                      \${Math.round(progress)}%
                    </span>
                  </div>
                  <div style="width: 100%; height: 8px; background-color: #e5e7eb; border-radius: 9999px; overflow: hidden;">
                    <div 
                      style="height: 100%; border-radius: 9999px; transition: width 0.3s ease; background-color: \${styling.primaryColor}; width: \${progress}%;"
                    ></div>
                  </div>
                </div>

                <!-- Question -->
                <div class="mb-8">
                  <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-6 text-center">
                    \${currentQuestion.question}
                  </h2>
                  
                  <!-- Question Status -->
                  <div class="flex items-center justify-center mb-4">
                    <div class="flex items-center space-x-2">
                      <div class="flex items-center space-x-1">
                        <div class="w-2 h-2 rounded-full \${this.answers && this.answers['question-' + (this.currentQuestionIndex || 0)] ? 'bg-green-500' : 'bg-gray-300'}"></div>
                        <span class="text-xs text-gray-500">\${this.answers && this.answers['question-' + (this.currentQuestionIndex || 0)] ? 'Answered' : 'Not answered'}</span>
                      </div>
                    </div>
                  </div>

                  <div class="space-y-3">
                    \${currentQuestion.options && currentQuestion.options.length > 0 ? 
                      currentQuestion.options.map((option, index) => {
                        const isSelected = this.answers && this.answers['question-' + (this.currentQuestionIndex || 0)] === (option.id || 'option-' + index);
                        return \`
                          <button
                            data-option-id="\${option.id || 'option-' + index}"
                            data-question-id="question-\${this.currentQuestionIndex || 0}"
                            class="quiz-option mb-2 w-full px-4 py-3 text-left border rounded-lg transition-all duration-200 \${isSelected ? 
                              'border-blue-500 bg-blue-50' : 
                              'border-gray-200 bg-white hover:border-gray-300'
                            }"
                          >
                            <div class="flex items-center justify-between">
                              <span class="text-lg \${isSelected ? 'text-blue-900 dark:text-blue-100 font-medium' : 'text-gray-900 dark:text-white'}">
                                \${option.text || 'Option ' + (index + 1)}
                              </span>
                            </div>
                          </button>
                        \`;
                      }).join('') : \`
                        <div class="text-center py-8 text-gray-500 dark:text-gray-400">
                          <div class="text-4xl mb-2">⚠️</div>
                          <p class="text-sm">No options configured for this question.</p>
                        </div>
                      \`
                    }
                  </div>
                </div>

                <!-- Navigation Buttons -->
                <div class="flex justify-between items-center pt-6 border-t border-gray-200">
                  <button
                    data-action="previous-question"
                    class="quiz-nav-btn px-6 py-3 border border-gray-300 rounded-lg text-gray-700 bg-white hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 \${(this.currentQuestionIndex || 0) === 0 ? 'opacity-50 cursor-not-allowed' : ''}"
                    \${(this.currentQuestionIndex || 0) === 0 ? 'disabled' : ''}
                  >
                    ← Previous
                  </button>
                  
                  <div class="flex items-center space-x-2">
                    <span class="text-sm text-gray-500">
                      \${(this.currentQuestionIndex || 0) + 1} of \${totalQuestions}
                    </span>
                  </div>
                  
                  <button
                    data-action="next-question"
                    class="quiz-nav-btn px-6 py-3 bg-blue-600 border border-blue-500 hover:bg-blue-700 text-white font-medium rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-blue-600 disabled:border-blue-300 shadow-sm hover:shadow-md \${!this.answers || !this.answers['question-' + (this.currentQuestionIndex || 0)] ? 'opacity-50 cursor-not-allowed' : ''}"
                    \${!this.answers || !this.answers['question-' + (this.currentQuestionIndex || 0)] ? 'disabled' : ''}
                  >
                    \${(this.currentQuestionIndex || 0) === totalQuestions - 1 ? 'See Results' : 'Next →'}
                  </button>
                </div>


              </div>
            </div>
          </div>
        </div>
      </div>
    \`;
  }

  renderQuizResults(magnet, magnetId, userId, baseUrl) {
    if (!this.calculatedResult) {
      return \`
        <div class="max-w-2xl mx-auto p-6 bg-white dark:bg-gray-900 rounded-lg shadow-lg text-center">
          <div class="text-6xl mb-4">⚠️</div>
          <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Results Not Available
          </h2>
          <p class="text-gray-600 dark:text-gray-300">
            Quiz results could not be calculated.
          </p>
        </div>
      \`;
    }

    const config = magnet.quizConfig || magnet;
    const styling = magnet.styling || { primaryColor: "#3B82F6" };
    
    // Always try to get results - either from winning result or fallback
    const winningResult = this.calculatedResult.winningResult;
    const resultScores = this.calculatedResult.resultScores || {};
    const configResults = config.results || [];

    console.log('MagnetWidget: Rendering quiz results');
    console.log('MagnetWidget: Winning result:', winningResult);
    console.log('MagnetWidget: All result scores:', resultScores);
    console.log('MagnetWidget: Config results:', configResults);
    
    // If no winning result but we have config results, create a fallback
    let displayResult = winningResult;
    if (!displayResult && configResults.length > 0) {
      // Find the result with highest score
      const highestScore = Math.max(...Object.values(resultScores));
      displayResult = configResults.find(result => resultScores[result.id] === highestScore) || configResults[0];
      console.log('MagnetWidget: Using fallback result:', displayResult);
    }
    
    // If still no result, create a basic one
    if (!displayResult) {
      displayResult = {
        name: 'Quiz Master',
        description: 'Congratulations! You have completed the quiz successfully.',
        nextSteps: 'Explore our tools and resources to continue your journey.',
        color: styling.primaryColor
      };
      console.log('MagnetWidget: Using basic result:', displayResult);
    }
    
    return \`
      <div class="max-w-4xl mx-auto p-6 bg-white dark:bg-gray-900 rounded-lg shadow-lg">
        <!-- Quiz Title -->
        <div class="text-center mb-8">
          <h1 class="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            \${magnet.title || 'Quiz'}
          </h1>
          \${magnet.description ? \`
            <p class="text-sm text-gray-600 dark:text-gray-400">
              \${magnet.description}
            </p>
          \` : ''}
        </div>
        
        <!-- Progress Bar - Final Step -->
        <div class="mb-6">
          <div class="flex justify-between items-center mb-2">             
            <span class="text-sm text-gray-500 dark:text-gray-400">
              100%
            </span>
          </div>
          <div class="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div 
              class="h-2 rounded-full transition-all duration-300"
              style="width: 100%; background-color: \${styling.primaryColor}"
            ></div>
          </div>
        </div>

        <!-- Results Container -->
        <div class="quiz-results-container">
          <!-- Personality Result (like standalone quiz) -->
          <div class="personality-result text-center mb-8">
            <div class="personality-icon w-24 h-24 mx-auto mb-4 rounded-full flex items-center justify-center text-3xl font-bold text-white"
                 style="background-color: \${displayResult.color || styling.primaryColor}">
              \${displayResult.name.charAt(0)}
            </div>
            <h2 class="personality-title text-2xl font-bold text-gray-900 dark:text-white mb-4">
              You are a \${displayResult.name}!
            </h2>
            <p class="personality-description text-lg text-gray-600 dark:text-gray-300 mb-6">
              \${displayResult.description}
            </p>
          </div>

          <!-- Results Breakdown (ALWAYS show results) -->
          <div class="category-breakdown mb-8">
            <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4 text-center">
              Your Results Breakdown
            </h3>
            <div class="space-y-3">
              \${configResults.length > 0 ? 
                // Show config results if available
                configResults.map((result) => \`
                  <div class="category-item flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div class="flex items-center gap-3">
                      <div class="category-color w-4 h-4 rounded-full" style="background-color: \${result.color || '#6B7280'}"></div>
                      <span class="category-name font-medium text-gray-900 dark:text-white">
                        \${result.name}
                      </span>
                    </div>
                    <span class="category-score text-lg font-bold text-gray-900 dark:text-white">
                      \${resultScores[result.id] || 0} pts
                    </span>
                  </div>
                \`).join('') :
                // Show default categories if no config results
                Object.entries(resultScores).map(([category, score]) => \`
                  <div class="category-item flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div class="flex items-center gap-3">
                      <div class="category-color w-4 h-4 rounded-full" style="background-color: \${styling.primaryColor}"></div>
                      <span class="category-name font-medium text-gray-900 dark:text-white">
                        \${category}
                      </span>
                    </div>
                    <span class="category-score text-lg font-bold text-gray-900 dark:text-white">
                      \${score} pts
                    </span>
                  </div>
                \`).join('')
              }
            </div>
          </div>

          <!-- Next Steps (like standalone quiz) -->
          <div class="next-steps bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6 mb-6">
            <h3 class="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-3">
              Next Steps
            </h3>
            <p class="text-blue-800 dark:text-blue-200">
              \${displayResult.nextSteps}
            </p>
          </div>

          <!-- Take Quiz Again Button (like standalone quiz) -->
          <div class="flex justify-center">
            <button class="quiz-restart-btn px-6 py-3 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
              Take Quiz Again
            </button>
          </div>
        </div>
      </div>
    \`;
  }

  calculateQuizResults(config) {
    if (!config.questions || !this.answers) {
      console.log('MagnetWidget: No questions or answers found for quiz results');
      return;
    }

    console.log('MagnetWidget: Quiz config structure:');
    console.log('MagnetWidget: - Config:', config);
    console.log('MagnetWidget: - Questions:', config.questions);
    console.log('MagnetWidget: - Results:', config.results);
    console.log('MagnetWidget: - First question options:', config.questions[0]?.options);
    console.log('MagnetWidget: - First option scores:', config.questions[0]?.options[0]?.scores);
    
    console.log('MagnetWidget: Current answers state:');
    console.log('MagnetWidget: - this.answers:', this.answers);
    console.log('MagnetWidget: - Object.keys(this.answers):', Object.keys(this.answers));
    console.log('MagnetWidget: - Object.values(this.answers):', Object.values(this.answers));

    const totalQuestions = config.questions.length;
    let correctAnswers = 0;
    let incorrectAnswers = 0;
    
    // Initialize scores for all results (like standalone quiz)
    const resultScores = {};
    if (config.results && config.results.length > 0) {
      config.results.forEach(result => {
        resultScores[result.id] = 0;
      });
      console.log('MagnetWidget: Initialized result scores for config results:', resultScores);
    } else {
      // If no config results, create default categories for scoring
      resultScores['General Knowledge'] = 0;
      resultScores['Problem Solving'] = 0;
      resultScores['Critical Thinking'] = 0;
      console.log('MagnetWidget: No config results found, using default categories:', resultScores);
    }
    
    console.log('MagnetWidget: Final result scores structure:', resultScores);
    
    // Calculate scores based on answers (like standalone quiz logic)
    const quizAnswers = Object.entries(this.answers).map(([questionKey, optionId]) => {
      console.log('MagnetWidget: Processing answer key:', questionKey, 'optionId:', optionId);
      
      // Extract question index from the key (e.g., 'question-0' -> 0)
      const questionIndex = parseInt(questionKey.replace('question-', ''));
      const question = config.questions[questionIndex];
      
      if (!question) {
        console.log('MagnetWidget: Question not found for index:', questionIndex);
        return null;
      }
      
      console.log('MagnetWidget: Found question:', question.question);
      
      const selectedOption = question.options.find(opt => opt.id === optionId);
      if (!selectedOption) {
        console.log('MagnetWidget: Selected option not found for ID:', optionId);
        return null;
      }
      
      console.log('MagnetWidget: Processing answer for question:', question.question);
      console.log('MagnetWidget: Selected option:', selectedOption.text);
      console.log('MagnetWidget: Option scores:', selectedOption.scores);
      
      // Add scores to results (like standalone quiz)
      if (selectedOption.scores && config.results && config.results.length > 0) {
        // Use predefined scores from quiz config
        Object.entries(selectedOption.scores).forEach(([resultId, score]) => {
          if (resultScores.hasOwnProperty(resultId)) {
            resultScores[resultId] = (resultScores[resultId] || 0) + score;
            console.log('MagnetWidget: Added', score, 'points to result', resultId, 'Total:', resultScores[resultId]);
          }
        });
      } else {
        // No predefined scores - distribute points based on question index
        const categories = Object.keys(resultScores);
        const categoryIndex = questionIndex % categories.length;
        const category = categories[categoryIndex];
        const pointsToAdd = 1;
        
        resultScores[category] = (resultScores[category] || 0) + pointsToAdd;
        console.log('MagnetWidget: No predefined scores, added', pointsToAdd, 'point to category', category, 'for question', questionIndex, 'Total:', resultScores[category]);
      }
      
      // Check if answer is correct (for basic scoring)
      const isCorrect = selectedOption.isCorrect || false;
      if (isCorrect) {
        correctAnswers++;
      } else {
        incorrectAnswers++;
      }
      
      return {
        questionId: questionKey,
        questionIndex: questionIndex,
        optionId: optionId,
        isCorrect,
        selectedOption: selectedOption
      };
    }).filter(answer => answer !== null);
    
    const score = Math.round((correctAnswers / totalQuestions) * 100);
    const passed = score >= (config.scoring?.passingScore || 70);
    
    // Determine performance level
    let performance = 'excellent';
    if (score >= 90) performance = 'excellent';
    else if (score >= 80) performance = 'good';
    else if (score >= 70) performance = 'average';
    else if (score >= 60) performance = 'below_average';
    else performance = 'poor';
    
    // Find the highest scoring result (like standalone quiz)
    let winningResult = null;
    if (config.results && Object.keys(resultScores).length > 0) {
      const highestScore = Math.max(...Object.values(resultScores));
      winningResult = config.results.find(result => resultScores[result.id] === highestScore);
      console.log('MagnetWidget: Highest score:', highestScore, 'Winning result:', winningResult);
    }
    
    this.calculatedResult = {
      answers: quizAnswers,
      totalQuestions,
      correctAnswers,
      incorrectAnswers,
      score,
      passed,
      performance,
      resultScores,        // All result scores (like standalone)
      winningResult        // The winning result (like standalone)
    };
    
    // Check if we need to show lead form for gate-output
    if (this.magnet.gatingStrategy?.type === "gate-output") {
      this.showLeadForm = true;
      this.showResults = false;
      console.log('MagnetWidget: Showing lead form for gate-output quiz');
    } else {
      this.showResults = true;
      this.showLeadForm = false;
      console.log('MagnetWidget: Showing quiz results directly');
    }
    
    console.log('MagnetWidget: Quiz state after calculation:');
    console.log('MagnetWidget: - showResults:', this.showResults);
    console.log('MagnetWidget: - showLeadForm:', this.showLeadForm);
    console.log('MagnetWidget: - calculatedResult:', this.calculatedResult);
    console.log('MagnetWidget: - Result scores:', resultScores);
    console.log('MagnetWidget: - Winning result:', winningResult);
    
    // Re-render to show results or lead form
    console.log('MagnetWidget: Re-rendering quiz with results');
    this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderQuiz(this.magnet, this.magnetId, this.userId, this.baseUrl);
    this.addQuizEventListeners(this.magnet, this.magnetId, this.userId, this.baseUrl);
    console.log('MagnetWidget: Quiz re-rendered with results');
  }

  getDefaultCategory(questionIndex, totalQuestions) {
    // Distribute questions across default categories evenly
    const categories = ['Productivity Tools', 'Creative Tools', 'Communication Tools'];
    
    // Calculate how many questions should go to each category
    const questionsPerCategory = Math.ceil(totalQuestions / categories.length);
    
    // Determine which category this question belongs to
    const categoryIndex = Math.floor(questionIndex / questionsPerCategory);
    
    // Ensure we don't go beyond available categories
    const finalCategoryIndex = Math.min(categoryIndex, categories.length - 1);
    
    console.log('MagnetWidget: Question', questionIndex, 'of', totalQuestions, '-> Category:', categories[finalCategoryIndex], '(index:', finalCategoryIndex, ')');
    
    return categories[finalCategoryIndex];
  }




  getCategoryColor(category) {
    // Define colors for different categories
    const categoryColors = {
      'Productivity Tools': '#3b82f6', // Blue
      'Creative Tools': '#ec4899',     // Pink
      'Communication Tools': '#f97316', // Orange
      'General': '#6b7280'             // Gray
    };
    
    return categoryColors[category] || '#6b7280';
  }

  // Helper method to create sample quiz data with category weights (for testing)
  createSampleQuizData() {
    return {
      questions: [
        {
          id: 'q1',
          question: 'What type of work do you do most often?',
          options: [
            {
              id: 'q1_a1',
              text: 'Data analysis and reporting',
              categoryWeights: {
                'Productivity Tools': 2,
                'Creative Tools': 0,
                'Communication Tools': 1
              }
            },
            {
              id: 'q1_a2',
              text: 'Design and creative work',
              categoryWeights: {
                'Productivity Tools': 0,
                'Creative Tools': 3,
                'Communication Tools': 1
              }
            },
            {
              id: 'q1_a3',
              text: 'Team collaboration and meetings',
              categoryWeights: {
                'Productivity Tools': 1,
                'Creative Tools': 0,
                'Communication Tools': 3
              }
            }     
          ]
        },
        {
          id: 'q2',
          question: 'What frustrates you most about your current tools?',
          options: [
            {
              id: 'q2_a1',
              text: 'They slow down my workflow',
              categoryWeights: {
                'Productivity Tools': 3,
                'Creative Tools': 1,
                'Communication Tools': 0
              }
            },
            {
              id: 'q2_a2',
              text: 'They limit my creative expression',
              categoryWeights: {
                'Productivity Tools': 0,
                'Creative Tools': 3,
                'Communication Tools': 1
              }
            },
            {
              id: 'q2_a3',
              text: 'They make team communication difficult',
              categoryWeights: {
                'Productivity Tools': 1,
                'Creative Tools': 0,
                'Communication Tools': 3
              }
            }
          ]
        }
      ]
    };
  }

  // Fallback method for basic quiz results when no winning result is found
  renderBasicQuizResults(magnet, magnetId, userId, baseUrl) {
    const styling = magnet.styling || { primaryColor: "#3B82F6" };
    const config = magnet.quizConfig || magnet;
    
    // Calculate basic scores using the new method
    this.calculateQuizResults(config);
    const categoryScores = this.calculatedResult?.resultScores || {};
    
    // Create a simple fallback personality result
    const personalityResult = {
      letter: 'Q',
      title: 'Quiz Complete!',
      description: 'You have completed the quiz successfully.',
      nextSteps: 'Explore our tools and resources to continue your journey.'
    };
    
    return \`
      <div class="max-w-4xl mx-auto p-6 bg-white dark:bg-gray-900 rounded-lg shadow-lg">
        <!-- Quiz Title -->
        <div class="text-center mb-8">
          <h1 class="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            \${magnet.title || 'Quiz'}
          </h1>
          \${magnet.description ? \`
            <p class="text-sm text-gray-600 dark:text-gray-400">
              \${magnet.description}
            </p>
          \` : ''}
        </div>
        
        <!-- Progress Bar - Final Step -->
        <div class="mb-6">
          <div class="flex justify-between items-center mb-2">             
            <span class="text-sm text-gray-500 dark:text-gray-400">
              100%
            </span>
          </div>
          <div class="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div 
              class="h-2 rounded-full transition-all duration-300"
              style="width: 100%; background-color: \${styling.primaryColor}"
            ></div>
          </div>
        </div>

        <!-- Results Container -->
        <div class="quiz-results-container">
          <!-- Personality Result -->
          <div class="personality-result text-center mb-8">
            <div class="personality-icon w-24 h-24 mx-auto mb-4 rounded-full flex items-center justify-center text-3xl font-bold text-white"
                 style="background-color: \${styling.primaryColor}">
              \${personalityResult.letter}
            </div>
            <h2 class="personality-title text-2xl font-bold text-gray-900 dark:text-white mb-4">
              \${personalityResult.title}
            </h2>
            <p class="personality-description text-lg text-gray-600 dark:text-gray-300 mb-6">
              \${personalityResult.description}
            </p>
          </div>

          <!-- Category Results Breakdown -->
          <div class="category-breakdown mb-8">
            <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4 text-center">
              Your Results Breakdown
            </h3>
            <div class="space-y-3">
              \${Object.entries(categoryScores).map(([category, score]) => {
                const categoryColor = this.getCategoryColor(category);
                return \`
                  <div class="category-item flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div class="flex items-center gap-3">
                      <div class="category-color w-4 h-4 rounded-full" style="background-color: \${categoryColor}"></div>
                      <span class="category-name font-medium text-gray-900 dark:text-white">
                        \${category}
                      </span>
                    </div>
                    <span class="category-score text-lg font-bold text-gray-900 dark:text-white">
                      \${score} pts
                    </span>
                  </div>
                \`;
              }).join('')}
            </div>
          </div>

          <!-- Next Steps -->
          <div class="next-steps bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6 mb-6">
            <h3 class="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-3">
              Next Steps
            </h3>
            <p class="text-blue-800 dark:text-blue-200">
              \${personalityResult.nextSteps}
            </p>
          </div>

          <!-- Take Quiz Again Button -->
          <div class="flex justify-center">
            <button class="quiz-restart-btn px-6 py-3 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
              Take Quiz Again
            </button>
          </div>
        </div>
      </div>
    \`;
  }

  renderQuizLeadForm(magnet, magnetId, userId, baseUrl) {
    const styling = magnet.styling || {
      primaryColor: "#3B82F6",
      backgroundColor: "#FFFFFF",
      textColor: "#1F2937",
      borderRadius: 8,
      fontFamily: "Inter, sans-serif"
    };

    const selectedForm = magnet.leadForms?.find(form => form.id === magnet.gatingStrategy?.leadFormId);
    
    if (!selectedForm) {
      return \`
        <div class="max-w-2xl mx-auto p-6 bg-white dark:bg-gray-900 rounded-lg shadow-lg">
          <div class="text-center">
            <div class="text-6xl mb-4">⚠️</div>
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Lead Capture Form Not Configured
            </h2>
            <p class="text-gray-600 dark:text-gray-300">
              Please contact the administrator to set up the lead capture form.
            </p>
          </div>
        </div>
      \`;
    }
    
    return \`
      <div class="flex justify-center items-center bg-gray-50 min-h-screen">
        <div class="flex items-center justify-center py-8">
          <div class="max-w-4xl w-full px-4">
            <div class="max-w-4xl mx-auto">
              <div class="bg-white dark:bg-gray-900 rounded-2xl shadow-lg p-8">
                <!-- Quiz Title -->
                <div class="text-center mb-6">
                  <h1 class="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                    \${magnet.title || 'Quiz'}
                  </h1>
                  \${magnet.description ? \`
                    <p class="text-sm text-gray-600 dark:text-gray-400">
                      \${magnet.description}
                    </p>
                  \` : ''}
                </div>
                
                <!-- Progress Bar - Final Step -->
                <div class="mb-6">
                  <div class="flex justify-between items-center mb-2">             
                    <span class="text-sm text-gray-500 dark:text-gray-400">
                      100%
                    </span>
                  </div>
                  <div class="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div 
                      class="h-2 rounded-full transition-all duration-300"
                      style="width: 100%; background-color: \${styling.primaryColor}"
                    ></div>
                  </div>
                </div>
                
                <div class="text-center mb-6">
                  <div class="text-6xl mb-4">🔒</div>
                  <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                    Unlock Your Quiz Results
                  </h2>
                  <p class="text-gray-600 dark:text-gray-300 mb-6">
                    Enter your information to see your performance results
                  </p>
                </div>
                
                <form class="quiz-lead-form space-y-4">
                  \${selectedForm.fields.map((field) => \`
                    <div>
                      <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        \${field.label}
                        \${field.required ? '<span class="text-red-500 ml-1">*</span>' : ''}
                      </label>
                      <input
                        type="\${field.type === 'email' ? 'email' : 'text'}"
                        name="\${field.id}"
                        class="w-full px-4 py-3 border border-gray-200 bg-white hover:border-gray-300 rounded-lg transition-all duration-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="\${field.placeholder}"
                        required="\${field.required}"
                      />
                    </div>
                  \`).join('')}
                  
                  <div class="flex gap-3 pt-6 border-t border-gray-200 justify-between">
                    <button
                      type="button"
                      data-action="back-to-quiz"
                      class="back-to-quiz-btn px-6 py-3 border border-gray-300 rounded-lg text-gray-700 bg-white hover:bg-gray-50 hover:border-gray-400 transition-all duration-200"
                    >
                      ← Back to Quiz
                    </button>
                    
                    <button
                      type="submit"
                      class="submit-quiz-lead-btn px-6 py-3 bg-blue-600 border border-blue-500 hover:bg-blue-700 text-white font-medium rounded-lg transition-all duration-200 shadow-sm hover:shadow-md"
                    >
                      🔓 Unlock Results
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    \`;
  }

  renderAssessmentLeadForm(magnet, magnetId, userId, baseUrl) {
    const styling = magnet.styling || {
      primaryColor: "#3B82F6",
      backgroundColor: "#FFFFFF",
      textColor: "#1F2937",
      borderRadius: 8,
      fontFamily: "Inter, sans-serif"
    };

    const selectedForm = magnet.leadForms?.find(form => form.id === magnet.gatingStrategy?.leadFormId);
    
    if (!selectedForm) {
      return \`
        <div class="max-w-2xl mx-auto p-6 bg-white dark:bg-gray-900 rounded-lg shadow-lg">
          <div class="text-center">
            <div class="text-6xl mb-4">⚠️</div>
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Lead Capture Form Not Configured
            </h2>
            <p class="text-gray-600 dark:text-gray-300">
              Please contact the administrator to set up the lead capture form.
            </p>
          </div>
        </div>
      \`;
    }
    
    return \`
      <div class="flex justify-center items-center bg-gray-50 min-h-screen">
        <div class="flex items-center justify-center py-8">
          <div class="max-w-4xl w-full px-4">
            <div class="max-w-4xl mx-auto">
              <div class="bg-white dark:bg-gray-900 rounded-2xl shadow-lg p-8">
              <!-- Assessment Title -->
              <div class="text-center mb-6">
                <h1 class="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                  \${magnet.title || 'Assessment'}
                </h1>
                \${magnet.description ? \`
                  <p class="text-sm text-gray-600 dark:text-gray-400">
                    \${magnet.description}
                  </p>
                \` : ''}
              </div>
              
              <!-- Progress Bar - Final Step -->
              <div class="mb-6">
                <div class="flex justify-between items-center mb-2">             
                  <span class="text-sm text-gray-500 dark:text-gray-400">
                    100%
                  </span>
                </div>
                <div class="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div 
                    class="h-2 rounded-full transition-all duration-300"
                    style="width: 100%; background-color: \${magnet.styling?.primaryColor || '#3B82F6'}"
                  ></div>
                </div>
              </div>
              
              <div class="text-center mb-6">
                <div class="text-6xl mb-4">🔒</div>
                <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                  Unlock Your Assessment Results
                </h2>
                <p class="text-gray-600 dark:text-gray-300 mb-6">
                  Enter your information to see your performance results
                </p>
              </div>
              
              <form class="assessment-lead-form space-y-4">
                \${selectedForm.fields.map((field) => \`
                  <div>
                    <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      \${field.label}
                      \${field.required ? '<span class="text-red-500 ml-1">*</span>' : ''}
                    </label>
                                          <input
                        type="\${field.type === 'email' ? 'email' : 'text'}"
                        name="\${field.id}"
                        class="w-full px-4 py-3 border border-gray-200 bg-white hover:border-gray-300 rounded-lg transition-all duration-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="\${field.placeholder}"
                        required="\${field.required}"
                      />
                  </div>
                \`).join('')}
                
                                  <div class="flex gap-3 pt-6 border-t border-gray-200 justify-between">
                    <button
                      type="button"
                      data-action="back-to-assessment"
                      class="back-to-assessment-btn flex-1 px-6 py-3 border border-gray-300 rounded-lg text-gray-700 bg-white hover:bg-gray-50 hover:border-gray-400 transition-all duration-200"
                    >
                      Back to Assessment
                    </button>
                    <button
                      type="submit"
                      class="flex-1 px-6 py-3 border border-white bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-all duration-200 shadow-sm hover:shadow-md"
                    >
                      🔓 See Results
                    </button>
                  </div>
                              </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    \`;
  }

  clearExistingEventListeners() {
    console.log('MagnetWidget: Clearing existing event listeners to prevent conflicts');
    
    // Remove any existing lead form event listeners
    const leadForm = this.shadowRoot.querySelector('#lead-form');
    if (leadForm) {
      console.log('MagnetWidget: Removing existing lead form event listeners');
      // Clone and replace the form to remove all event listeners
      const newLeadForm = leadForm.cloneNode(true);
      leadForm.parentNode.replaceChild(newLeadForm, leadForm);
    }
    
    // Remove any existing assessment form event listeners
    const assessmentLeadForm = this.shadowRoot.querySelector('.assessment-lead-form');
    if (assessmentLeadForm) {
      console.log('MagnetWidget: Removing existing assessment lead form event listeners');
      // Clone and replace the form to remove all event listeners
      const newAssessmentLeadForm = assessmentLeadForm.cloneNode(true);
      assessmentLeadForm.parentNode.replaceChild(newAssessmentLeadForm, assessmentLeadForm);
    }
    
    // Clear any stored event handler references
    if (this.handleMagnetContinue) {
      this.shadowRoot.removeEventListener('magnet-continue', this.handleMagnetContinue);
      this.handleMagnetContinue = null;
    }
    
    console.log('MagnetWidget: Event listeners cleared');
  }

  addAssessmentEventListeners(magnet, magnetId, userId, baseUrl) {
    // Store magnet reference for assessment methods
    this.magnet = magnet;
    this.magnetId = magnetId;
    this.userId = userId;
    this.baseUrl = baseUrl;
    
    // Initialize assessment state if not already set
    if (this.currentQuestionIndex === undefined) {
      this.currentQuestionIndex = 0;
    }
    if (!this.answers) {
      this.answers = {};
    }
    if (this.showResults === undefined) {
      this.showResults = false;
    }
    if (this.showLeadForm === undefined) {
      this.showLeadForm = false;
    }
    if (!this.calculatedResult) {
      this.calculatedResult = null;
    }
    
    console.log('MagnetWidget: Setting up assessment event listeners');
    console.log('MagnetWidget: Current question index:', this.currentQuestionIndex);
    console.log('MagnetWidget: Current answers:', this.answers);
    console.log('MagnetWidget: Assessment state after initialization:');
    console.log('MagnetWidget: - isGated:', this.isGated);
    console.log('MagnetWidget: - showLeadForm:', this.showLeadForm);
    console.log('MagnetWidget: - showResults:', this.showResults);
    console.log('MagnetWidget: - currentQuestionIndex:', this.currentQuestionIndex);
    
    // Clear any existing event listeners to prevent conflicts
    this.clearExistingEventListeners();
    
    // Add event listeners for assessment options
    setTimeout(() => {
      this.addAssessmentOptionListeners();
      this.addAssessmentNavigationListeners();
      this.addDebugTestButtonListeners();
      this.addAssessmentFormListeners();
    }, 100);
  }

  addAssessmentOptionListeners() {
    // Add event listeners for answer option buttons
    const optionButtons = this.shadowRoot.querySelectorAll('.assessment-option');
    optionButtons.forEach(button => {
      button.addEventListener('click', (e) => {
        const optionId = e.target.dataset.optionId;
        const questionId = e.target.dataset.questionId;
        console.log('MagnetWidget: Option clicked:', optionId, 'for question:', questionId);
        this.selectAssessmentAnswer(optionId, questionId);
      });
    });
  }

  addQuizEventListeners(magnet, magnetId, userId, baseUrl) {
    console.log('MagnetWidget: addQuizEventListeners called');
    
    // Store magnet reference for quiz methods
    this.magnet = magnet;
    this.magnetId = magnetId;
    this.userId = userId;
    this.baseUrl = baseUrl;
    
    // Initialize quiz state if not already set
    if (this.currentQuestionIndex === undefined) {
      this.currentQuestionIndex = 0;
    }
    if (!this.answers) {
      this.answers = {};
    }
    if (this.showResults === undefined) {
      this.showResults = false;
    }
    if (this.showLeadForm === undefined) {
      this.showLeadForm = false;
    }
    if (!this.calculatedResult) {
      this.calculatedResult = null;
    }
    
    console.log('MagnetWidget: Setting up quiz event listeners');
    console.log('MagnetWidget: Current question index:', this.currentQuestionIndex);
    console.log('MagnetWidget: Current answers:', this.answers);
    console.log('MagnetWidget: Quiz state after initialization:');
    console.log('MagnetWidget: - isGated:', this.isGated);
    console.log('MagnetWidget: - showLeadForm:', this.showLeadForm);
    console.log('MagnetWidget: - showResults:', this.showResults);
    console.log('MagnetWidget: - currentQuestionIndex:', this.currentQuestionIndex);
    
    // Clear any existing event listeners to prevent conflicts
    this.clearExistingEventListeners();
    
    // Add event listeners for quiz options
    setTimeout(() => {
      this.addQuizOptionListeners();
      this.addQuizNavigationListeners();
      this.addQuizFormListeners();
      
      // Add restart button listener if showing results
      if (this.showResults) {
        this.addQuizRestartListener();
      }
      
      // Make debug method accessible from DOM
      const container = this.shadowRoot.querySelector('.magnet-container');
      if (container) {
        container.__widget = this;
      }
    }, 100);
  }

  addQuizOptionListeners() {
    // Add event listeners for quiz answer option buttons
    const optionButtons = this.shadowRoot.querySelectorAll('.quiz-option');
    optionButtons.forEach(button => {
      button.addEventListener('click', (e) => {
        const optionId = e.target.dataset.optionId;
        const questionId = e.target.dataset.questionId;
        console.log('MagnetWidget: Quiz option clicked:', optionId, 'for question:', questionId);
        this.selectQuizAnswer(optionId, questionId);
      });
    });
  }

  addQuizNavigationListeners() {
    // Add event listeners for quiz navigation buttons
    const navButtons = this.shadowRoot.querySelectorAll('.quiz-nav-btn');
    console.log('MagnetWidget: Found quiz navigation buttons:', navButtons.length);
    
    if (navButtons.length === 0) {
      console.error('MagnetWidget: No quiz navigation buttons found!');
      return;
    }
    
    navButtons.forEach((button, index) => {
      const action = button.dataset.action;
      console.log('MagnetWidget: Setting up quiz navigation button', index, 'action:', action);
      console.log('MagnetWidget: Button element:', button);
      console.log('MagnetWidget: Button dataset:', button.dataset);
      console.log('MagnetWidget: Button disabled state:', button.disabled);
      
      // Remove any existing event listeners to prevent duplicates
      button.removeEventListener('click', button._clickHandler);
      
      // Create a new click handler and store it on the button
      button._clickHandler = (e) => {
        console.log('MagnetWidget: Quiz navigation button clicked!');
        const action = e.target.dataset.action;
        console.log('MagnetWidget: Quiz navigation clicked:', action);
        console.log('MagnetWidget: Current question index:', this.currentQuestionIndex);
        console.log('MagnetWidget: Current answers:', this.answers);
        
        if (action === 'previous-question') {
          this.goToPreviousQuizQuestion();
        } else if (action === 'next-question') {
          this.goToNextQuizQuestion();
        }
      };
      
      // Add the new event listener
      button.addEventListener('click', button._clickHandler);
    });
  }

  addAssessmentNavigationListeners() {
    // Add event listeners for navigation buttons
    const navButtons = this.shadowRoot.querySelectorAll('.assessment-nav-btn');
    console.log('MagnetWidget: Found navigation buttons:', navButtons.length);
    
    if (navButtons.length === 0) {
      console.error('MagnetWidget: No navigation buttons found!');
      return;
    }
    
    navButtons.forEach((button, index) => {
      const action = button.dataset.action;
      const questionId = button.dataset.questionId;
      console.log('MagnetWidget: Setting up navigation button', index, 'action:', action, 'questionId:', questionId);
      console.log('MagnetWidget: Button element:', button);
      console.log('MagnetWidget: Button dataset:', button.dataset);
      console.log('MagnetWidget: Button disabled state:', button.disabled);
      
      // Remove any existing event listeners to prevent duplicates
      button.removeEventListener('click', button._clickHandler);
      
      // Create a new click handler and store it on the button
      button._clickHandler = (e) => {
        console.log('MagnetWidget: Navigation button clicked!');
        const action = e.target.dataset.action;
        const questionId = e.target.dataset.questionId;
        console.log('MagnetWidget: Navigation clicked:', action);
        console.log('MagnetWidget: Question ID from button:', questionId);
        console.log('MagnetWidget: Current question index:', this.currentQuestionIndex);
        console.log('MagnetWidget: Current answers:', this.answers);
        
        if (action === 'previous') {
          this.goToPreviousAssessmentQuestion();
        } else if (action === 'next') {
          this.goToNextAssessmentQuestion();
        }
      };
      
      // Add the new event listener
      button.addEventListener('click', button._clickHandler);
    });
  }

  addDebugTestButtonListeners() {
    // Add event listeners for debug test buttons
    const debugButtons = this.shadowRoot.querySelectorAll('.debug-test-btn');
    console.log('MagnetWidget: Found debug test buttons:', debugButtons.length);
    
    debugButtons.forEach((button, index) => {
      const action = button.dataset.action;
      console.log('MagnetWidget: Setting up debug button', index, 'action:', action);
      
      button.addEventListener('click', (e) => {
        console.log('MagnetWidget: Debug button clicked:', action);
        
        switch (action) {
          case 'test-next':
            this.testNextButton();
            break;
          case 'test-state':
            this.testCurrentState();
            break;
          case 'test-nav':
            this.testNavigationButtons();
            break;
          case 'test-previous':
            this.testPreviousButton();
            break;
          case 'test-see-results':
            this.testSeeResults();
            break;
          case 'test-lead-form':
            this.testLeadForm();
            break;
          case 'test-progress':
            this.testProgress();
            break;
          case 'force-show-progress':
            this.forceShowProgress();
            break;
          case 'test-width':
            this.testWidth();
            break;
          case 'test-width-consistency':
            this.testWidthConsistency();
            break;
          case 'test-form-buttons':
            this.testFormButtons();
            break;
          case 'update-button-state':
            this.updateNextButtonState();
            break;
          case 'force-enable':
            this.forceEnableNextButton();
            break;
          default:
            console.log('MagnetWidget: Unknown debug action:', action);
        }
      });
    });
  }

  addAssessmentFormListeners() {
    // Add event listeners for assessment form buttons
    console.log('MagnetWidget: Setting up assessment form listeners');
    
    // Assessment Lead Form submission
    const leadForm = this.shadowRoot.querySelector('.assessment-lead-form');
    if (leadForm) {
      console.log('MagnetWidget: Found assessment lead form');
      
      // Remove any existing event listeners to prevent duplicates
      leadForm.removeEventListener('submit', leadForm._submitHandler);
      
      // Create a new submit handler and store it on the form
      leadForm._submitHandler = (e) => {
        console.log('MagnetWidget: Assessment lead form submitted');
        e.preventDefault();
        this.handleAssessmentLeadFormSubmit(e);
      };
      
      // Add the new event listener
      leadForm.addEventListener('submit', leadForm._submitHandler);
    } else {
      console.log('MagnetWidget: Assessment lead form not found');
    }
    
    // Back to Assessment button
    const backButton = this.shadowRoot.querySelector('.back-to-assessment-btn');
    if (backButton) {
      console.log('MagnetWidget: Found back to assessment button');
      
      // Remove any existing event listeners to prevent duplicates
      backButton.removeEventListener('click', backButton._clickHandler);
      
      // Create a new click handler and store it on the button
      backButton._clickHandler = (e) => {
        console.log('MagnetWidget: Back to Assessment button clicked');
        this.hideAssessmentLeadForm();
      };
      
      // Add the new event listener
      backButton.addEventListener('click', backButton._clickHandler);
    } else {
      console.log('MagnetWidget: Back to assessment button not found');
    }
    
    // Restart Assessment button
    const restartButton = this.shadowRoot.querySelector('.restart-assessment-btn');
    if (restartButton) {
      console.log('MagnetWidget: Found restart assessment button');
      
      // Remove any existing event listeners to prevent duplicates
      restartButton.removeEventListener('click', restartButton._clickHandler);
      
      // Create a new click handler and store it on the button
      restartButton._clickHandler = (e) => {
        console.log('MagnetWidget: Restart Assessment button clicked');
        this.restartAssessment();
      };
      
      // Add the new event listener
      restartButton.addEventListener('click', restartButton._clickHandler);
    } else {
      console.log('MagnetWidget: Restart assessment button not found');
    }
    

  }

  addQuizFormListeners() {
    // Add event listeners for quiz form buttons
    console.log('MagnetWidget: Setting up quiz form listeners');
    
    // Quiz Lead Form submission
    const leadForm = this.shadowRoot.querySelector('.quiz-lead-form');
    if (leadForm) {
      console.log('MagnetWidget: Found quiz lead form');
      
      // Remove any existing event listeners to prevent duplicates
      leadForm.removeEventListener('submit', leadForm._submitHandler);
      
      // Create a new submit handler and store it on the form
      leadForm._submitHandler = (e) => {
        console.log('MagnetWidget: Quiz lead form submitted');
        e.preventDefault();
        this.handleQuizLeadFormSubmit(e);
      };
      
      // Add the new event listener
      leadForm.addEventListener('submit', leadForm._submitHandler);
    } else {
      console.log('MagnetWidget: Quiz lead form not found');
    }
    
    // Back to Quiz button
    const backButton = this.shadowRoot.querySelector('.back-to-quiz-btn');
    if (backButton) {
      console.log('MagnetWidget: Found back to quiz button');
      
      // Remove any existing event listeners to prevent duplicates
      backButton.removeEventListener('click', backButton._clickHandler);
      
      // Create a new click handler and store it on the button
      backButton._clickHandler = (e) => {
        console.log('MagnetWidget: Back to Quiz button clicked');
        this.hideQuizLeadForm();
      };
      
      // Add the new event listener
      backButton.addEventListener('click', backButton._clickHandler);
    } else {
      console.log('MagnetWidget: Quiz back button not found');
    }
    
    // Restart Quiz button
    const restartButton = this.shadowRoot.querySelector('.quiz-restart-btn');
    if (restartButton) {
      console.log('MagnetWidget: Found restart quiz button');
      
      // Remove any existing event listeners to prevent duplicates
      restartButton.removeEventListener('click', restartButton._clickHandler);
      
      // Create a new click handler and store it on the button
      restartButton._clickHandler = (e) => {
        console.log('MagnetWidget: Restart Quiz button clicked');
        this.restartQuiz();
      };
      
      // Add the new event listener
      restartButton.addEventListener('click', restartButton._clickHandler);
    } else {
      console.log('MagnetWidget: Quiz restart button not found');
    }
  }

  // Debug method to check quiz state
  debugQuizState() {
    console.log('MagnetWidget: === QUIZ STATE DEBUG ===');
    console.log('MagnetWidget: Current question index:', this.currentQuestionIndex);
    console.log('MagnetWidget: Current answers:', this.answers);
    console.log('MagnetWidget: Answers keys:', Object.keys(this.answers || {}));
    console.log('MagnetWidget: Answers values:', Object.values(this.answers || {}));
    console.log('MagnetWidget: Magnet:', this.magnet);
    console.log('MagnetWidget: Quiz config:', this.magnet?.quizConfig);
    console.log('MagnetWidget: Questions:', this.magnet?.quizConfig?.questions);
    console.log('MagnetWidget: Results:', this.magnet?.quizConfig?.results);
    console.log('MagnetWidget: ================================');
  }

  // Multi-step form methods
  renderMultiStepForm(magnet, magnetId, userId, baseUrl) {
    console.log('MagnetWidget: Rendering multi-step form');
    console.log('MagnetWidget: Multi-step form config:', magnet.multiStepFormConfig);
    
    if (!magnet.multiStepFormConfig || !magnet.multiStepFormConfig.steps) {
      return '<div class="max-w-2xl mx-auto p-6 bg-white dark:bg-gray-900 rounded-lg shadow-lg text-center">' +
        '<div class="text-6xl mb-4">⚠️</div>' +
        '<h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">' +
        'Form Not Configured' +
        '</h2>' +
        '<p class="text-gray-600 dark:text-gray-300">' +
        'This multi-step form needs to be configured with steps and fields.' +
        '</p>' +
        '</div>';
    }

    const config = magnet.multiStepFormConfig;
    const styling = magnet.styling || { primaryColor: "#465fff" };
    
    // Check if we should show results or continue with form
    if (this.showResults) {
      return this.renderMultiStepFormResults(magnet, magnetId, userId, baseUrl);
    }

    // Get current step
    const currentStep = config.steps[this.currentQuestionIndex || 0];
    const totalSteps = config.steps.length;
    const progress = ((this.currentQuestionIndex || 0) + 1) / totalSteps * 100;
    
    console.log('MagnetWidget: Progress calculation:', {
      currentQuestionIndex: this.currentQuestionIndex,
      totalSteps: totalSteps,
      progress: progress,
      progressPercent: Math.round(progress) + '%'
    });

    let html = '<div class="max-w-4xl mx-auto p-6 bg-white dark:bg-gray-900 rounded-lg shadow-lg">';
    
    // Progress Bar - Always show by default
    const showProgressBar = config.showProgressBar !== false; // Default to true unless explicitly false
    console.log('MagnetWidget: Progress bar settings:', {
      showProgressBar: showProgressBar,
      configShowProgressBar: config.showProgressBar
    });
    
    if (showProgressBar) {
      const progressBarHtml = '<div class="mb-6" style="background-color: #ffffff;">' +
        '<div class="flex justify-between items-center mb-2">' +
        '<span class="text-sm font-medium text-gray-700 dark:text-gray-300" style="color: #374151;">' +
        'Step ' + ((this.currentQuestionIndex || 0) + 1) + ' of ' + totalSteps +
        '</span>' +
        '<span class="text-sm text-gray-500 dark:text-gray-400" style="color: #6b7280;">' +
        Math.round(progress) + '%' +
        '</span>' +
        '</div>' +
        '<div class="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2" style="width: 100%; height: 8px; background-color: #e5e7eb; border-radius: 4px; overflow: hidden;">' +
        '<div class="h-2 rounded-full transition-all duration-300" style="width: ' + progress + '%; height: 100%; background-color: ' + styling.primaryColor + '; border-radius: 4px; transition: width 0.3s ease;"></div>' +
        '</div>' +
        '</div>';
      
      html += progressBarHtml;
      console.log('MagnetWidget: Progress bar HTML added:', progressBarHtml);
    } else {
      console.log('MagnetWidget: Progress bar disabled by config');
    }

    // Step Content
    html += '<div class="mb-8">';
    
    // Step Numbers - Always show by default
    const showStepNumbers = config.showStepNumbers !== false; // Default to true unless explicitly false
    if (showStepNumbers) {
      html += '<div class="text-sm text-gray-500 dark:text-gray-400 mb-2" style="color: #374151;">Step ' + (currentStep.order || ((this.currentQuestionIndex || 0) + 1)) + '</div>';
    }
    
    html += '<h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">' +
      currentStep.title +
      '</h2>';
    
    if (currentStep.description) {
      html += '<p class="text-gray-600 dark:text-gray-400 mb-6">' + currentStep.description + '</p>';
    }

    html += '<div class="space-y-6">';
    currentStep.fields.forEach(field => {
      html += this.renderMultiStepFormField(field);
    });
    html += '</div></div>';

    // Navigation Buttons
    html += '<div class="flex justify-between pt-6">';
    
    html += '<div>';
    // Always allow back navigation by default
    const allowBackNavigation = config.allowBackNavigation !== false; // Default to true unless explicitly false
    if (allowBackNavigation && (this.currentQuestionIndex || 0) > 0) {
      html += '<button data-action="previous-step" class="multistep-nav-btn px-6 py-3 border border-gray-300 rounded-lg text-gray-700 bg-white hover:bg-gray-50 hover:border-gray-400 transition-all duration-200">← Previous</button>';
    }
    html += '</div>';
    
    html += '<div>';
    html += '<button data-action="next-step" class="multistep-nav-btn px-6 py-3 bg-blue-600 border border-blue-500 hover:bg-blue-700 text-white font-medium rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-blue-600 disabled:border-blue-300 shadow-sm hover:shadow-md">';
    html += (this.currentQuestionIndex || 0) === totalSteps - 1 ? 'Complete Form' : 'Next';
    html += '</button>';
    html += '</div>';
    
    html += '</div></div>';
    
    return html;
  }

  renderMultiStepFormField(field) {
    const fieldId = field.id || 'field-' + Math.random().toString(36).substr(2, 9);
    const currentValue = this.responses && this.responses[fieldId] ? this.responses[fieldId] : '';
    const hasError = this.errors && this.errors[fieldId];
    
    let inputHtml = '';
    
    switch (field.type) {
      case 'text':
      case 'name':
        inputHtml = '<input' +
          ' type="text"' +
          ' id="' + fieldId + '"' +
          ' data-field-id="' + fieldId + '"' +
          ' class="multistep-field w-full px-4 py-3 border rounded-lg transition-all duration-200 ' + (hasError ? 'border-red-500' : 'border-gray-300') + ' focus:border-blue-500 focus:ring-2 focus:ring-blue-200"' +
          ' placeholder="' + (field.placeholder || '') + '"' +
          ' value="' + currentValue + '"' +
          (field.required ? ' required' : '') +
          ' />';
        break;
        
      case 'email':
        inputHtml = '<input' +
          ' type="email"' +
          ' id="' + fieldId + '"' +
          ' data-field-id="' + fieldId + '"' +
          ' class="multistep-field w-full px-4 py-3 border rounded-lg transition-all duration-200 ' + (hasError ? 'border-red-500' : 'border-gray-300') + ' focus:border-blue-500 focus:ring-2 focus:ring-blue-200"' +
          ' placeholder="' + (field.placeholder || '') + '"' +
          ' value="' + currentValue + '"' +
          (field.required ? ' required' : '') +
          ' />';
        break;
        
      case 'phone':
        inputHtml = '<input' +
          ' type="tel"' +
          ' id="' + fieldId + '"' +
          ' data-field-id="' + fieldId + '"' +
          ' class="multistep-field w-full px-4 py-3 border rounded-lg transition-all duration-200 ' + (hasError ? 'border-red-500' : 'border-gray-300') + ' focus:border-blue-500 focus:ring-2 focus:ring-blue-200"' +
          ' placeholder="' + (field.placeholder || '') + '"' +
          ' value="' + currentValue + '"' +
          (field.required ? ' required' : '') +
          ' />';
        break;
        
      case 'textarea':
        inputHtml = '<textarea' +
          ' id="' + fieldId + '"' +
          ' data-field-id="' + fieldId + '"' +
          ' class="multistep-field w-full px-4 py-3 border rounded-lg transition-all duration-200 ' + (hasError ? 'border-red-500' : 'border-gray-300') + ' focus:border-blue-500 focus:ring-2 focus:ring-blue-200"' +
          ' placeholder="' + (field.placeholder || '') + '"' +
          ' rows="4"' +
          (field.required ? ' required' : '') +
          '>' + currentValue + '</textarea>';
        break;
        
      case 'select':
        inputHtml = '<select' +
          ' id="' + fieldId + '"' +
          ' data-field-id="' + fieldId + '"' +
          ' class="multistep-field w-full px-4 py-3 border rounded-lg transition-all duration-200 ' + (hasError ? 'border-red-500' : 'border-gray-300') + ' focus:border-blue-500 focus:ring-2 focus:ring-blue-200"' +
          (field.required ? ' required' : '') +
          '>' +
          '<option value="">Select an option</option>';
        if (field.options) {
          field.options.forEach(option => {
            inputHtml += '<option value="' + option + '"' + (currentValue === option ? ' selected' : '') + '>' + option + '</option>';
          });
        }
        inputHtml += '</select>';
        break;
        
      case 'radio':
        inputHtml = '<div class="space-y-2">';
        if (field.options) {
          field.options.forEach(option => {
            inputHtml += '<label class="flex items-center">' +
              '<input' +
              ' type="radio"' +
              ' name="' + fieldId + '"' +
              ' value="' + option + '"' +
              ' data-field-id="' + fieldId + '"' +
              ' class="multistep-field mr-3"' +
              (currentValue === option ? ' checked' : '') +
              (field.required ? ' required' : '') +
              ' />' +
              '<span class="text-gray-700 dark:text-gray-300">' + option + '</span>' +
              '</label>';
          });
        }
        inputHtml += '</div>';
        break;
        
      case 'checkbox':
        const checkboxValues = Array.isArray(currentValue) ? currentValue : [];
        inputHtml = '<div class="space-y-2">';
        if (field.options) {
          field.options.forEach(option => {
            inputHtml += '<label class="flex items-center">' +
              '<input' +
              ' type="checkbox"' +
              ' value="' + option + '"' +
              ' data-field-id="' + fieldId + '"' +
              ' class="multistep-field mr-3"' +
              (checkboxValues.includes(option) ? ' checked' : '') +
              ' />' +
              '<span class="text-gray-700 dark:text-gray-300">' + option + '</span>' +
              '</label>';
          });
        }
        inputHtml += '</div>';
        break;
        
      case 'number':
        inputHtml = '<input' +
          ' type="number"' +
          ' id="' + fieldId + '"' +
          ' data-field-id="' + fieldId + '"' +
          ' class="multistep-field w-full px-4 py-3 border rounded-lg transition-all duration-200 ' + (hasError ? 'border-red-500' : 'border-gray-300') + ' focus:border-blue-500 focus:ring-2 focus:ring-blue-200"' +
          ' placeholder="' + (field.placeholder || '') + '"' +
          ' value="' + currentValue + '"' +
          ' min="' + (field.validation?.min || '') + '"' +
          ' max="' + (field.validation?.max || '') + '"' +
          (field.required ? ' required' : '') +
          ' />';
        break;
        
      default:
        inputHtml = '<input' +
          ' type="text"' +
          ' id="' + fieldId + '"' +
          ' data-field-id="' + fieldId + '"' +
          ' class="multistep-field w-full px-4 py-3 border rounded-lg transition-all duration-200 ' + (hasError ? 'border-red-500' : 'border-gray-300') + ' focus:border-blue-500 focus:ring-2 focus:ring-blue-200"' +
          ' placeholder="' + (field.placeholder || '') + '"' +
          ' value="' + currentValue + '"' +
          (field.required ? ' required' : '') +
          ' />';
    }
    
    let html = '<div class="field-container">' +
      '<label for="' + fieldId + '" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">' +
      field.label;
    
    if (field.required) {
      html += '<span class="text-red-500 ml-1">*</span>';
    }
    
    html += '</label>';
    
    if (field.description) {
      html += '<p class="text-xs text-gray-500 dark:text-gray-400 mb-2">' + field.description + '</p>';
    }
    
    html += inputHtml;
    
    if (hasError) {
      html += '<p class="text-red-500 text-sm mt-1">' + this.errors[fieldId] + '</p>';
    }
    
    html += '</div>';
    
    return html;
  }

  renderMultiStepFormResults(magnet, magnetId, userId, baseUrl) {
    const config = magnet.multiStepFormConfig;
    const styling = magnet.styling || { primaryColor: "#465fff" };
    
    if (config.completionAction.type === 'redirect' && config.completionAction.redirectUrl) {
      // Redirect to URL
      setTimeout(() => {
        window.location.href = config.completionAction.redirectUrl;
      }, 1000);
      
      return '<div class="max-w-4xl mx-auto p-6 bg-white dark:bg-gray-900 rounded-lg shadow-lg text-center">' +
        '<div class="text-6xl mb-4">🔄</div>' +
        '<h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">' +
        'Redirecting...' +
        '</h2>' +
        '<p class="text-gray-600 dark:text-gray-300">' +
        'You will be redirected shortly.' +
        '</p>' +
        '</div>';
    } else {
      // Show thank you message
      let html = '<div class="max-w-4xl mx-auto p-6 bg-white dark:bg-gray-900 rounded-lg shadow-lg text-center">' +
        '<div class="text-6xl mb-4">✅</div>' +
        '<h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">' +
        'Thank You!' +
        '</h2>' +
        '<p class="text-gray-600 dark:text-gray-300 mb-6">' +
        (config.completionAction?.message || 'Your form has been submitted successfully.') +
        '</p>';
      
      if (config.completionAction?.buttonText) {
        html += '<button class="multistep-restart-btn border border-blue-600 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-all duration-200">' +
          config.completionAction.buttonText +
          '</button>';
      }
      
      html += '</div>';
      return html;
    }
  }

  addMultiStepFormEventListeners(magnet, magnetId, userId, baseUrl) {
    console.log('MagnetWidget: Setting up multi-step form event listeners');
    console.log('MagnetWidget: Magnet data passed to listeners:', !!magnet);
    console.log('MagnetWidget: Magnet ID:', magnetId);
    
    // Store magnet data for later use (same pattern as assessments/quizzes)
    this.magnet = magnet;
    this.magnetId = magnetId;
    this.userId = userId;
    this.baseUrl = baseUrl;
    
    // Also store in current properties for backward compatibility
    this.currentMagnet = magnet;
    this.currentMagnetId = magnetId;
    this.currentUserId = userId;
    this.currentBaseUrl = baseUrl;
    
    // Initialize multi-step form state if not already set
    if (this.currentQuestionIndex === undefined) {
      this.currentQuestionIndex = 0;
    }
    if (!this.responses) {
      this.responses = {};
    }
    
    // Add field change listeners
    const fields = this.shadowRoot.querySelectorAll('input, select, textarea');
    console.log('MagnetWidget: Found form fields:', fields.length);
    
    fields.forEach(field => {
      field.addEventListener('change', (e) => {
        const fieldId = e.target.dataset.fieldId;
        const value = e.target.type === 'checkbox' ? 
          (e.target.checked ? e.target.value : null) : 
          e.target.value;
        
        if (!this.responses) this.responses = {};
        this.responses[fieldId] = value;
        
        console.log('MagnetWidget: Field value changed:', fieldId, value);
      });
    });
    
    // Add navigation button listeners
    const nextButton = this.shadowRoot.querySelector('[data-action="next-step"]');
    console.log('MagnetWidget: Next button found:', !!nextButton);
    if (nextButton) {
      nextButton.addEventListener('click', () => {
        console.log('MagnetWidget: Next button clicked!');
        this.goToNextMultiStepFormStep();
      });
    } else {
      console.error('MagnetWidget: Next button not found!');
    }
    
    const prevButton = this.shadowRoot.querySelector('[data-action="previous-step"]');
    console.log('MagnetWidget: Previous button found:', !!prevButton);
    if (prevButton) {
      prevButton.addEventListener('click', () => {
        console.log('MagnetWidget: Previous button clicked!');
        this.goToPreviousMultiStepFormStep();
      });
    }
    
    // Add restart button listener
    const restartButton = this.shadowRoot.querySelector('.multistep-restart-btn');
    if (restartButton) {
      restartButton.addEventListener('click', () => this.restartMultiStepForm());
    }
  }

  goToNextMultiStepFormStep() {
    console.log('MagnetWidget: goToNextMultiStepFormStep called');
    console.log('MagnetWidget: Current magnet stored:', !!this.currentMagnet);
    console.log('MagnetWidget: Current magnet ID:', this.currentMagnetId);
    
    // Use stored magnet data
    const magnet = this.currentMagnet;
    const magnetId = this.currentMagnetId;
    const userId = this.currentUserId;
    const baseUrl = this.currentBaseUrl;
    
    if (!magnet) {
      console.error('MagnetWidget: No magnet data stored');
      return;
    }
    
    const config = magnet.multiStepFormConfig;
    console.log('MagnetWidget: Config found:', !!config);
    console.log('MagnetWidget: Steps found:', !!config?.steps);
    
    if (!config || !config.steps) {
      console.error('MagnetWidget: No config or steps found');
      return;
    }
    
    const currentStep = this.currentQuestionIndex || 0;
    const totalSteps = config.steps.length;
    console.log('MagnetWidget: Current step:', currentStep, 'Total steps:', totalSteps);
    
    if (currentStep < totalSteps - 1) {
      console.log('MagnetWidget: Moving to next step');
      this.currentQuestionIndex = currentStep + 1;
      this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderMultiStepForm(magnet, magnetId, userId, baseUrl);
      this.addMultiStepFormEventListeners(magnet, magnetId, userId, baseUrl);
    } else {
      console.log('MagnetWidget: Completing form');
      // Complete the form
      this.showResults = true;
      this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderMultiStepFormResults(magnet, magnetId, userId, baseUrl);
      this.addMultiStepFormEventListeners(magnet, magnetId, userId, baseUrl);
      
      // Save lead if configured
      if (this.responses && Object.keys(this.responses).length > 0) {
        this.saveMultiStepFormLead();
      }
    }
  }

  goToPreviousMultiStepFormStep() {
    console.log('MagnetWidget: goToPreviousMultiStepFormStep called');
    
    // Use stored magnet data
    const magnet = this.currentMagnet;
    const magnetId = this.currentMagnetId;
    const userId = this.currentUserId;
    const baseUrl = this.currentBaseUrl;
    
    if (!magnet) {
      console.error('MagnetWidget: No magnet data stored');
      return;
    }
    
    const config = magnet.multiStepFormConfig;
    if (!config || !config.steps) return;
    
    const currentStep = this.currentQuestionIndex || 0;
    
    if (currentStep > 0) {
      this.currentQuestionIndex = currentStep - 1;
      this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderMultiStepForm(magnet, magnetId, userId, baseUrl);
      this.addMultiStepFormEventListeners(magnet, magnetId, userId, baseUrl);
    }
  }

  restartMultiStepForm() {
    console.log('MagnetWidget: restartMultiStepForm called');
    
    // Use stored magnet data
    const magnet = this.currentMagnet;
    const magnetId = this.currentMagnetId;
    const userId = this.currentUserId;
    const baseUrl = this.currentBaseUrl;
    
    if (!magnet) {
      console.error('MagnetWidget: No magnet data stored');
      return;
    }
    
    this.currentQuestionIndex = 0;
    this.showResults = false;
    this.responses = {};
    this.errors = {};
    
    this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderMultiStepForm(magnet, magnetId, userId, baseUrl);
    this.addMultiStepFormEventListeners(magnet, magnetId, userId, baseUrl);
  }

  saveMultiStepFormLead() {
    if (!this.responses || Object.keys(this.responses).length === 0) return;
    
    // Use stored magnet data
    const magnet = this.currentMagnet;
    const magnetId = this.currentMagnetId;
    
    if (!magnet) {
      console.error('MagnetWidget: No magnet data stored for lead saving');
      return;
    }
    
    // Extract contact information from responses (exactly like standalone)
    const contactInfo = {};
    const allResponses = [];
    
    // Convert responses to MultiStepFormResponse format (exactly like standalone)
    Object.keys(this.responses).forEach(fieldId => {
      const value = this.responses[fieldId];
      
      // Find field details
      let fieldLabel = fieldId;
      let fieldType = 'text';
      let stepTitle = '';
      
      if (magnet.multiStepFormConfig?.steps) {
        for (const step of magnet.multiStepFormConfig.steps) {
          const field = step.fields.find(f => f.id === fieldId);
          if (field) {
            fieldLabel = field.label;
            fieldType = field.type;
            stepTitle = step.title;
            break;
          }
        }
      }
      
      // Identify contact fields (exactly like standalone)
      if (fieldType === 'email') contactInfo.email = value;
      if (fieldType === 'name') contactInfo.name = value;
      if (fieldType === 'phone') contactInfo.phone = value;
      if (fieldLabel.toLowerCase().includes('company')) contactInfo.company = value;
      
      allResponses.push({
        stepId: stepTitle,
        fieldId: fieldId,
        value: value,
        stepTitle: stepTitle,
        fieldLabel: fieldLabel,
        fieldType: fieldType,
        timestamp: new Date().toISOString()
      });
    });
    
    // Create lead submission data (exactly like standalone)
    const leadData = {
      inputs: contactInfo,
      formType: "multistep-form",
      magnetType: magnet.type,
      magnetTitle: magnet.title,
      timestamp: new Date().toISOString(),
      multiStepResponses: allResponses,
      totalSteps: magnet.multiStepFormConfig?.steps?.length || 0,
      completedSteps: allResponses.length
    };
    
    console.log('🎯 Multi-step form lead data:', leadData);
    console.log('🎯 All responses:', allResponses);
    console.log('🎯 Magnet ID being used:', magnetId);
    console.log('🎯 Magnet type:', magnet.type);
    
    // Use the same lead saving mechanism as standalone
    // First try to save via the parent page's lead saving mechanism
    if (window.parent && window.parent !== window) {
      try {
        // Try to communicate with parent page
        window.parent.postMessage({
          type: 'MULTISTEP_FORM_COMPLETED',
          leadData: leadData,
          allResponses: allResponses,
          magnetId: magnetId
        }, '*');
        console.log('MagnetWidget: Sent lead data to parent page');
      } catch (error) {
        console.log('MagnetWidget: Could not communicate with parent page, falling back to direct API call');
      }
    }
    
    // Direct API call to leads endpoint - using the same format as assessments/quizzes
    console.log('MagnetWidget: Using API base URL:', this.baseUrl);
    
    // Format data exactly like the standalone version
    const apiPayload = {
      magnetId: this.magnetId || 'standalone-magnet',
      userId: this.userId || 'anonymous-user',
      data: {
        inputs: contactInfo,
        formType: "multistep-form",
        magnetType: magnet.type,
        magnetTitle: magnet.title,
        timestamp: new Date().toISOString(),
        multiStepResponses: allResponses,
        totalSteps: magnet.multiStepFormConfig?.steps?.length || 0,
        completedSteps: allResponses.length
      }
    };
    
    console.log('🎯 Multi-step form API payload (matching standalone):', apiPayload);
    
    fetch(this.baseUrl + '/api/leads', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(apiPayload)
    })
    .then(response => {
      if (!response.ok) {
        throw new Error('HTTP error! status: ' + response.status);
      }
      return response.json();
    })
    .then(data => {
      console.log('MagnetWidget: Lead saved successfully via API:', data);
    })
    .catch(error => {
      console.error('MagnetWidget: Error saving lead via API:', error);
      
      // Store lead data locally as fallback
      console.log('MagnetWidget: Storing lead data locally as fallback...');
      this.storeLeadDataLocally(leadData, allResponses, magnetId);
    });
  }
  

  
  storeLeadDataLocally(leadData, allResponses, magnetId) {
    // Store lead data in localStorage as a fallback
    try {
      const storedLeads = JSON.parse(localStorage.getItem('pendingLeads') || '[]');
      const leadToStore = {
        ...leadData,
        magnetId: magnetId,
        timestamp: new Date().toISOString(),
        storedAt: new Date().toISOString()
      };
      
      storedLeads.push(leadToStore);
      localStorage.setItem('pendingLeads', JSON.stringify(storedLeads));
      
      console.log('MagnetWidget: Lead data stored locally as fallback');
      console.log('MagnetWidget: Total pending leads:', storedLeads.length);
      
      // Show user message about local storage
      this.showLocalStorageMessage();
    } catch (error) {
      console.error('MagnetWidget: Could not store lead data locally:', error);
    }
  }
  
  // Document magnet methods
  renderDocumentMagnet(magnet, magnetId, userId, baseUrl) {
    console.log('MagnetWidget: 🎯 RENDER DOCUMENT MAGNET CALLED');
    console.log('MagnetWidget: Document magnet config:', magnet.documentData);
    console.log('MagnetWidget: Magnet type:', magnet.type);
    console.log('MagnetWidget: Magnet title:', magnet.title);
    console.log('MagnetWidget: Has document data:', !!magnet.documentData);
    console.log('MagnetWidget: Has file:', !!magnet.documentData?.file);
    
    if (!magnet.documentData || !magnet.documentData.file) {
      return '<div class="max-w-2xl mx-auto p-6 bg-white dark:bg-gray-900 rounded-lg shadow-lg text-center">' +
        '<div class="text-6xl mb-4">⚠️</div>' +
        '<h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">' +
        'Document Not Configured' +
        '</h2>' +
        '<p class="text-gray-600 dark:text-gray-300">' +
        'This document magnet needs to be configured with a file.' +
        '</p>' +
        '</div>';
    }
    
    const docData = magnet.documentData;
    const styling = magnet.styling || { primaryColor: "#2563eb" };
    
    // Check if we should show results or continue with form
    if (this.showResults) {
      return this.renderDocumentMagnetResults(magnet, magnetId, userId, baseUrl);
    }
    
    // Render document exactly like standalone - clean and simple
    let html = '<div class="max-w-4xl mx-auto p-6 bg-white dark:bg-gray-900 rounded-lg shadow-lg" style="display: flex; flex-direction: column; align-items: center;">';
    
    // Document Title (like the image)
    html += '<h1 class="text-2xl font-bold text-gray-900 dark:text-white mb-6 text-center">' +
      (magnet.title || 'Document') +
      '</h1>';
    
    // Document Preview Card (like the image)
    html += '<div class="text-center">' +
      '<div class="inline-block p-6 rounded-lg border-2 border-dashed border-gray-300 bg-white" style="max-width: 400px; margin: 0 auto;">' +
      // Document Icon (like the image)
      '<div class="text-6xl mb-4 text-gray-400">📄</div>' +
      // Document Title (like the image)
      '<h3 class="text-xl font-semibold mb-2 text-gray-900">' +
      (magnet.title || 'Document') +
      '</h3>' +
      // Description (like the image)
      '<p class="text-sm text-gray-600 mb-4">' +
      (magnet.description || 'This is a well-designed document template.') +
      '</p>' +
      // File Information (like the image)
      '<div class="flex items-center justify-center gap-2 text-xs text-gray-600 mb-4">' +
      '<span>📎 ' + (docData.file?.name || 'Document') + '</span>' +
      '<span>•</span>' +
      '<span>' + (docData.file ? (docData.file.size / 1024 / 1024).toFixed(2) : '0') + ' MB</span>' +
      '</div>';
    
    // Download Button (like the image)
    html += '<button data-action="download-document" class="px-6 py-3 border border-blue-600 text-white font-medium rounded-lg transition-colors shadow-sm" style="background-color: ' + styling.primaryColor + ';">' +
      '<span class="inline-block mr-2">📥</span>' +
      'Download Document' +
      '</button>';
    
    html += '</div></div>';
    
    // Lead Capture Form for Gate-Output Only
    if (magnet.gatingStrategy?.type === "gate-output") {
      html += this.renderDocumentLeadForm(magnet, magnetId, userId, baseUrl);
    }
    
    html += '</div>';
    
    console.log('MagnetWidget: 🎯 DOCUMENT MAGNET HTML GENERATED:', html);
    return html;
  }
  
  renderDocumentLeadForm(magnet, magnetId, userId, baseUrl) {
    const selectedForm = magnet.leadForms?.find(form => form.id === magnet.gatingStrategy?.leadFormId);
    
    if (!selectedForm) {
      return '<div class="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">' +
        '<p class="text-red-800 dark:text-red-200 text-sm">' +
        'Lead capture form not configured. Please contact the administrator.' +
        '</p>' +
        '</div>';
    }
    
    let html = '<div class="p-6 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 mt-6">' +
      '<h3 class="text-lg font-semibold mb-4" style="color: #111827;">' +
      'Please provide your information to download' +
      '</h3>' +
      '<form id="document-lead-form" class="space-y-4">';
    
    // Render form fields
    selectedForm.fields.forEach(field => {
      html += '<div>' +
        '<label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">' +
        field.label +
        (field.required ? '<span class="text-red-500 ml-1">*</span>' : '') +
        '</label>' +
        '<input type="' + field.type + '" name="' + field.id + '" placeholder="' + (field.placeholder || '') + '" ' +
        (field.required ? 'required' : '') + ' ' +
        'class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">' +
        '</input>' +
        '</div>';
    });
    
    html += '<button type="submit" class="w-full px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors">' +
      'Submit & Download' +
      '</button>' +
      '</form></div>';
    
    return html;
  }
  
  renderDocumentMagnetResults(magnet, magnetId, userId, baseUrl) {
    return '<div class="max-w-4xl mx-auto p-6 bg-white dark:bg-gray-900 rounded-lg shadow-lg text-center">' +
      '<div class="text-6xl mb-4">✅</div>' +
      '<h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">' +
      'Thank You!' +
      '</h2>' +
      '<p class="text-gray-600 dark:text-gray-300 mb-6">' +
      'Your information has been submitted successfully. You can now download the document.' +
      '</p>' +
      '<button data-action="download-document" class="px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors">' +
      '📥 Download Document' +
      '</button>' +
      '</div>';
  }
  
  addDocumentMagnetEventListeners(magnet, magnetId, userId, baseUrl) {
    console.log('MagnetWidget: Setting up document magnet event listeners');
    console.log('MagnetWidget: Document magnet data passed to listeners:', !!magnet);
    console.log('MagnetWidget: Document magnet ID:', magnetId);
    
    // Store magnet data for later use (same pattern as other magnet types)
    this.magnet = magnet;
    this.magnetId = magnetId;
    this.userId = userId;
    this.baseUrl = baseUrl;
    
    // Also store in current properties for backward compatibility
    this.currentMagnet = magnet;
    this.currentMagnetId = magnetId;
    this.currentUserId = userId;
    this.currentBaseUrl = baseUrl;
    
    // Add download button listener
    const downloadButton = this.shadowRoot.querySelector('[data-action="download-document"]');
    console.log('MagnetWidget: Download button found:', !!downloadButton);
    if (downloadButton) {
      downloadButton.addEventListener('click', () => {
        console.log('MagnetWidget: Download button clicked!');
        this.handleDocumentDownload(magnet, magnetId, userId, baseUrl);
      });
    }
    
    // Add lead form listener for gate-output
    const leadForm = this.shadowRoot.querySelector('#document-lead-form');
    if (leadForm) {
      console.log('MagnetWidget: Lead form found for gate-output');
      leadForm.addEventListener('submit', (e) => {
        e.preventDefault();
        console.log('MagnetWidget: Lead form submitted for document download');
        this.handleDocumentLeadFormSubmit(e, magnet, magnetId, userId, baseUrl);
      });
    }
  }
  
  handleDocumentDownload(magnet, magnetId, userId, baseUrl) {
    console.log('MagnetWidget: Handling document download');
    console.log('MagnetWidget: Gating strategy:', magnet.gatingStrategy?.type);
    console.log('MagnetWidget: Has unlocked gating:', this.hasUnlockedGating);
    
    // Check gating strategy
    if (magnet.gatingStrategy?.type === "gate-output") {
      console.log('MagnetWidget: Gate-output detected, showing lead form');
      this.showResults = false;
      this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderDocumentMagnet(magnet, magnetId, userId, baseUrl);
      this.addDocumentMagnetEventListeners(magnet, magnetId, userId, baseUrl);
      return;
    }
    
    // For gate-before, check if user has provided information
    if (magnet.gatingStrategy?.type === "gate-before" && !this.hasUnlockedGating) {
      console.log('MagnetWidget: Gate-before detected, user needs to provide information first');
      // This should not happen as the document should only be shown after gating is unlocked
      return;
    }
    
    // For gate-before (after gating unlocked) or no-gate, download immediately
    if (magnet.documentData?.file?.data) {
      console.log('MagnetWidget: Downloading document immediately');
      try {
        const link = document.createElement('a');
        link.href = magnet.documentData.file.data;
        link.download = magnet.documentData.file.name || 'document';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        // Don't show success message - just download and be done
        console.log('MagnetWidget: Document downloaded successfully');
      } catch (error) {
        console.error('MagnetWidget: Error downloading document:', error);
        alert('Error downloading document. Please try again.');
      }
    } else {
      console.error('MagnetWidget: No document data available for download');
      alert('Document not available for download.');
    }
  }
  
  async handleDocumentLeadFormSubmit(event, magnet, magnetId, userId, baseUrl) {
    event.preventDefault();
    console.log('MagnetWidget: Handling document lead form submission');
    
    try {
      const form = event.target;
      const formData = new FormData(form);
      const leadFormData = {};
      
      // Extract form data
      for (const [key, value] of formData.entries()) {
        leadFormData[key] = value;
      }
      
      console.log('MagnetWidget: Lead form data:', leadFormData);
      
      // Save lead to database
      const response = await fetch(this.baseUrl + '/api/leads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          magnetId: this.magnetId || 'standalone-document',
          userId: this.userId || 'anonymous-user',
          data: {
            inputs: leadFormData,
            contactInfo: leadFormData,
            formId: 'document-lead-form',
            formName: 'Document Download Lead Capture',
            questionAnswers: [{
              question: 'Document Access',
              answer: 'User requested document download',
              questionType: 'text',
              options: []
            }],
            magnetType: magnet.type,
            magnetTitle: magnet.title,
            rawInputs: leadFormData,
            formType: "document_download",
            timestamp: new Date().toISOString()
          }
        })
      });
      
      if (response.ok) {
        console.log('MagnetWidget: Document lead saved successfully');
        
        // For gate-before documents, unlock gating and show document for download
        if (magnet.gatingStrategy?.type === "gate-before") {
          console.log('MagnetWidget: Gate-before document - unlocking gating and showing document');
          console.log('MagnetWidget: Setting hasUnlockedGating to true');
          console.log('MagnetWidget: Storing contact info:', leadFormData);
          
          this.hasUnlockedGating = true;
          this.storedContactInfo = leadFormData;
          
          console.log('MagnetWidget: About to call renderDocumentMagnet');
          const documentHtml = this.renderDocumentMagnet(magnet, magnetId, userId, baseUrl);
          console.log('MagnetWidget: Document HTML generated, length:', documentHtml.length);
          
          this.shadowRoot.querySelector('.magnet-container').innerHTML = documentHtml;
          console.log('MagnetWidget: Document HTML set to container');
          
          this.addDocumentMagnetEventListeners(magnet, magnetId, userId, baseUrl);
          console.log('MagnetWidget: Document event listeners added');
        } else {
          // For gate-output, show success message
          this.showResults = true;
          this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderDocumentMagnetResults(magnet, magnetId, userId, baseUrl);
          this.addDocumentMagnetEventListeners(magnet, magnetId, userId, baseUrl);
        }
      } else {
        throw new Error('Failed to save lead');
      }
    } catch (error) {
      console.error('MagnetWidget: Error submitting document lead form:', error);
      alert('Failed to save your information. Please try again.');
    }
  }
  
  showLocalStorageMessage() {
    // Create a temporary message to inform the user
    const messageDiv = document.createElement('div');
    messageDiv.innerHTML = 
      '<div style="position: fixed; top: 20px; right: 20px; background: #10b981; color: white; padding: 16px; border-radius: 8px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); z-index: 10000; max-width: 300px;">' +
        '<div style="font-weight: bold; margin-bottom: 8px;">✅ Form Submitted!</div>' +
        '<div style="font-size: 14px;">Your information has been saved locally and will be processed when the connection is restored.</div>' +
      '</div>';
    
    document.body.appendChild(messageDiv);
    
    // Remove message after 5 seconds
    setTimeout(() => {
      if (messageDiv.parentNode) {
        messageDiv.parentNode.removeChild(messageDiv);
      }
    }, 5000);
  }

  selectAssessmentAnswer(optionId, questionId) {
    // If questionId is not provided, try to get it from current question
    if (!questionId) {
      const questions = this.magnet?.assessmentConfig?.questions || this.magnet?.questions || [];
      if (!questions) return;
      
      const currentQuestion = questions[this.currentQuestionIndex || 0];
      if (!currentQuestion) return;
      
      questionId = currentQuestion.id || 'question-' + (this.currentQuestionIndex || 0);
    }
    
    // Store answer using consistent question ID format
    const consistentQuestionId = questionId || 'question-' + (this.currentQuestionIndex || 0);
    
    // Also store by question index for backup
    const questionIndexKey = 'question-' + (this.currentQuestionIndex || 0);
    
    this.answers = {
      ...this.answers,
      [consistentQuestionId]: optionId,
      [questionIndexKey]: optionId  // Store by index as backup
    };
    
    console.log('MagnetWidget: Answer selected:', questionId, optionId);
    console.log('MagnetWidget: Current answers:', this.answers);
    console.log('MagnetWidget: Consistent question ID used:', consistentQuestionId);
    console.log('MagnetWidget: Question index key used:', questionIndexKey);
    console.log('MagnetWidget: Next button should be enabled for question:', questionIndexKey);
    console.log('MagnetWidget: Has answer for this question:', !!this.answers[questionIndexKey]);
    console.log('MagnetWidget: Answer stored with key:', consistentQuestionId);
    console.log('MagnetWidget: Answer value stored:', this.answers[consistentQuestionId]);
    console.log('MagnetWidget: Answer also stored with index key:', this.answers[questionIndexKey]);
    
    // Re-render to show selected state
    this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderAssessment(this.magnet, this.magnetId, this.userId, this.baseUrl);
    
    // Re-add event listeners for the new content
    this.addAssessmentEventListeners(this.magnet, this.magnetId, this.userId, this.baseUrl);
    
    // Force update the Next button state
    this.updateNextButtonState();
  }

  selectQuizAnswer(optionId, questionId) {
    // If questionId is not provided, try to get it from current question
    if (!questionId) {
      const questions = this.magnet?.quizConfig?.questions || this.magnet?.questions || [];
      if (!questions) return;
      
      const currentQuestion = questions[this.currentQuestionIndex || 0];
      if (!currentQuestion) return;
      
      questionId = currentQuestion.id || 'question-' + (this.currentQuestionIndex || 0);
    }
    
    // Store answer using the exact format that the quiz questions expect
    const questionIndexKey = 'question-' + (this.currentQuestionIndex || 0);
    
    this.answers = {
      ...this.answers,
      [questionIndexKey]: optionId
    };
    
    console.log('MagnetWidget: Quiz answer selected:', questionId, optionId);
    console.log('MagnetWidget: Current quiz answers:', this.answers);
    console.log('MagnetWidget: Question index key used:', questionIndexKey);
    console.log('MagnetWidget: Next button should be enabled for question:', questionIndexKey);
    console.log('MagnetWidget: Has answer for this question:', !!this.answers[questionIndexKey]);
    console.log('MagnetWidget: Answer stored with key:', questionIndexKey);
    console.log('MagnetWidget: Answer value stored:', this.answers[questionIndexKey]);
    
    // Re-render to show selected state
    this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderQuiz(this.magnet, this.magnetId, this.userId, this.baseUrl);
    
    // Re-add event listeners for the new content
    this.addQuizEventListeners(this.magnet, this.magnetId, this.userId, this.baseUrl);
    
    // Force update the Next button state
    this.updateNextButtonState();
  }

  goToNextAssessmentQuestion() {
    const questions = this.magnet?.assessmentConfig?.questions || this.magnet?.questions || [];
    if (!questions) return;
    
    console.log('MagnetWidget: Going to next question');
    console.log('MagnetWidget: Current index:', this.currentQuestionIndex);
    console.log('MagnetWidget: Total questions:', questions.length);
    console.log('MagnetWidget: Current answers before navigation:', this.answers);
    
    if ((this.currentQuestionIndex || 0) < questions.length - 1) {
      this.currentQuestionIndex = (this.currentQuestionIndex || 0) + 1;
      console.log('MagnetWidget: Moving to question:', this.currentQuestionIndex);
      
      // Update the DOM with the new question
      this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderAssessment(this.magnet, this.magnetId, this.userId, this.baseUrl);
      
      // Re-add event listeners for the new content
      this.addAssessmentEventListeners(this.magnet, this.magnetId, this.userId, this.baseUrl);
    } else {
      console.log('MagnetWidget: Last question reached, calculating results');
      this.calculateAssessmentResults();
    }
  }

  goToPreviousAssessmentQuestion() {
    console.log('MagnetWidget: goToPreviousAssessmentQuestion called');
    console.log('MagnetWidget: Current question index before:', this.currentQuestionIndex);
    console.log('MagnetWidget: Can go to previous?', (this.currentQuestionIndex || 0) > 0);
    
    if ((this.currentQuestionIndex || 0) > 0) {
      this.currentQuestionIndex = (this.currentQuestionIndex || 0) - 1;
      console.log('MagnetWidget: Moving to previous question:', this.currentQuestionIndex);
      
      // Update the DOM with the new question
      this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderAssessment(this.magnet, this.magnetId, this.userId, this.baseUrl);
      
      // Re-add event listeners for the new content
      this.addAssessmentEventListeners(this.magnet, this.magnetId, this.userId, this.baseUrl);
      
      console.log('MagnetWidget: Previous question rendered successfully');
    } else {
      console.log('MagnetWidget: Cannot go to previous question - already at first question');
    }
  }

  goToNextQuizQuestion() {
    const questions = this.magnet?.quizConfig?.questions || this.magnet?.questions || [];
    if (!questions) return;
    
    console.log('MagnetWidget: Going to next quiz question');
    console.log('MagnetWidget: Current index:', this.currentQuestionIndex);
    console.log('MagnetWidget: Total questions:', questions.length);
    console.log('MagnetWidget: Current answers before navigation:', this.answers);
    
    if ((this.currentQuestionIndex || 0) < questions.length - 1) {
      this.currentQuestionIndex = (this.currentQuestionIndex || 0) + 1;
      console.log('MagnetWidget: Moving to quiz question:', this.currentQuestionIndex);
      console.log('MagnetWidget: Preserved answers during navigation:', this.answers);
      
      // Update the DOM with the new question
      this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderQuiz(this.magnet, this.magnetId, this.userId, this.baseUrl);
      
      // Re-add event listeners for the new content
      this.addQuizEventListeners(this.magnet, this.magnetId, this.userId, this.baseUrl);
    } else {
      console.log('MagnetWidget: Last quiz question reached, calculating results');
      console.log('MagnetWidget: Final answers before calculation:', this.answers);
      
      // Get the quiz config and call the proper calculation method
      const config = this.magnet?.quizConfig || this.magnet;
      this.calculateQuizResults(config);
    }
  }

  goToPreviousQuizQuestion() {
    console.log('MagnetWidget: goToPreviousQuizQuestion called');
    console.log('MagnetWidget: Current quiz question index before:', this.currentQuestionIndex);
    console.log('MagnetWidget: Can go to previous?', (this.currentQuestionIndex || 0) > 0);
    
    if ((this.currentQuestionIndex || 0) > 0) {
      this.currentQuestionIndex = (this.currentQuestionIndex || 0) - 1;
      console.log('MagnetWidget: Moving to previous quiz question:', this.currentQuestionIndex);
      
      // Update the DOM with the new question
      this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderQuiz(this.magnet, this.magnetId, this.userId, this.baseUrl);
      
      // Re-add event listeners for the new content
      this.addQuizEventListeners(this.magnet, this.magnetId, this.userId, this.baseUrl);
      
      console.log('MagnetWidget: Previous quiz question rendered successfully');
    } else {
      console.log('MagnetWidget: Cannot go to previous quiz question - already at first question');
    }
  }



  calculateAssessmentResults() {
    console.log('MagnetWidget: calculateAssessmentResults called');
    console.log('MagnetWidget: Current answers:', this.answers);
    console.log('MagnetWidget: Current question index:', this.currentQuestionIndex);
    
    const questions = this.magnet?.assessmentConfig?.questions || this.magnet?.questions || [];
    if (!questions) {
      console.log('MagnetWidget: No questions found, returning');
      return;
    }
    
    console.log('MagnetWidget: Found questions:', questions.length);
    
    const totalQuestions = questions.length;
    let correctAnswers = 0;
    let incorrectAnswers = 0;
    
    const assessmentAnswers = questions.map((question, questionIndex) => {
      const questionId = question.id || 'question-' + questionIndex;
      
      // Try multiple possible answer keys to find the stored answer
      let selectedOptionId = this.answers[questionId];
      
      // If not found by question.id, try by index-based key
      if (!selectedOptionId) {
        selectedOptionId = this.answers['question-' + questionIndex];
      }
      
      // If still not found, try by question order
      if (!selectedOptionId) {
        selectedOptionId = this.answers[question.order];
      }
      
      console.log('MagnetWidget: Looking for answer for question:', questionId);
      console.log('MagnetWidget: Tried keys:', [questionId, 'question-' + questionIndex, question.order]);
      console.log('MagnetWidget: Found answer:', selectedOptionId);
      console.log('MagnetWidget: All stored answers:', this.answers);
      
      const selectedOption = question.options.find(opt => opt.id === selectedOptionId);
      const correctOption = question.options.find(opt => opt.isCorrect);
      
      const isCorrect = selectedOption?.isCorrect || false;
      
      if (isCorrect) {
        correctAnswers++;
      } else {
        incorrectAnswers++;
      }
      
      return {
        questionId: questionId,
        optionId: selectedOptionId || '',
        isCorrect,
        correctOptionId: correctOption?.id || '',
        selectedOptionText: selectedOption?.text || 'Not answered',
        correctOptionText: correctOption?.text || 'Unknown'
      };
    });
    
    const score = Math.round((correctAnswers / totalQuestions) * 100);
    const passed = score >= (this.magnet.assessmentConfig?.scoring?.passingScore || 70);
    
    // Determine performance level
    let performance = 'excellent';
    if (score >= 90) performance = 'excellent';
    else if (score >= 80) performance = 'good';
    else if (score >= 70) performance = 'average';
    else if (score >= 60) performance = 'below_average';
    else performance = 'poor';
    
    this.calculatedResult = {
      answers: assessmentAnswers,
      totalQuestions,
      correctAnswers,
      incorrectAnswers,
      score,
      passed,
      performance
    };
    
    // Check if we need to show lead form for gate-output
    if (this.magnet.gatingStrategy?.type === "gate-output") {
      this.showLeadForm = true;
      this.showResults = false;
      console.log('MagnetWidget: Showing lead form for gate-output');
    } else {
      this.showResults = true;
      this.showLeadForm = false;
      console.log('MagnetWidget: Showing results directly');
    }
    

    
    console.log('MagnetWidget: Assessment state after calculation:');
    console.log('MagnetWidget: - showResults:', this.showResults);
    console.log('MagnetWidget: - showLeadForm:', this.showLeadForm);
    console.log('MagnetWidget: - calculatedResult:', this.calculatedResult);
    
    // Re-render to show results or lead form
    console.log('MagnetWidget: Re-rendering assessment with results');
    this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderAssessment(this.magnet, this.magnetId, this.userId, this.baseUrl);
    this.addAssessmentEventListeners(this.magnet, this.magnetId, this.userId, this.baseUrl);
    console.log('MagnetWidget: Assessment re-rendered with results');
  }



    

    

    


  restartAssessment() {
    this.currentQuestionIndex = 0;
    this.answers = {};
    this.showResults = false;
    this.calculatedResult = null;
    this.showLeadForm = false;
    this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderAssessment(this.magnet, this.magnetId, this.userId, this.baseUrl);
    this.addAssessmentEventListeners(this.magnet, this.magnetId, this.userId, this.baseUrl);
  }

  restartQuiz() {
    this.currentQuestionIndex = 0;
    this.answers = {};
    this.showResults = false;
    this.calculatedResult = null;
    this.showLeadForm = false;
    this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderQuiz(this.magnet, this.magnetId, this.userId, this.baseUrl);
    this.addQuizEventListeners(this.magnet, this.magnetId, this.userId, this.baseUrl);
  }

  hideAssessmentLeadForm() {
    this.showLeadForm = false;
    this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderAssessment(this.magnet, this.magnetId, this.userId, this.baseUrl);
    this.addAssessmentEventListeners(this.magnet, this.magnetId, this.userId, this.baseUrl);
  }

  hideQuizLeadForm() {
    this.showLeadForm = false;
    this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderQuiz(this.magnet, this.magnetId, this.userId, this.baseUrl);
    this.addQuizEventListeners(this.magnet, this.magnetId, this.userId, this.baseUrl);
  }

  async handleAssessmentLeadFormSubmit(event) {
    event.preventDefault();
    
    try {
      const form = event.target;
      const formData = new FormData(form);
      const leadFormData = {};
      
      // Extract form data
      for (const [key, value] of formData.entries()) {
        leadFormData[key] = value;
      }
      
      // Prepare assessment answers for lead capture
      const config = this.magnet?.assessmentConfig;
      const assessmentAnswers = config?.questions.map(question => {
        const selectedOptionId = this.answers[question.id];
        const selectedOption = question.options.find(opt => opt.id === selectedOptionId);
        const correctOption = question.options.find(opt => opt.isCorrect);
        
        return {
          question: question.question,
          answer: selectedOption?.text || 'Not answered',
          correctAnswer: correctOption?.text || 'Unknown',
          isCorrect: selectedOption?.isCorrect || false,
          questionType: 'assessment',
          options: question.options.map(opt => opt.text)
        };
      }) || [];
      
      // Save lead to database
      const response = await fetch(this.baseUrl + '/api/leads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          magnetId: this.magnetId || 'standalone-magnet',
          userId: this.userId || 'anonymous-user',
          data: {
            inputs: leadFormData,
            contactInfo: leadFormData,
            formId: 'assessment-lead-form',
            formName: 'Assessment Lead Capture',
            assessmentAnswers: assessmentAnswers,
            calculatedResult: this.calculatedResult,
            magnetType: this.magnet.type,
            magnetTitle: this.magnet.title,
            timestamp: new Date().toISOString()
          }
        })
      });
      
      if (response.ok) {
        console.log('MagnetWidget: Lead saved successfully, showing results');
        // Hide lead form and show results - like standalone option
        this.showLeadForm = false;
        this.showResults = true;
        
        // Re-render assessment to show results
        this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderAssessment(this.magnet, this.magnetId, this.userId, this.baseUrl);
        this.addAssessmentEventListeners(this.magnet, this.magnetId, this.userId, this.baseUrl);
        
        console.log('MagnetWidget: Assessment re-rendered with results');
        console.log('MagnetWidget: showResults:', this.showResults);
        console.log('MagnetWidget: showLeadForm:', this.showLeadForm);
        console.log('MagnetWidget: calculatedResult:', this.calculatedResult);
      } else {
        throw new Error('Failed to save lead');
      }
    } catch (error) {
      console.error('Error submitting assessment lead form:', error);
      alert('Failed to save your information. Please try again.');
    }
  }

  async handleQuizLeadFormSubmit(event) {
    event.preventDefault();
    
    try {
      const form = event.target;
      const formData = new FormData(form);
      const leadFormData = {};
      
      // Extract form data
      for (const [key, value] of formData.entries()) {
        leadFormData[key] = value;
      }
      
      // Prepare quiz answers for lead capture
      const config = this.magnet?.quizConfig;
      const quizAnswers = config?.questions.map(question => {
        const selectedOptionId = this.answers[question.id];
        const selectedOption = question.options.find(opt => opt.id === selectedOptionId);
        const correctOption = question.options.find(opt => opt.isCorrect);
        
        return {
          question: question.question,
          answer: selectedOption?.text || 'Not answered',
          correctAnswer: correctOption?.text || 'Unknown',
          isCorrect: selectedOption?.isCorrect || false,
          questionType: 'quiz',
          options: question.options.map(opt => opt.text)
        };
      }) || [];
      
      // Save lead to database
      const response = await fetch(this.baseUrl + '/api/leads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          magnetId: this.magnetId || 'standalone-magnet',
          userId: this.userId || 'anonymous-user',
          data: {
            inputs: leadFormData,
            contactInfo: leadFormData,
            formId: 'quiz-lead-form',
            formName: 'Quiz Lead Capture',
            quizAnswers: quizAnswers,
            calculatedResult: this.calculatedResult,
            magnetType: this.magnet.type,
            magnetTitle: this.magnet.title,
            timestamp: new Date().toISOString()
          }
        })
      });
      
      if (response.ok) {
        console.log('MagnetWidget: Quiz lead saved successfully, showing results');
        // Hide lead form and show results - like standalone option
        this.showLeadForm = false;
        this.showResults = true;
        
        // Re-render quiz to show results
        this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderQuiz(this.magnet, this.magnetId, this.userId, this.baseUrl);
        this.addQuizEventListeners(this.magnet, this.magnetId, this.userId, this.baseUrl);
        
        console.log('MagnetWidget: Quiz re-rendered with results');
        console.log('MagnetWidget: showResults:', this.showResults);
        console.log('MagnetWidget: showLeadForm:', this.showLeadForm);
        console.log('MagnetWidget: calculatedResult:', this.calculatedResult);
      } else {
        throw new Error('Failed to save lead');
      }
    } catch (error) {
      console.error('Error submitting quiz lead form:', error);
      alert('Failed to save your information. Please try again.');
    }
  }

  async handleLeadSubmission(magnet, magnetId, userId, baseUrl, form) {
    const formData = new FormData(form);
    const leadData = {
      email: formData.get('email') || form.querySelector('input[type="email"]').value,
      name: formData.get('name') || form.querySelector('input[type="text"]').value
    };
    
    try {
      // Submit lead
      await fetch(baseUrl + '/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          magnetId: magnetId,
          data: { inputs: leadData }
        })
      });
      
      // Unlock the magnet and re-render
      this.isGated = false;
      // For assessment magnets, render directly to avoid gating redirect
      if (magnet.type === "assessment" || magnet.name?.toLowerCase().includes('assessment') || 
          magnet.questions || magnet.assessmentConfig) {
        console.log('MagnetWidget: Rendering assessment after lead submission');
        this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderAssessment(magnet, magnetId, userId, baseUrl);
        this.addAssessmentEventListeners(magnet, magnetId, userId, baseUrl);
      } else {
        this.renderMagnet(magnet, magnetId, userId, baseUrl);
      }
    } catch (error) {
      console.error('Error submitting lead:', error);
      // Still unlock the magnet even if lead submission fails
      this.isGated = false;
      // For assessment magnets, render directly to avoid gating redirect
      if (magnet.type === "assessment" || magnet.name?.toLowerCase().includes('assessment') || 
          magnet.questions || magnet.assessmentConfig) {
        console.log('MagnetWidget: Rendering assessment after lead submission (error case)');
        this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderAssessment(magnet, magnetId, userId, baseUrl);
        this.addAssessmentEventListeners(magnet, magnetId, userId, baseUrl);
      } else {
        this.renderMagnet(magnet, magnetId, userId, baseUrl);
      }
    }
  }

  testAssessmentRender() {
    console.log('MagnetWidget: Testing assessment render');
    console.log('MagnetWidget: Current magnet:', this.magnet);
    
    // Create a test assessment magnet
    const testMagnet = {
      type: "assessment",
      title: "Test Assessment",
      description: "This is a test assessment",
      questions: [
        {
          id: "q1",
          question: "What is 2 + 2?",
          options: [
            { id: "opt1", text: "3", isCorrect: false },
            { id: "opt2", text: "4", isCorrect: true },
            { id: "opt3", text: "5", isCorrect: false }
          ]
        }
      ]
    };
    
    console.log('MagnetWidget: Test magnet created:', testMagnet);
    this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderAssessment(testMagnet, 'test', 'test', 'http://localhost:3003');
    this.addAssessmentEventListeners(testMagnet, 'test', 'test', 'http://localhost:3003');
  }

  testNextButton() {
    console.log('MagnetWidget: Testing Next button functionality');
    console.log('MagnetWidget: Current question index:', this.currentQuestionIndex);
    console.log('MagnetWidget: Current answers:', this.answers);
    console.log('MagnetWidget: Has answer for current question:', !!this.answers['question-' + (this.currentQuestionIndex || 0)]);
    
    // Try to go to next question
    this.goToNextAssessmentQuestion();
    
    // Log the result
    setTimeout(() => {
      console.log('MagnetWidget: After navigation - Current question index:', this.currentQuestionIndex);
      console.log('MagnetWidget: DOM updated:', !!this.shadowRoot.querySelector('.magnet-container'));
    }, 100);
  }

  testCurrentState() {
    console.log('MagnetWidget: Current Assessment State:');
    console.log('MagnetWidget: Current question index:', this.currentQuestionIndex);
    console.log('MagnetWidget: Current answers:', this.answers);
    console.log('MagnetWidget: Magnet:', this.magnet);
    console.log('MagnetWidget: Navigation buttons found:', this.shadowRoot.querySelectorAll('.assessment-nav-btn').length);
    
    // Check if Next button is disabled
    const nextButton = this.shadowRoot.querySelector('[data-action="next"]');
    if (nextButton) {
      console.log('MagnetWidget: Next button found:', nextButton);
      console.log('MagnetWidget: Next button disabled:', nextButton.disabled);
      console.log('MagnetWidget: Next button dataset:', nextButton.dataset);
      console.log('MagnetWidget: Debug disabled:', nextButton.dataset.debugDisabled);
      console.log('MagnetWidget: Debug answers:', nextButton.dataset.debugAnswers);
      console.log('MagnetWidget: Debug current question:', nextButton.dataset.debugCurrentQuestion);
      
      // Test if the button is clickable
      console.log('MagnetWidget: Next button classes:', nextButton.className);
      console.log('MagnetWidget: Next button HTML:', nextButton.outerHTML);
    } else {
      console.log('MagnetWidget: Next button not found!');
    }
    
    // Check Previous button too
    const prevButton = this.shadowRoot.querySelector('[data-action="previous"]');
    if (prevButton) {
      console.log('MagnetWidget: Previous button found:', prevButton);
      console.log('MagnetWidget: Previous button disabled:', prevButton.disabled);
    } else {
      console.log('MagnetWidget: Previous button not found!');
    }
    
    // Check all buttons with the class
    const allNavButtons = this.shadowRoot.querySelectorAll('.assessment-nav-btn');
    console.log('MagnetWidget: All navigation buttons:', allNavButtons);
    allNavButtons.forEach((btn, index) => {
      console.log('MagnetWidget: Button', index, 'action:', btn.dataset.action, 'disabled:', btn.disabled);
    });
  }

  forceEnableNextButton() {
    console.log('MagnetWidget: Force enabling Next button');
    const nextButton = this.shadowRoot.querySelector('[data-action="next"]');
    if (nextButton) {
      nextButton.disabled = false;
      console.log('MagnetWidget: Next button disabled state set to:', nextButton.disabled);
    } else {
      console.log('MagnetWidget: Next button not found for force enable');
    }
  }

  testNavigationButtons() {
    console.log('MagnetWidget: Testing navigation buttons directly');
    
    // Test Next button
    const nextButton = this.shadowRoot.querySelector('[data-action="next"]');
    if (nextButton) {
      console.log('MagnetWidget: Testing Next button click');
      console.log('MagnetWidget: Next button disabled:', nextButton.disabled);
      nextButton.click();
    } else {
      console.log('MagnetWidget: Next button not found for testing');
    }
    
    // Test Previous button
    const prevButton = this.shadowRoot.querySelector('[data-action="previous"]');
    if (prevButton) {
      console.log('MagnetWidget: Testing Previous button click');
      console.log('MagnetWidget: Previous button disabled:', prevButton.disabled);
      console.log('MagnetWidget: Previous button dataset:', prevButton.dataset);
      prevButton.click();
    } else {
      console.log('MagnetWidget: Previous button not found for testing');
    }
  }

  testFormButtons() {
    console.log('MagnetWidget: Testing form buttons');
    
    // Test Back to Assessment button
    const backButton = this.shadowRoot.querySelector('.back-to-assessment-btn');
    if (backButton) {
      console.log('MagnetWidget: Found back to assessment button, testing click');
      backButton.click();
    } else {
      console.log('MagnetWidget: Back to assessment button not found');
    }
    
    // Test Restart Assessment button
    const restartButton = this.shadowRoot.querySelector('.restart-assessment-btn');
    if (restartButton) {
      console.log('MagnetWidget: Found restart assessment button, testing click');
      restartButton.click();
    } else {
      console.log('MagnetWidget: Restart assessment button not found');
    }
    
    // Test Continue & Save Lead button
    const continueButton = this.shadowRoot.querySelector('.continue-save-lead-btn');
    if (continueButton) {
      console.log('MagnetWidget: Found continue save lead button, testing click');
      continueButton.click();
    } else {
      console.log('MagnetWidget: Continue save lead button not found');
    }
  }

  testPreviousButton() {
    console.log('MagnetWidget: Testing Previous button specifically');
    
    const prevButton = this.shadowRoot.querySelector('[data-action="previous"]');
    if (prevButton) {
      console.log('MagnetWidget: Previous button found');
      console.log('MagnetWidget: Previous button disabled:', prevButton.disabled);
      console.log('MagnetWidget: Previous button dataset:', prevButton.dataset);
      console.log('MagnetWidget: Previous button classes:', prevButton.className);
      console.log('MagnetWidget: Previous button HTML:', prevButton.outerHTML);
      
      // Test if we can go to previous
      console.log('MagnetWidget: Current question index:', this.currentQuestionIndex);
      console.log('MagnetWidget: Can go to previous?', (this.currentQuestionIndex || 0) > 0);
      
      if ((this.currentQuestionIndex || 0) > 0) {
        console.log('MagnetWidget: Testing Previous button click');
        prevButton.click();
      } else {
        console.log('MagnetWidget: Cannot test Previous button - already at first question');
      }
    } else {
      console.log('MagnetWidget: Previous button not found');
    }
  }

  testSeeResults() {
    console.log('MagnetWidget: Testing See Results functionality');
    console.log('MagnetWidget: Current question index:', this.currentQuestionIndex);
    console.log('MagnetWidget: Current answers:', this.answers);
    
    const questions = this.magnet?.assessmentConfig?.questions || this.magnet?.questions || [];
    if (!questions) {
      console.log('MagnetWidget: No questions found');
      return;
    }
    
    console.log('MagnetWidget: Total questions:', questions.length);
    console.log('MagnetWidget: Is last question?', (this.currentQuestionIndex || 0) === questions.length - 1);
    
    if ((this.currentQuestionIndex || 0) === questions.length - 1) {
      console.log('MagnetWidget: On last question, testing See Results');
      this.calculateAssessmentResults();
    } else {
      console.log('MagnetWidget: Not on last question, cannot test See Results');
    }
  }

  testLeadForm() {
    console.log('MagnetWidget: Testing Lead Form functionality');
    console.log('MagnetWidget: Current showLeadForm:', this.showLeadForm);
    console.log('MagnetWidget: Current showResults:', this.showResults);
    console.log('MagnetWidget: Current calculatedResult:', this.calculatedResult);
    
    const leadForm = this.shadowRoot.querySelector('.assessment-lead-form');
    if (leadForm) {
      console.log('MagnetWidget: Lead form found');
      console.log('MagnetWidget: Lead form HTML:', leadForm.outerHTML);
      
      // Test form submission
      console.log('MagnetWidget: Testing form submission');
      const submitEvent = new Event('submit', { bubbles: true, cancelable: true });
      leadForm.dispatchEvent(submitEvent);
    } else {
      console.log('MagnetWidget: Lead form not found');
    }
  }

  testProgress() {
    console.log('MagnetWidget: Testing Progress functionality');
    console.log('MagnetWidget: Current question index:', this.currentQuestionIndex);
    console.log('MagnetWidget: Current answers:', this.answers);
    
    const questions = this.magnet?.assessmentConfig?.questions || this.magnet?.questions || [];
    if (!questions) {
      console.log('MagnetWidget: No questions found');
      return;
    }
    
    const totalQuestions = questions.length;
    const progress = ((this.currentQuestionIndex || 0) + 1) / totalQuestions * 100;
    
    console.log('MagnetWidget: Total questions:', totalQuestions);
    console.log('MagnetWidget: Current progress:', progress.toFixed(1) + '%');
    console.log('MagnetWidget: Progress calculation:', \`(\${(this.currentQuestionIndex || 0) + 1} / \${totalQuestions}) * 100 = \${progress.toFixed(1)}%\`);
    
    // Check if progress bar is visible
    const progressBar = this.shadowRoot.querySelector('.w-full.bg-gray-200.dark\\:bg-gray-700.rounded-full.h-2');
    if (progressBar) {
      console.log('MagnetWidget: Progress bar found');
      console.log('MagnetWidget: Progress bar width:', progressBar.querySelector('div')?.style.width);
    } else {
      console.log('MagnetWidget: Progress bar not found');
    }
  }

  forceShowProgress() {
    console.log('MagnetWidget: Force showing progress bar');
    
    // Create a simple progress bar and inject it at the top
    const container = this.shadowRoot.querySelector('.magnet-container');
    if (container) {
      const progressDiv = document.createElement('div');
      progressDiv.innerHTML = \`
        <div style="margin-bottom: 1rem; padding: 1rem; background-color: #10b981; border: 3px solid #059669; border-radius: 0.5rem; color: white;">
          <div style="text-align: center; font-weight: bold; margin-bottom: 0.5rem; font-size: 1.25rem;">
            🚀 FORCED PROGRESS BAR - INJECTED!
          </div>
          <div style="width: 100%; height: 25px; background-color: #d1fae5; border-radius: 0.25rem; border: 2px solid #34d399;">
            <div style="width: 75%; height: 100%; background-color: #059669; border-radius: 0.25rem;"></div>
          </div>
          <div style="text-align: center; margin-top: 0.5rem; font-size: 0.875rem;">
            75% Complete - This was injected by JavaScript
          </div>
        </div>
      \`;
      
      // Insert at the top of the container
      container.insertBefore(progressDiv, container.firstChild);
      console.log('MagnetWidget: Progress bar injected successfully');
    } else {
      console.log('MagnetWidget: Container not found for injection');
    }
  }

  testWidth() {
    console.log('MagnetWidget: Testing width constraints');
    
    // Check current container dimensions
    const container = this.shadowRoot.querySelector('.magnet-container');
    if (container) {
      const rect = container.getBoundingClientRect();
      console.log('MagnetWidget: Container dimensions:', {
        width: rect.width,
        height: rect.height,
        maxWidth: container.style.maxWidth,
        computedMaxWidth: getComputedStyle(container).maxWidth
      });
      
      // Check if max-width constraints are applied
      const maxWidthElements = container.querySelectorAll('.max-w-2xl, .max-w-4xl');
      console.log('MagnetWidget: Found max-width elements:', maxWidthElements.length);
      
      maxWidthElements.forEach((el, index) => {
        const rect = el.getBoundingClientRect();
        const computedStyle = getComputedStyle(el);
        console.log('MagnetWidget: Element', index, 'dimensions:', {
          tagName: el.tagName,
          className: el.className,
          width: rect.width,
          maxWidth: computedStyle.maxWidth,
          margin: computedStyle.margin
        });
      });
      
      // Inject a width test indicator
      const widthTestDiv = document.createElement('div');
      widthTestDiv.innerHTML = \`
        <div style="margin: 1rem 0; padding: 1rem; background-color: #6366f1; border: 2px solid #4f46e5; border-radius: 0.5rem; color: white; text-align: center;">
          <div style="text-align: center; font-weight: bold; margin-bottom: 0.5rem;">
            📏 WIDTH TEST - Container: \${Math.round(rect.width)}px
          </div>
          <div style="font-size: 0.875rem;">
            Max-width elements: \${maxWidthElements.length} | 
            Container max-width: \${getComputedStyle(container).maxWidth}
          </div>
        </div>
      \`;
      
      container.insertBefore(widthTestDiv, container.firstChild);
      console.log('MagnetWidget: Width test indicator injected');
    } else {
      console.log('MagnetWidget: Container not found for width test');
    }
  }

  testWidthConsistency() {
    console.log('MagnetWidget: Testing width consistency across all assessment parts');
    
    // Check all assessment containers
    const containers = {
      questions: this.shadowRoot.querySelector('.assessment-questions-container'),
      results: this.shadowRoot.querySelector('.assessment-results-container'),
      leadForm: this.shadowRoot.querySelector('.assessment-lead-form-container')
    };
    
    console.log('MagnetWidget: Found containers:', containers);
    
    // Check dimensions of each container
    Object.entries(containers).forEach(([name, container]) => {
      if (container) {
        const rect = container.getBoundingClientRect();
        const computedStyle = getComputedStyle(container);
        console.log('MagnetWidget:', name, 'container dimensions:', {
          width: rect.width,
          maxWidth: computedStyle.maxWidth,
          margin: computedStyle.margin,
          padding: computedStyle.padding
        });
      } else {
        console.log('MagnetWidget:', name, 'container not found');
      }
    });
    
    // Inject width consistency test indicator
    const container = this.shadowRoot.querySelector('.magnet-container');
    if (container) {
      const widthTestDiv = document.createElement('div');
      widthTestDiv.innerHTML = \`
        <div style="margin: 1rem 0; padding: 1rem; background-color: #8b5cf6; border: 2px solid #7c3aed; border-radius: 0.5rem; color: white; text-align: center;">
          <div style="font-weight: bold; margin-bottom: 0.5rem;">
            📐 WIDTH CONSISTENCY TEST
          </div>
          <div style="font-size: 0.875rem;">
            Questions: \${containers.questions ? Math.round(containers.questions.getBoundingClientRect().width) + 'px' : 'Not found'} | 
            Results: \${containers.questions ? Math.round(containers.results.getBoundingClientRect().width) + 'px' : 'Not found'} | 
            Lead Form: \${containers.leadForm ? Math.round(containers.leadForm.getBoundingClientRect().width) + 'px' : 'Not found'}
          </div>
        </div>
      \`;
      
      container.insertBefore(widthTestDiv, container.firstChild);
      console.log('MagnetWidget: Width consistency test indicator injected');
    }
  }

  updateNextButtonState() {
    console.log('MagnetWidget: Updating Next button state');
    const nextButton = this.shadowRoot.querySelector('[data-action="next"]');
    
    if (nextButton) {
      const hasAnswer = this.answers && this.answers['question-' + (this.currentQuestionIndex || 0)];
      console.log('MagnetWidget: Has answer for current question:', hasAnswer);
      console.log('MagnetWidget: Current answers:', this.answers);
      console.log('MagnetWidget: Current question index:', this.currentQuestionIndex);
      console.log('MagnetWidget: Looking for answer key:', 'question-' + (this.currentQuestionIndex || 0));
      
      if (hasAnswer) {
        nextButton.disabled = false;
        nextButton.classList.remove('disabled:opacity-50', 'disabled:cursor-not-allowed');
        console.log('MagnetWidget: Next button enabled');
      } else {
        nextButton.disabled = true;
        nextButton.classList.add('disabled:opacity-50', 'disabled:cursor-not-allowed');
        console.log('MagnetWidget: Next button disabled');
      }
    } else {
      console.log('MagnetWidget: Next button not found for state update');
    }
  }

  showError(message) {
    const container = this.shadowRoot.querySelector('.magnet-container');
    container.innerHTML = '<div class="error">' + message + '</div>';
  }

  renderNormalMagnet(magnet, magnetId, userId, baseUrl) {
    const styling = magnet.styling || {
      primaryColor: "#3B82F6",
      backgroundColor: "#FFFFFF",
      textColor: "#1F2937",
      borderRadius: 8,
      fontFamily: "Inter, sans-serif"
    };
    
    // For document magnets, show a different layout
    if (magnet.type === "document") {
      return \`
        <div class="flex justify-center items-center bg-gray-50 min-h-screen">
          <div class="flex items-center justify-center py-8">
            <div class="max-w-4xl w-full px-4">
              <div class="max-w-6xl mx-auto">
                <div class="grid grid-cols-1 lg-grid-cols-2 gap-8">
                  <!-- Left Panel - Document Upload Only -->
                  <div class="bg-white dark-bg-gray-900 rounded-2xl shadow-theme-xs p-8" style="
                    background-color: \${styling.backgroundColor};
                    border-radius: \${styling.borderRadius}px;
                    font-family: \${styling.fontFamily};
                  ">
                    <div class="text-center mb-8">
                      <h1 class="text-3xl font-bold mb-2" style="color: \${styling.textColor}">
                        \${magnet.title}
                      </h1>
                      <p class="text-sm opacity-70" style="color: \${styling.textColor}">
                        \${magnet.description}
                      </p>
                    </div>

                    <div class="space-y-6" id="magnet-form">
                      \${this.renderFields(magnet, styling)}
                    </div>
                  </div>

                  <!-- Right Panel - Results -->
                  <div class="space-y-6">
                    \${this.renderResults(magnet, magnetId, userId, baseUrl)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      \`;
    }
    
    // For other magnet types, show normal layout
    return \`
      <div class="flex justify-center items-center bg-gray-50 min-h-screen">
        <div class="flex items-center justify-center py-8">
          <div class="max-w-4xl w-full px-4">
            <div class="max-w-6xl mx-auto">
              <div class="grid grid-cols-1 lg-grid-cols-2 gap-8">
                <!-- Left Panel - Input Fields -->
                <div class="bg-white dark-bg-gray-900 rounded-2xl shadow-theme-xs p-8" style="
                  background-color: \${styling.backgroundColor};
                  border-radius: \${styling.borderRadius}px;
                  font-family: \${styling.fontFamily};
                ">
                  <div class="text-center mb-8">
                    <h1 class="text-3xl font-bold mb-2" style="color: \${styling.textColor}">
                      \${magnet.title}
                    </h1>
                    <p class="text-sm opacity-70" style="color: \${styling.textColor}">
                      \${magnet.description}
                    </p>
                  </div>

                  <div class="space-y-6" id="magnet-form">
                    \${this.renderFields(magnet, styling)}
                  </div>
                </div>

                <!-- Right Panel - Results -->
                <div class="space-y-6">
                  \${this.renderResults(magnet, magnetId, userId, baseUrl)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    \`;
  }

  renderFields(magnet, styling) {
    // For document magnets, only show file upload fields
    if (magnet.type === "document") {
      console.log('MagnetWidget: Document magnet detected, filtering fields');
      console.log('MagnetWidget: All fields:', magnet.fields);
      const fileFields = magnet.fields.filter(field => field.type === "file");
      console.log('MagnetWidget: File fields only:', fileFields);
      return fileFields.map(field => \`
        <div>
          <label class="block text-sm font-medium mb-2" style="color: \${styling.textColor}">
            \${field.label}
            \${field.required ? '<span class="text-red-500 ml-1">*</span>' : ''}
          </label>
          \${field.description ? \`<p class="text-xs opacity-60 mb-3" style="color: \${styling.textColor}">\${field.description}</p>\` : ''}
          \${this.renderFieldInput(field, styling)}
        </div>
      \`).join('');
    }
    
    // For other magnet types, show all fields
    return magnet.fields.map(field => \`
      <div>
        <label class="block text-sm font-medium mb-2" style="color: \${styling.textColor}">
          \${field.label}
          \${field.unit ? \`<span class="opacity-60 ml-1">(\${field.unit})</span>\` : ''}
          \${field.required ? '<span class="text-red-500 ml-1">*</span>' : ''}
        </label>
        \${field.description ? \`<p class="text-xs opacity-60 mb-3" style="color: \${styling.textColor}">\${field.description}</p>\` : ''}
        \${this.renderFieldInput(field, styling)}
      </div>
    \`).join('');
  }

  showLeadCaptureModal() {
    const modal = this.shadowRoot.getElementById('leadModal');
    if (modal) {
      modal.style.display = 'block';
    }
  }

  async handleLeadSubmit(magnet, magnetId, userId, baseUrl) {
    const form = this.shadowRoot.getElementById('leadForm');
    const formData = new FormData(form);
    
    const contactInfo = {
      name: formData.get('name'),
      email: formData.get('email'),
      phone: formData.get('phone') || '',
      company: formData.get('company') || ''
    };

    try {
      // Prepare question-answer pairs
      const questionAnswers = [];
      
      if (magnet.type === "quiz" || magnet.type === "assessment") {
        // For quizzes/assessments, use questions array if available, otherwise fields
        const questions = magnet.questions || magnet.fields || [];
        questions.forEach((question) => {
          const answer = this.values[question.id];
          if (answer !== undefined && answer !== null && answer !== '') {
            questionAnswers.push({
              question: question.question || question.label || 'Unknown Question',
              answer: answer,
              questionType: question.type || 'unknown',
              options: question.options || []
            });
          }
        });
      } else {
        // For other types, use fields array
        const fields = magnet.fields || [];
        fields.forEach((field) => {
          const answer = this.values[field.id];
          if (answer !== undefined && answer !== null && answer !== '') {
            // For document magnets, handle file fields properly
            if (magnet.type === "document" && field.type === "file") {
              questionAnswers.push({
                question: field.label || 'Unknown Field',
                answer: {
                  fileName: answer.name,
                  fileSize: answer.size,
                  fileType: answer.type,
                  lastModified: answer.lastModified,
                  // Include file data for downloading
                  fileData: answer.data
                },
                questionType: 'file',
                options: field.options || []
              });
            } else {
              questionAnswers.push({
                question: field.label || 'Unknown Field',
                answer: answer,
                questionType: field.type || 'unknown',
                options: field.options || []
              });
            }
          }
        });
      }

      // Save lead to database
      const response = await fetch(baseUrl + '/api/leads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          magnetId: magnetId || 'standalone-magnet',
          userId: userId || 'anonymous-user', // Include userId if available, otherwise anonymous
          data: {
            questionAnswers: questionAnswers,
            contactInfo: contactInfo,
            magnetType: magnet.type,
            magnetTitle: magnet.title,
            rawInputs: this.values, // Keep raw inputs for backward compatibility
            // For document magnets, ensure files are included
            files: magnet.type === "document" ? Object.values(this.values).filter(v => v && typeof v === 'object' && v.name) : undefined
          }
        })
      });

      if (response.ok) {
        // Close modal and show success message
        const modal = this.shadowRoot.getElementById('leadModal');
        if (modal) {
          modal.style.display = 'none';
        }
        
        // Reset form
        form.reset();
        
        // Show success message
        alert("Thank you! We'll message you after analyzing your input in detail.");
        
        // Reset values and result
        this.values = {};
        this.result = null;
        
        // Re-render the magnet (for assessment magnets, render directly to avoid gating redirect)
        if (magnet.type === "assessment" || magnet.name?.toLowerCase().includes('assessment') || 
            magnet.questions || magnet.assessmentConfig) {
          console.log('MagnetWidget: Rendering assessment after lead save');
          this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderAssessment(magnet, magnetId, userId, baseUrl);
          this.addAssessmentEventListeners(magnet, magnetId, userId, baseUrl);
        } else {
          this.renderMagnet(magnet, magnetId, userId, baseUrl);
        }
      } else {
        throw new Error('Failed to save lead');
      }
    } catch (error) {
      console.error("Error saving lead:", error);
      alert("Failed to save your information. Please try again.");
    }
  }

  renderFieldInput(field, styling) {
    switch (field.type) {
      case 'number':
        return \`
          <input
            type="number"
            id="\${field.id}"
            placeholder="\${field.placeholder || ''}"
            \${field.required ? 'required' : ''}
            \${field.min ? \`min="\${field.min}"\` : ''}
            \${field.max ? \`max="\${field.max}"\` : ''}
            \${field.step ? \`step="\${field.step}"\` : ''}
            class="w-full rounded-lg border px-3 py-2 text-sm focus-ring-2 focus-ring-opacity-50 outline-none transition-all"
            style="
              border: 1px solid \${styling.primaryColor};
              background-color: \${styling.backgroundColor};
              color: \${styling.textColor}
            "
          />
        \`;
      case 'text':
        return \`
          <input
            type="text"
            id="\${field.id}"
            placeholder="\${field.placeholder || ''}"
            \${field.required ? 'required' : ''}
            class="w-full rounded-lg border px-3 py-2 text-sm focus-ring-2 focus-ring-opacity-50 outline-none transition-all"
            style="
              border-color: \${styling.primaryColor};
              background-color: \${styling.backgroundColor};
              color: \${styling.textColor}
            "
          />
        \`;
      case 'select':
        return \`
          <select
            id="\${field.id}"
            \${field.required ? 'required' : ''}
            class="w-full rounded-lg border px-3 py-2 text-sm focus-ring-2 focus-ring-opacity-50 outline-none transition-all"
            style="
              border: 1px solid \${styling.primaryColor};
              background-color: \${styling.backgroundColor};
              color: \${styling.textColor}
            "
          >
            <option value="">\${field.placeholder || 'Select an option'}</option>
            \${field.options?.map(option => \`
              <option value="\${option}" \${this.values[field.id] === option ? 'selected' : ''}>\${option}</option>
            \`).join('') || ''}
          </select>
        \`;
      case 'radio':
        return \`
          <div class="space-y-2">
            \${field.options?.map(option => \`
              <div class="flex items-center">
                <input
                  type="radio"
                  name="\${field.id}"
                  id="\${field.id}_\${option}"
                  value="\${option}"
                  \${field.required ? 'required' : ''}
                  class="mr-2"
                  \${this.values[field.id] === option ? 'checked' : ''}
                  style="
                    accent-color: \${styling.primaryColor};
                    transform: scale(1.2);
                  "
                />
                <label for="\${field.id}_\${option}" class="text-sm" style="color: \${styling.textColor}">
                  \${option}
                </label>
              </div>
            \`).join('') || ''}
          </div>
        \`;
      case 'checkbox':
        return \`
          <div class="space-y-2">
            \${field.options?.map(option => \`
              <div class="flex items-center">
                <input
                  type="checkbox"
                  name="\${field.id}"
                  id="\${field.id}_\${option}"
                  value="\${option}"
                  class="mr-2"
                  \${this.values[field.id] && this.values[field.id].includes(option) ? 'checked' : ''}
                  style="
                    accent-color: \${styling.primaryColor};
                    transform: scale(1.2);
                  "
                />
                <label for="\${field.id}_\${option}" class="text-sm" style="color: \${styling.textColor}">
                  \${option}
                </label>
              </div>
            \`).join('') || ''}
          </div>
        \`;
      case 'file':
        return \`
          <div class="space-y-3">
            <input
              type="file"
              id="\${field.id}"
              accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png,.gif"
              \${field.required ? 'required' : ''}
              class="w-full rounded-lg border px-3 py-2 text-sm focus-ring-2 focus-ring-opacity-50 outline-none transition-all file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold"
              style="
                border: 1px solid \${styling.primaryColor};
                background-color: \${styling.backgroundColor};
                color: \${styling.textColor}
              "
            />
            \${this.values[field.id] ? \`
              <div class="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                <span class="text-green-600">✅</span>
                <div class="flex-1">
                  <div class="font-medium text-green-800 text-sm">
                    \${this.values[field.id].name}
                  </div>
                  <div class="text-green-600 text-xs">
                    \${(this.values[field.id].size / 1024 / 1024).toFixed(2)} MB
                  </div>
                </div>
                <div class="flex items-center gap-2">
                  \${this.values[field.id].data ? \`
                    <button
                      type="button"
                      onclick="this.closest('.magnet-widget').downloadFile('\${field.id}')"
                      class="text-blue-600 hover:text-blue-800 text-xs bg-blue-50 px-2 py-1 rounded"
                      title="Download file"
                    >
                      📥 Download
                    </button>
                  \` : ''}
                  <button
                    type="button"
                    onclick="this.closest('.magnet-widget').shadowRoot.querySelector('#\${field.id}').value = ''; this.closest('.magnet-widget').shadowRoot.querySelector('#\${field.id}').dispatchEvent(new Event('change')); this.closest('.magnet-widget').shadowRoot.querySelector('.file-preview').remove();"
                    class="text-green-600 hover:text-green-800"
                  >
                    ✕
                  </button>
                </div>
              </div>
            \` : ''}
          </div>
        \`;
      case 'slider':
        const currentValue = parseFloat(field.defaultValue) || parseFloat(field.min) || 0;
        const maxValue = parseFloat(field.max) || 100;
        const minValue = parseFloat(field.min) || 0;
        const progressPercent = ((currentValue - minValue) / (maxValue - minValue)) * 100;
        return \`
          <div>
            <div class="flex justify-between text-sm mb-2 opacity-60" style="color: \${styling.textColor}">
              <span>\${minValue}</span>
              <span class="font-medium slider-value">\${currentValue.toFixed(2)}</span>
              <span>\${maxValue}</span>
            </div>
            <input
              type="range"
              id="\${field.id}"
              min="\${minValue}"
              max="\${maxValue}"
              step="\${field.step || 1}"
              value="\${currentValue}"
              class="w-full h-2 rounded-lg appearance-none cursor-pointer"
              style="
                background: linear-gradient(to right, \${styling.primaryColor} 0%, \${styling.primaryColor} \${progressPercent}%, \${styling.secondaryColor || '#E5E7EB'} \${progressPercent}%, \${styling.secondaryColor || '#E5E7EB'} 100%);
                --magnet-primary-color: \${styling.primaryColor};
                --magnet-secondary-color: \${styling.secondaryColor || '#E5E7EB'};
              "
            />
          </div>
        \`;
      default:
        return \`
          <input
            type="text"
            id="\${field.id}"
            placeholder="\${field.placeholder || ''}"
            \${field.required ? 'required' : ''}
            class="w-full rounded-lg border px-3 py-2 text-sm focus-ring-2 focus-ring-opacity-50 outline-none transition-all"
            style="
              border: 1px solid \${styling.primaryColor};
              background-color: \${styling.backgroundColor};
              color: \${styling.textColor}
            "
          />
        \`;
    }
  }

  isMagnetGated(magnet) {
    // For gate-output, we don't consider it "gated" initially since users can take the assessment
    // Only gate-before requires initial access restriction
    return magnet.gatingStrategy && magnet.gatingStrategy.type === "gate-before";
  }

  isMagnetGatedForResults(magnet) {
    // Check if results are gated (for gate-output strategy)
    return magnet.gatingStrategy && magnet.gatingStrategy.type === "gate-output";
  }

  renderGateBeforeForm(magnet, magnetId, userId, baseUrl) {
    const selectedForm = this.getSelectedLeadForm(magnet);
    const styling = magnet.styling || {
      backgroundColor: "#FFFFFF",
      textColor: "#1F2937",
      borderRadius: 8,
      primaryColor: "#3B82F6"
    };
    
    return \`
      <div class="flex justify-center items-center bg-gray-50 min-h-screen">
        <div class="flex items-center justify-center py-8">
          <div class="max-w-4xl w-full px-4">
            <div class="max-w-4xl mx-auto">
              <div class="bg-white dark:bg-gray-900 rounded-2xl shadow-lg p-8">
                <!-- Assessment Title -->
                <div class="text-center mb-6">
                  <h1 class="text-3xl font-bold mb-2" style="color: \${styling.textColor}">
                    \${magnet.title || 'Assessment'}
                  </h1>
                  \${magnet.description ? \`
                    <p class="text-sm mb-2" style="color: \${styling.textColor}">
                      \${magnet.description}
                    </p>
                  \` : ''}
                </div>
                
                <!-- Progress Bar - Initial Step -->
                
                
                <div class="text-center">
                  <div class="text-4xl mb-4">🔒</div>
                  <h2 class="text-xl font-semibold mb-2" style="color: \${styling.textColor}">
                    Get Access to This \${magnet.type === "calculator" ? "Calculator" : magnet.type}
                  </h2>
                  <p class="text-sm mb-8" style="color: \${styling.textColor}">
                    Enter your information to access this valuable tool.
                  </p>
                  
                  <div class="mt-4">
                    \${selectedForm ? this.renderLeadForm(selectedForm, magnet, styling) : this.renderNoFormMessage()}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    \`;
  }

  getSelectedLeadForm(magnet) {
    if (!magnet.gatingStrategy || !magnet.gatingStrategy.leadFormId || !magnet.leadForms) return null;
    return magnet.leadForms.find(form => form.id === magnet.gatingStrategy.leadFormId);
  }

  renderLeadForm(selectedForm, magnet, styling) {
    // Determine button text and behavior based on gating strategy
    const isGateBefore = magnet.gatingStrategy?.type === "gate-before";
    
    // Dynamic button text based on magnet type
    let buttonText;
    if (isGateBefore) {
      switch (magnet.type) {
        case "calculator":
          buttonText = "Access Calculator";
          break;
        case "quiz":
          buttonText = "Access Quiz";
          break;
        case "assessment":
          buttonText = "Access Assessment";
          break;
        case "checklist":
          buttonText = "Access Checklist";
          break;
        case "document":
          buttonText = "Access Document";
          break;
        default:
          buttonText = "Access Magnet";
      }
    } else {
      buttonText = "🔓 Unlock Results";
    }
    
    const buttonColor = isGateBefore ? (magnet.styling?.primaryColor || "#3B82F6") : ("#1F2937");
    
    return \`
      <form class="space-y-4 max-w-md mx-auto" id="lead-form">
        \${selectedForm.fields.map(field => \`
          <div>
            <label class="block text-sm font-medium mb-2" style="color: \${styling.textColor}">
              \${field.label}
              \${field.required ? '<span class="text-red-500 ml-1">*</span>' : ''}
            </label>
            <input
              type="\${field.type}"
              id="\${field.id}"
              placeholder="\${field.placeholder}"
              \${field.required ? 'required' : ''}
              \${field.type === 'email' ? 'onchange="this.closest(\\'.magnet-widget\\').validateEmail(this)"' : ''}
              class="w-full px-4 py-3 border border-gray-200 bg-white hover:border-gray-300 rounded-lg transition-all duration-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              style="
                color: #374151;
              "
            />
            \${field.type === 'email' ? \`
              <div id="email-validation-\${field.id}" class="mt-1 text-xs hidden"></div>
            \` : ''}
          </div>
        \`).join('')}
        
        <button
          type="submit"
          class="w-full px-6 py-3 text-white rounded-lg font-medium cursor-pointer mt-6 transition-all duration-200 shadow-sm hover:shadow-md"
          style="
            background-color: \${buttonColor}; 
            border: 1px solid \${buttonColor};
          "
        >
          \${buttonText}
        </button>
        
        \${isGateBefore ? \`
          <p class="text-xs text-center opacity-70 mt-3" style="color: \${styling.textColor}">
            We respect your privacy. Unsubscribe at any time.
          </p>
        \` : ''}
      </form>
    \`;
  }

  renderNoFormMessage() {
    return \`
      <div class="bg-yellow-50 dark-bg-yellow-900-20 border border-yellow-200 dark-border-yellow-800 rounded-lg p-4">
        <p class="text-sm text-yellow-800 dark-text-yellow-200">
          Lead capture form not configured. Please contact the administrator.
        </p>
      </div>
    \`;
  }

  renderMagnetWithGatedResults(magnet, magnetId, userId, baseUrl) {
    const styling = magnet.styling || {
      primaryColor: "#3B82F6",
      backgroundColor: "#FFFFFF",
      textColor: "#1F2937",
      borderRadius: 8,
      fontFamily: "Inter, sans-serif"
    };
    
    return \`
      <div class="flex justify-center items-center bg-gray-50 min-h-screen">
        <div class="flex items-center justify-center py-8">
          <div class="max-w-4xl w-full px-4">
            <div class="max-w-6xl mx-auto">
              <div class="grid grid-cols-1 lg-grid-cols-2 gap-8">
                <!-- Left Panel - Input Fields -->
                <div class="bg-white dark-bg-gray-900 rounded-2xl shadow-theme-xs p-8" style="
                  background-color: \${styling.backgroundColor};
                  border-radius: \${styling.borderRadius}px;
                  font-family: \${styling.fontFamily};
                ">
                  <div class="text-center mb-8">
                    <h1 class="text-3xl font-bold mb-2" style="color: \${styling.textColor}">
                      \${magnet.title}
                    </h1>
                    <p class="text-sm opacity-70" style="color: \${styling.textColor}">
                      \${magnet.description}
                    </p>
                  </div>

                  <div class="space-y-6" id="magnet-form">
                    \${this.renderFields(magnet, styling)}
                  </div>
                </div>

                <!-- Right Panel - Gated Results -->
                <div class="space-y-6">
                  \${this.renderGatedResults(magnet, magnetId, userId, baseUrl)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    \`;
  }

  renderGatedResults(magnet, magnetId, userId, baseUrl) {
    const styling = magnet.styling || {
      resultBackgroundColor: "#F3F4F6",
      textColor: "#FFFFFF",
      borderRadius: 8,
      primaryColor: "#3B82F6"
    };
    
    const selectedForm = this.getSelectedLeadForm(magnet);
    
    return \`
      <div class="bg-white dark-bg-gray-900 rounded-2xl shadow-theme-xs p-8" style="
        background-color: \${styling.resultBackgroundColor};
        border-radius: \${styling.borderRadius}px;
        color: \${styling.textColor};
      ">
        <div class="text-center mb-6">
          <div class="text-4xl mb-4">🔒</div>
          <h3 class="text-xl font-semibold mb-2">Results Are Locked</h3>
          <p class="text-sm opacity-90 mb-4">
            Enter your information below to unlock your personalized results.
          </p>
          
          \${selectedForm ? this.renderLeadForm(selectedForm, magnet, styling) : this.renderNoFormMessage()}
        </div>
      </div>
    \`;
  }

  showGatingMessage(magnet, magnetId, userId, baseUrl) {
    const styling = magnet.styling || {
      resultBackgroundColor: "#F3F4F6",
      textColor: "#FFFFFF",
      borderRadius: 8,
      primaryColor: "#3B82F6"
    };
    
    const selectedForm = this.getSelectedLeadForm(magnet);
    
    // Find the right panel and show the gating message
    const rightPanel = this.shadowRoot.querySelector('.grid.grid-cols-1.lg-grid-cols-2 > div:last-child');
    if (rightPanel) {
      rightPanel.innerHTML = \`
        <div class="bg-white dark-bg-gray-900 rounded-2xl shadow-theme-xs p-8" style="
          background-color: \${styling.resultBackgroundColor};
          border-radius: \${styling.borderRadius}px;
          color: \${styling.textColor};
        ">
          <div class="text-center mb-6">
            <div class="text-6xl mb-2">🔒</div>
            <h3 class="text-3xl font-bold mb-2">Unlock Your Results</h3>
            <p class="text-sm opacity-90 mb-4">
              Enter your information to see your personalized results.
            </p>
            
            \${selectedForm ? this.renderLeadForm(selectedForm, magnet, styling) : this.renderNoFormMessage()}
          </div>
        </div>
      \`;
      
      // Add event listeners for the lead form
      const leadForm = this.shadowRoot.querySelector('#lead-form');
      if (leadForm) {
        leadForm.addEventListener('submit', (e) => {
          e.preventDefault();
          this.handleLeadFormSubmit(magnet, magnetId, userId, baseUrl);
        });
      }
    }
  }

  updateGatedResultsPanel(magnet, magnetId, userId, baseUrl) {
    console.log('MagnetWidget: Updating gated results panel');
    console.log('MagnetWidget: Current result:', this.result);
    console.log('MagnetWidget: Current values:', this.values);
    
    // First, preserve the current form values from the DOM
    this.refreshFormValues(magnet);
    console.log('MagnetWidget: Values after refresh:', this.values);
    
    // Calculate the result with the current values
    this.calculateResult(magnet);
    console.log('MagnetWidget: Result after calculation:', this.result);
    
    // Store the current form values before updating the panel
    const preservedValues = { ...this.values };
    console.log('MagnetWidget: Preserved values:', preservedValues);
    
    // Find the right panel (second div in the grid)
    const rightPanel = this.shadowRoot.querySelector('.grid.grid-cols-1.lg-grid-cols-2 > div:last-child');
    if (rightPanel) {
      console.log('MagnetWidget: Found right panel, updating with unlocked results');
      rightPanel.innerHTML = this.renderResults(magnet, magnetId, userId, baseUrl);
      
      // Restore the preserved values after updating the panel
      this.values = preservedValues;
      console.log('MagnetWidget: Restored values after panel update:', this.values);
      
      // Also restore the form values in the DOM to ensure they're visible
      this.restoreFormValuesInDOM(magnet, preservedValues);
    } else {
      console.log('MagnetWidget: Right panel not found, trying alternative selector');
      // Alternative selector - look for the grid container first
      const gridContainer = this.shadowRoot.querySelector('.grid.grid-cols-1.lg-grid-cols-2');
      if (gridContainer) {
        const panels = gridContainer.querySelectorAll('div');
        if (panels.length >= 2) {
          const rightPanelAlt = panels[1]; // Second div should be the right panel
          console.log('MagnetWidget: Found right panel with alternative selector');
          rightPanelAlt.innerHTML = this.renderResults(magnet, magnetId, userId, baseUrl);
          
          // Restore the preserved values after updating the panel
          this.values = preservedValues;
          console.log('MagnetWidget: Restored values after panel update:', this.values);
          
          // Also restore the form values in the DOM to ensure they're visible
          this.restoreFormValuesInDOM(magnet, preservedValues);
        } else {
          console.log('MagnetWidget: Grid container not found, trying broader search');
          // Broader search - look for any grid with two columns
          const allGrids = this.shadowRoot.querySelectorAll('.grid');
          allGrids.forEach((grid, index) => {
            console.log('MagnetWidget: Grid', index, 'with classes:', grid.className);
            const panels = grid.querySelectorAll('div');
            if (panels.length >= 2) {
              console.log('MagnetWidget: Grid', index, 'has', panels.length, 'panels');
              const rightPanel = panels[1];
              console.log('MagnetWidget: Updating right panel in grid', index);
              rightPanel.innerHTML = this.renderResults(magnet, magnetId, userId, baseUrl);
              
              // Restore the preserved values after updating the panel
              this.values = preservedValues;
              console.log('MagnetWidget: Restored values after panel update:', this.values);
              
              // Also restore the form values in the DOM to ensure they're visible
              this.restoreFormValuesInDOM(magnet, preservedValues);
            }
          });
        }
      }
    }
  }

  restoreFormValuesInDOM(magnet, values) {
    console.log('MagnetWidget: Restoring form values in DOM:', values);
    
    const formContainer = this.shadowRoot.querySelector('#magnet-form');
    if (!formContainer) {
      console.log('MagnetWidget: No form container found for restoring values');
      return;
    }
    
    // Restore values for each input field
    Object.entries(values).forEach(([fieldId, value]) => {
      const field = magnet.fields.find(f => f.id === fieldId);
      if (!field) return;
      
      if (field.type === 'checkbox') {
        // For checkboxes, we need to handle multiple values
        if (Array.isArray(value)) {
          value.forEach(optionValue => {
            const checkbox = formContainer.querySelector('input[name="' + fieldId + '"][value="' + optionValue + '"]');
            if (checkbox) {
              checkbox.checked = true;
              console.log('MagnetWidget: Restored checkbox:', fieldId, optionValue);
            }
          });
        }
      } else if (field.type === 'radio') {
        // For radio buttons, check the selected value
        const radio = formContainer.querySelector('input[name="' + fieldId + '"][value="' + value + '"]');
        if (radio) {
          radio.checked = true;
          console.log('MagnetWidget: Restored radio:', fieldId, value);
        }
      } else if (field.type === 'select-one') {
        // For select dropdowns
        const select = formContainer.querySelector('select[id="' + fieldId + '"]');
        if (select) {
          select.value = value;
          console.log('MagnetWidget: Restored select:', fieldId, value);
        }
      } else {
        // For text, number, range inputs
        const input = formContainer.querySelector('input[id="' + fieldId + '"]');
        if (input) {
          input.value = value;
          console.log('MagnetWidget: Restored input:', fieldId, value);
        }
      }
    });
    
    console.log('MagnetWidget: Form values restored in DOM');
  }

  addEventListeners(magnet, magnetId, userId, baseUrl) {
    console.log('MagnetWidget: Adding event listeners');
    
    // Lead form submission
    const leadForm = this.shadowRoot.querySelector('#lead-form');
    if (leadForm) {
      console.log('MagnetWidget: Found lead form, adding submit listener');
      leadForm.addEventListener('submit', (e) => {
        e.preventDefault();
        console.log('MagnetWidget: Lead form submitted');
        this.handleLeadFormSubmit(magnet, magnetId, userId, baseUrl);
      });
    } else {
      console.log('MagnetWidget: No lead form found');
    }

    // Lead capture form submission
    const leadCaptureForm = this.shadowRoot.querySelector('#leadForm');
    if (leadCaptureForm) {
      console.log('MagnetWidget: Found lead capture form, adding submit listener');
      leadCaptureForm.addEventListener('submit', (e) => {
        e.preventDefault();
        console.log('MagnetWidget: Lead capture form submitted');
        this.handleLeadSubmit(magnet, magnetId, userId, baseUrl);
      });
    } else {
      console.log('MagnetWidget: No lead capture form found');
    }

    // Magnet form submission - removed since no submit button
    console.log('MagnetWidget: No submit button, skipping form submission listener');

    // Add event listeners for ALL form inputs to update values in real-time
    this.addInputEventListeners(magnet, magnetId, userId, baseUrl);

    // Slider event listeners
    const sliders = this.shadowRoot.querySelectorAll('input[type="range"]');
    console.log('MagnetWidget: Found', sliders.length, 'sliders');
    
    sliders.forEach((slider, index) => {
      console.log('MagnetWidget: Setting up slider', index, 'with ID:', slider.id);
      
      // Set CSS variables for this slider
      const primaryColor = magnet.styling?.primaryColor || '#3B82F6';
      const secondaryColor = magnet.styling?.secondaryColor || '#E5E7EB';
      slider.style.setProperty('--magnet-primary-color', primaryColor);
      slider.style.setProperty('--magnet-secondary-color', secondaryColor);
      
      const valueDisplay = slider.parentElement.querySelector('.slider-value');
      if (valueDisplay) {
        console.log('MagnetWidget: Found value display for slider', slider.id);
        
        // Set initial value
        const initialValue = parseFloat(slider.value) || 0;
        this.values[slider.id] = initialValue;
        valueDisplay.textContent = (typeof initialValue === 'number' && !isNaN(initialValue) ? initialValue.toFixed(2) : initialValue);
        console.log('MagnetWidget: Set initial value for', slider.id, ':', initialValue);
        
        // Set initial slider background
        const initialPercent = ((initialValue - slider.min) / (slider.max - slider.min)) * 100;
        slider.style.background = 'linear-gradient(to right, ' + primaryColor + ' 0%, ' + primaryColor + ' ' + initialPercent + '%, ' + secondaryColor + ' ' + initialPercent + '%, ' + secondaryColor + ' 100%)';
        
        slider.addEventListener('input', (e) => {
          const value = parseFloat(e.target.value);
          valueDisplay.textContent = (typeof value === 'number' && !isNaN(value) ? value.toFixed(2) : value);
          
          // Store the value in this.values
          this.values[slider.id] = value;
          console.log('MagnetWidget: Slider value updated:', slider.id, '=', value);
          console.log('MagnetWidget: All current values:', this.values);
          
          // Update slider background with magnet's primary color
          const percent = ((value - slider.min) / (slider.max - slider.min)) * 100;
          slider.style.background = 'linear-gradient(to right, ' + primaryColor + ' 0%, ' + primaryColor + ' ' + percent + '%, ' + secondaryColor + ' ' + percent + '%, ' + secondaryColor + ' 100%)';
          
          // Update the result panel in real-time
          this.updateResultPanel(magnet, magnetId, userId, baseUrl);
        });
        
        // Also listen for change event
        slider.addEventListener('change', (e) => {
          const value = parseFloat(e.target.value);
          this.values[slider.id] = value;
          console.log('MagnetWidget: Slider change event:', slider.id, '=', value);
        });
      } else {
        console.log('MagnetWidget: No value display found for slider', slider.id);
      }
    });

    // Auto-calculate result if this is after Gate Before Access unlock
    if (!this.isGated && magnet.gatingStrategy?.type === "gate-before") {
      console.log('MagnetWidget: Auto-calculating result after Gate Before Access unlock');
      setTimeout(() => {
        this.calculateResult(magnet);
        this.updateResultPanel(magnet, magnetId, userId, baseUrl);
      }, 500); // Increased delay to ensure DOM is fully ready
    }
    
    // Always update result panel after adding event listeners to show initial state
    setTimeout(() => {
      console.log('MagnetWidget: Updating result panel with initial values');
      
      // For gate-output magnets, show the gating message initially
      if (magnet.gatingStrategy?.type === "gate-output" && this.isGated) {
        this.showGatingMessage(magnet, magnetId, userId, baseUrl);
      } else {
        this.updateResultPanel(magnet, magnetId, userId, baseUrl);
      }
    }, 100);
  }

  addInputEventListeners(magnet, magnetId, userId, baseUrl) {
    // Add event listeners for all input types to update values in real-time
    const allInputs = this.shadowRoot.querySelectorAll('#magnet-form input, #magnet-form select, #magnet-form textarea');
    console.log('MagnetWidget: Adding event listeners for', allInputs.length, 'inputs');
    
    allInputs.forEach((input) => {
      if (!input.id) return;
      
      console.log('MagnetWidget: Setting up listener for input:', input.id, 'type:', input.type);
      
      // Set initial value
      if (input.type === 'range') {
        this.values[input.id] = parseFloat(input.value) || 0;
      } else if (input.type === 'checkbox') {
        // For checkboxes, use the name attribute to group them, or fall back to ID
        const fieldKey = input.name || input.id;
        if (!this.values[fieldKey]) {
          this.values[fieldKey] = [];
        }
        if (input.checked) {
          if (!this.values[fieldKey].includes(input.value)) {
            this.values[fieldKey].push(input.value);
          }
        }
      } else if (input.type === 'radio') {
        if (input.checked) {
          this.values[input.id] = input.value;
        }
      } else if (input.type === 'number') {
        this.values[input.id] = parseFloat(input.value) || 0;
      } else if (input.type === 'select-one') {
        this.values[input.id] = input.value;
      } else {
        this.values[input.id] = input.value;
      }
      
      // Add appropriate event listener based on input type
      if (input.type === 'checkbox') {
        input.addEventListener('change', (e) => {
          // For checkboxes, use the name attribute to group them, or fall back to ID
          const fieldKey = e.target.name || e.target.id;
          if (!this.values[fieldKey]) this.values[fieldKey] = [];
          if (e.target.checked) {
            if (!this.values[fieldKey].includes(e.target.value)) {
              this.values[fieldKey].push(e.target.value);
            }
          } else {
            this.values[fieldKey] = this.values[fieldKey].filter(val => val !== e.target.value);
          }
          console.log('MagnetWidget: Checkbox updated:', fieldKey, '=', this.values[fieldKey]);
          this.updateResultPanel(magnet, magnetId, userId, baseUrl);
        });
      } else if (input.type === 'radio') {
        input.addEventListener('change', (e) => {
          this.values[input.id] = e.target.value;
          // Also update by name for radio groups
          if (e.target.name) {
            this.values[e.target.name] = e.target.value;
          }
          console.log('MagnetWidget: Radio updated:', input.id, '=', this.values[input.id]);
          this.updateResultPanel(magnet, magnetId, userId, baseUrl);
        });
      } else if (input.type === 'select-one') {
        // For select dropdowns, listen to change event
        input.addEventListener('change', (e) => {
          this.values[input.id] = e.target.value;
          console.log('MagnetWidget: Select changed:', input.id, '=', this.values[input.id]);
          this.updateResultPanel(magnet, magnetId, userId, baseUrl);
        });
      } else if (input.type === 'file') {
        // For file uploads, listen to change event
        input.addEventListener('change', (e) => {
          const file = e.target.files?.[0];
          if (file) {
            // Convert file to base64 for storage
            const reader = new FileReader();
            reader.onload = () => {
              const base64Data = reader.result;
              this.values[input.id] = {
                name: file.name,
                size: file.size,
                type: file.type,
                lastModified: file.lastModified,
                data: base64Data // Store actual file content
              };
              console.log('MagnetWidget: File uploaded:', input.id, '=', this.values[input.id]);
              this.updateResultPanel(magnet, magnetId, userId, baseUrl);
            };
            reader.readAsDataURL(file);
          }
        });
      } else {
        // For text, number inputs
        input.addEventListener('input', (e) => {
          if (input.type === 'number') {
            this.values[input.id] = parseFloat(e.target.value) || 0;
          } else {
            this.values[input.id] = e.target.value;
          }
          console.log('MagnetWidget: Input updated:', input.id, '=', this.values[input.id]);
          this.updateResultPanel(magnet, magnetId, userId, baseUrl);
        });
      }
    });
    
    console.log('MagnetWidget: Initial values after setup:', this.values);
    
    // Add event listener for continue button (lead generation) - use event delegation to prevent duplicates
    // Remove any existing listener first
    this.shadowRoot.removeEventListener('magnet-continue', this.handleMagnetContinue);
    
    // Store the handler function so we can remove it later
    this.handleMagnetContinue = () => {
      console.log('MagnetWidget: Continue button clicked');
      
      // For gate-before access, we already have contact info, so just show assessment
      if (this.storedContactInfo) {
        console.log('MagnetWidget: Gate-before access detected, lead already saved');
        console.log('MagnetWidget: No additional action needed');
      } else {
        console.log('MagnetWidget: Showing lead capture modal');
        this.showLeadCaptureModal();
      }
    };
    
    // Add the new listener
    this.shadowRoot.addEventListener('magnet-continue', this.handleMagnetContinue);
  }

  async handleLeadFormSubmit(magnet, magnetId, userId, baseUrl) {
    const form = this.shadowRoot.querySelector('#lead-form');
    if (!form) return;

    const formData = new FormData(form);
    const leadData = {};
    
    // Collect form data
    const inputs = form.querySelectorAll('input, select, textarea');
    inputs.forEach(input => {
      if (input.id) {
        leadData[input.id] = input.value;
      }
    });

    try {
      // For gate-before access, save lead immediately and then unlock the magnet
      if (magnet.gatingStrategy?.type === "gate-before") {
        console.log('MagnetWidget: Gate-before access detected, saving lead immediately');
        console.log('MagnetWidget: Lead data:', leadData);
        
        // Save lead immediately for gate-before assessments
        const response = await fetch(baseUrl + '/api/leads', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            magnetId: magnetId,
            userId: userId,
            data: { 
              inputs: leadData,
              contactInfo: leadData,
              magnetType: magnet.type,
              magnetTitle: magnet.title,
              formId: 'gate-before-lead-form',
              formName: 'Gate Before Access Lead Capture',
              timestamp: new Date().toISOString()
            }
          })
        });
        
        if (response.ok) {
          console.log('MagnetWidget: Lead saved successfully for gate-before access');
          this.storedContactInfo = leadData;
        } else {
          console.error('MagnetWidget: Failed to save lead for gate-before access');
          // Still proceed even if lead save fails
        }
        
        // Unlock the magnet after saving lead
        this.isGated = false;
        this.hasUnlockedGating = true; // Set flag to prevent gating redirect
        
        console.log('MagnetWidget: Magnet unlocked, isGated set to:', this.isGated);
        console.log('MagnetWidget: hasUnlockedGating set to:', this.hasUnlockedGating);
        console.log('MagnetWidget: Stored contact info:', this.storedContactInfo);
        
        // For assessment magnets, we need to re-render to show questions
        console.log('MagnetWidget: Re-rendering after gate-before unlock');
        console.log('MagnetWidget: Original magnet type:', magnet.type);
        console.log('MagnetWidget: Original magnet name:', magnet.name);
        
        // Preserve the original magnet type and render accordingly
        let magnetToRender = magnet;
        console.log('MagnetWidget: Rendering magnet after gate-before unlock');
        console.log('MagnetWidget: Magnet type:', magnet.type);
        console.log('MagnetWidget: Has quizConfig:', !!magnet.quizConfig);
        console.log('MagnetWidget: Has assessmentConfig:', !!magnet.assessmentConfig);
        
        // Render based on the actual magnet type
        if (magnet.type === "quiz") {
          console.log('MagnetWidget: Rendering quiz after gate-before unlock');
          this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderQuiz(magnetToRender, magnetId, userId, baseUrl);
          this.addQuizEventListeners(magnetToRender, magnetId, userId, baseUrl);
        } else if (magnet.type === "assessment" || magnet.name?.toLowerCase().includes('assessment') || 
                   magnet.questions || magnet.assessmentConfig) {
          console.log('MagnetWidget: Rendering assessment after gate-before unlock');
          this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderAssessment(magnetToRender, magnetId, userId, baseUrl);
          this.addAssessmentEventListeners(magnetToRender, magnetId, userId, baseUrl);
        } else if (magnet.type === "document") {
          console.log('MagnetWidget: Rendering document magnet after gate-before unlock');
          this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderDocumentMagnet(magnetToRender, magnetId, userId, baseUrl);
          this.addDocumentMagnetEventListeners(magnetToRender, magnetId, userId, baseUrl);
        } else {
          console.log('MagnetWidget: Rendering normal magnet after gate-before unlock');
          this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderNormalMagnet(magnetToRender, magnetId, userId, baseUrl);
          this.addEventListeners(magnetToRender, magnetId, userId, baseUrl);
        }
        return;
      }
      
      // For other gating strategies, save lead immediately
      console.log('MagnetWidget: Submitting lead with userId:', userId);
      console.log('MagnetWidget: Lead data:', leadData);
      
      const response = await fetch(baseUrl + '/api/leads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          magnetId: magnetId,
          userId: userId,
          data: { 
            inputs: leadData,
            contactInfo: leadData,
            magnetType: magnet.type,
            magnetTitle: magnet.title,
            // For document magnets, ensure files are included
            files: magnet.type === "document" ? Object.values(this.values).filter(v => v && typeof v === 'object' && v.name) : undefined
          }
        })
      });

      console.log('MagnetWidget: Lead submission response status:', response.status);
      
      if (!response.ok) {
        console.error('MagnetWidget: Failed to submit lead data');
        const errorText = await response.text();
        console.error('MagnetWidget: Error response:', errorText);
      } else {
        const responseData = await response.json();
        console.log('MagnetWidget: Lead submission successful:', responseData);
        
        // For other gating strategies, unlock the magnet
        this.isGated = false;
        
        if (magnet.gatingStrategy?.type === "gate-output") {
          // For Gate Output, calculate the result and update only the right panel
          this.calculateResult(magnet);
          this.updateGatedResultsPanel(magnet, magnetId, userId, baseUrl);
        }
      }
    } catch (error) {
      console.error('Error submitting lead:', error);
      // Still unlock the magnet even if lead submission fails
      this.isGated = false;
      
      if (magnet.gatingStrategy?.type === "gate-output") {
        // For Gate Output, calculate the result and update only the right panel
        this.calculateResult(magnet);
        this.updateGatedResultsPanel(magnet, magnetId, userId, baseUrl);
      }
    }
  }

  // Handle continue for gate-before access (contact info already provided)
  async handleGateBeforeContinue(magnet, magnetId, userId, baseUrl) {
    try {
      // Prepare question-answer pairs
      const questionAnswers = [];
      
      if (magnet.type === "quiz" || magnet.type === "assessment") {
        // For quizzes/assessments, use questions array if available, otherwise fields
        const questions = magnet.questions || magnet.fields || [];
        questions.forEach((question) => {
          const answer = this.values[question.id];
          if (answer !== undefined && answer !== null && answer !== '') {
            questionAnswers.push({
              question: question.question || question.label || 'Unknown Question',
              answer: answer,
              questionType: question.type || 'unknown',
              options: question.options || []
            });
          }
        });
      } else {
        // For other types, use fields array
        const fields = magnet.fields || [];
        fields.forEach((field) => {
          const answer = this.values[field.id];
          if (answer !== undefined && answer !== null && answer !== '') {
            // For document magnets, handle file fields properly
            if (magnet.type === "document" && field.type === "file") {
              questionAnswers.push({
                question: field.label || 'Unknown Field',
                answer: {
                  fileName: answer.name,
                  fileSize: answer.size,
                  fileType: answer.type,
                  lastModified: answer.lastModified,
                  // Include file data for downloading
                  fileData: answer.data
                },
                questionType: 'file',
                options: field.options || []
              });
            } else {
              questionAnswers.push({
                question: field.label || 'Unknown Field',
                answer: answer,
                questionType: field.type || 'unknown',
                options: field.options || []
              });
            }
          }
        });
      }

      // Save question-answers to the same lead record using stored contact info
      const response = await fetch(baseUrl + '/api/leads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          magnetId: magnetId || 'standalone-magnet',
          userId: userId || 'anonymous-user',
          data: {
            // Contact information from initial form
            inputs: this.storedContactInfo,
            contactInfo: this.storedContactInfo,
            formId: 'lead-form',
            formName: 'Lead Capture Form',
            // User responses from magnet
            questionAnswers: questionAnswers,
            magnetType: magnet.type,
            magnetTitle: magnet.title,
            rawInputs: {
              ...this.values,
              // Include contact info in rawInputs so it shows up in leads table
              name: this.storedContactInfo.name,
              email: this.storedContactInfo.email,
              phone: this.storedContactInfo.phone,
              company: this.storedContactInfo.company
            },
            // For document magnets, ensure files are included
            files: magnet.type === "document" ? Object.values(this.values).filter(v => v && typeof v === 'object' && v.name) : undefined,
            timestamp: new Date().toISOString()
            // NO isUpdate flag - this is the first and only save
          }
        })
      });

      if (response.ok) {
        // Show success message
        alert("Thank you! We'll message you soon after analyzing your input in detail.");
        
        // Reset values and result
        this.values = {};
        this.result = null;
        this.storedContactInfo = null; // Clear stored contact info
      } else {
        throw new Error('Failed to save question-answers');
      }
    } catch (error) {
      console.error("Error saving question-answers:", error);
      alert("Failed to save your responses. Please try again.");
    }
  }

  // Method to refresh form values from the DOM
  refreshFormValues(magnet) {
    const formContainer = this.shadowRoot.querySelector('#magnet-form');
    if (!formContainer) {
      console.log('MagnetWidget: No form container found for refreshFormValues');
      return;
    }
    
    console.log('MagnetWidget: Refreshing form values from DOM');
    
    // Reset values object
    this.values = {};
    
    const inputs = formContainer.querySelectorAll('input, select, textarea');
    inputs.forEach(input => {
      if (!input.id) return;
      
      console.log('MagnetWidget: Processing input:', input.id, 'type:', input.type, 'value:', input.value, 'checked:', input.checked);
      
      if (input.type === 'range') {
        this.values[input.id] = parseFloat(input.value) || 0;
      } else if (input.type === 'checkbox') {
        // For checkboxes, we need to collect all checked values
        if (!this.values[input.id]) {
          this.values[input.id] = [];
        }
        // Don't add here - we'll handle checkboxes separately below
      } else if (input.type === 'radio') {
        if (input.checked) {
          this.values[input.id] = input.value;
        }
      } else if (input.type === 'number') {
        this.values[input.id] = parseFloat(input.value) || 0;
      } else if (input.type === 'select-one') {
        this.values[input.id] = input.value;
      } else {
        this.values[input.id] = input.value;
      }
    });
    
    // Handle checkboxes separately to collect all checked values
    const checkboxes = formContainer.querySelectorAll('input[type="checkbox"]');
    checkboxes.forEach(checkbox => {
      if (!checkbox.name && !checkbox.id) return;
      
      // Use name attribute to group checkboxes, or fall back to ID
      const fieldKey = checkbox.name || checkbox.id;
      if (!this.values[fieldKey]) {
        this.values[fieldKey] = [];
      }
      
      if (checkbox.checked) {
        if (!this.values[fieldKey].includes(checkbox.value)) {
          this.values[fieldKey].push(checkbox.value);
        }
      }
    });
    
    // Handle radio buttons to ensure we have a value for each radio group
    const radioGroups = {};
    const radioButtons = formContainer.querySelectorAll('input[type="radio"]');
    radioButtons.forEach(radio => {
      if (!radio.name) return;
      
      if (!radioGroups[radio.name]) {
        radioGroups[radio.name] = null;
      }
      
      if (radio.checked) {
        radioGroups[radio.name] = radio.value;
        // Also set by ID if available
        if (radio.id) {
          this.values[radio.id] = radio.value;
        }
      }
    });
    
    // Set radio group values by name (for cases where ID might not match name)
    Object.keys(radioGroups).forEach(groupName => {
      if (radioGroups[groupName] !== null) {
        this.values[groupName] = radioGroups[groupName];
      }
    });
    
    console.log('MagnetWidget: Refreshed form values:', this.values);
  }

  // Method to refresh the result panel with current values
  refreshResultPanel(magnet, magnetId, userId, baseUrl) {
    // Recalculate result with current values
    this.calculateResult(magnet);
    
    // Update the result panel
    this.updateResultPanel(magnet, magnetId, userId, baseUrl);
  }

  calculateResult(magnet) {
    this.isCalculating = true;
    
    try {
      // Special handling for document magnets
      if (magnet.type === "document") {
        console.log('MagnetWidget: Document magnet detected, setting result to document uploaded');
        this.result = "Document Uploaded Successfully";
        return;
      }
      
      // Collect form values - use the already collected values from this.values
      // which are updated in real-time by the event listeners
      console.log('MagnetWidget: Using collected values for calculation:', this.values);
      
      // Execute logic based on conditions
      let calculatedResult = 0;
      
      if (magnet.logic && magnet.logic.length > 0) {
        magnet.logic.forEach((logic) => {
          try {
            console.log('MagnetWidget: Processing logic rule:', logic);
            
            // Create a safe evaluation context with the current values
            const context = { ...this.values };
            console.log('MagnetWidget: Evaluation context:', context);
            
            // Replace field references in condition
            let condition = logic.condition;
            Object.keys(context).forEach(fieldId => {
              const regex = new RegExp('\\\\b' + fieldId + '\\\\b', 'g');
              condition = condition.replace(regex, JSON.stringify(context[fieldId]));
            });
            
            console.log('MagnetWidget: Processed condition:', condition);
            
            // Evaluate condition safely
            let conditionResult = false;
            try {
              conditionResult = eval(condition);
              console.log('MagnetWidget: Condition result:', conditionResult);
            } catch (e) {
              console.warn("MagnetWidget: Error evaluating condition:", condition, e);
            }
            
            if (conditionResult) {
              // Execute the action
              if (logic.action === "calculate") {
                let calculation = logic.value;
                
                // Replace field references in calculation
                Object.keys(context).forEach(fieldId => {
                  const regex = new RegExp('\\\\b' + fieldId + '\\\\b', 'g');
                  calculation = calculation.replace(regex, JSON.stringify(context[fieldId]));
                });
                
                console.log('MagnetWidget: Processed calculation:', calculation);
                
                try {
                  calculatedResult = eval(calculation);
                  console.log('MagnetWidget: Calculation result:', calculatedResult);
                } catch (e) {
                  console.warn("MagnetWidget: Error evaluating calculation:", calculation, e);
                }
              }
            }
          } catch (logicError) {
            console.warn("MagnetWidget: Error processing logic rule:", logic, logicError);
          }
        });
      } else {
        console.log('MagnetWidget: No logic rules found, using default calculation');
        // If no logic rules, just sum all numeric values
        calculatedResult = Object.values(this.values).reduce((sum, value) => {
          if (Array.isArray(value)) {
            // For checkboxes, count selected items
            return sum + value.length;
          }
          const numValue = parseFloat(value) || 0;
          return sum + numValue;
        }, 0);
      }
      
      this.result = calculatedResult;
      console.log('MagnetWidget: Final result:', this.result);
      
    } catch (error) {
      console.error("MagnetWidget: Error calculating result:", error);
      this.result = 0;
    } finally {
      this.isCalculating = false;
    }
  }

  updateResultPanel(magnet, magnetId, userId, baseUrl) {
    console.log('MagnetWidget: Updating result panel');
    console.log('MagnetWidget: Current result:', this.result);
    console.log('MagnetWidget: Current values:', this.values);
    
    // FIX: Check if gating should still apply before showing results
    if (magnet.gatingStrategy?.type === "gate-output" && this.isGated) {
      console.log('MagnetWidget: Still gated, showing gating message instead of results');
      this.showGatingMessage(magnet, magnetId, userId, baseUrl);
      return; // Don't proceed to show results
    }
    
    // Debug: Log checkbox values specifically
    Object.entries(this.values).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        console.log('MagnetWidget: Checkbox field:', key, 'values:', value);
      }
    });
    
    // Recalculate result with current values
    this.calculateResult(magnet);
    
    // Find the right panel (second div in the grid)
    const rightPanel = this.shadowRoot.querySelector('.grid.grid-cols-1.lg-grid-cols-2 > div:last-child');
    if (rightPanel) {
      console.log('MagnetWidget: Found right panel, updating with results');
      rightPanel.innerHTML = this.renderResults(magnet, magnetId, userId, baseUrl);
    } else {
      console.log('MagnetWidget: Right panel not found, trying alternative selector');
      // Alternative selector - look for the grid container first
      const gridContainer = this.shadowRoot.querySelector('.grid.grid-cols-1.lg-grid-cols-2');
      if (gridContainer) {
        const panels = gridContainer.querySelectorAll('div');
        if (panels.length >= 2) {
          const rightPanelAlt = panels[1]; // Second div should be the right panel
          console.log('MagnetWidget: Found right panel with alternative selector');
          rightPanelAlt.innerHTML = this.renderResults(magnet, magnetId, userId, baseUrl);
        } else {
          console.log('MagnetWidget: Not enough panels found:', panels.length);
        }
      } else {
        console.log('MagnetWidget: Grid container not found, trying broader search');
        // Broader search - look for any grid with two columns
        const allGrids = this.shadowRoot.querySelectorAll('.grid');
        allGrids.forEach((grid, index) => {
          console.log('MagnetWidget: Grid', index, 'with classes:', grid.className);
          const panels = grid.querySelectorAll('div');
          if (panels.length >= 2) {
            console.log('MagnetWidget: Grid', index, 'has', panels.length, 'panels');
            const rightPanel = panels[1];
            console.log('MagnetWidget: Updating right panel in grid', index);
            rightPanel.innerHTML = this.renderResults(magnet, magnetId, userId, baseUrl);
          }
        });
      }
    }
  }

  renderResults(magnet, magnetId, userId, baseUrl) {
    const styling = magnet.styling || {
      resultBackgroundColor: "#F3F4F6",
      textColor: "#FFFFFF", // Force white text for right panel
      borderRadius: 8
    };
    
    // Check if results should be gated for "gate-output" strategy
    if (magnet.gatingStrategy?.type === "gate-output" && this.isGated) {
      const selectedForm = this.getSelectedLeadForm(magnet);
      return \`
        <div class="bg-white dark-bg-gray-900 rounded-2xl shadow-theme-xs p-8" style="
          background-color: \${styling.resultBackgroundColor};
          border-radius: \${styling.borderRadius}px;
          color: \${styling.textColor};
        ">
          <div class="text-center mb-6">
            <div class="text-4xl mb-4">🔒</div>
            <h3 class="text-xl font-semibold mb-2">Results Are Locked</h3>
            <p class="text-sm opacity-90 mb-4">
              Enter your information below to unlock your personalized results.
            </p>
            
            \${selectedForm ? this.renderLeadForm(selectedForm, magnet, styling) : this.renderNoFormMessage()}
          </div>
        </div>
      \`;
    }
    
    // If we have values but no result, calculate the result first
    if (this.result === null && this.values && Object.keys(this.values).length > 0) {
      console.log('MagnetWidget: Result is null but we have values, calculating result');
      this.calculateResult(magnet);
    }
    
    if (this.result !== null) {
      const resultTitle = magnet.type === "calculator" ? "Total Result" : 
                         magnet.type === "quiz" ? "Your Score" :
                         magnet.type === "checklist" ? "Progress Summary" :
                         magnet.type === "assessment" ? "Assessment Result" :
                         magnet.type === "document" ? "Document Generated" :
                         "Your Result";
      
      const resultIcon = magnet.type === "calculator" ? "🧮" :
                        magnet.type === "quiz" ? "❓" :
                        magnet.type === "checklist" ? "✅" :
                        magnet.type === "assessment" ? "📊" :
                        magnet.type === "document" ? "📄" :
                        "⚡";
      
      const resultUnit = magnet.logic && magnet.logic[0] && magnet.logic[0].resultUnit && magnet.type === "calculator" ? 
                        '<span class="text-2xl font-normal ml-2 opacity-90">' + magnet.logic[0].resultUnit + '</span>' : '';
      
      const resultDescription = magnet.logic && magnet.logic[0] && magnet.logic[0].resultDescription ? 
                              '<p class="text-sm opacity-90">' + magnet.logic[0].resultDescription + '</p>' : '';
      
      // For non-calculator magnets, show lead generation workflow
      if (magnet.type !== "calculator") {
        const leadTitle = magnet.type === "quiz" ? "Quiz Complete!" :
                         magnet.type === "checklist" ? "Checklist Progress Saved!" :
                         magnet.type === "assessment" ? "Assessment Complete!" :
                         magnet.type === "document" ? "Document Uploaded!" :
                         "Ready to Continue!";
        
        const leadDescription = magnet.type === "quiz" ? "We'll analyze your responses and provide personalized insights." :
                              magnet.type === "checklist" ? "We'll review your selections and send you a detailed analysis." :
                              magnet.type === "assessment" ? "We'll evaluate your assessment and provide recommendations." :
                              magnet.type === "document" ? "We will see your document and will contact you again soon." :
                              "We'll process your information and get back to you.";
        
        // For document magnets without gating, show a different message without continue button
        if (magnet.type === "document" && !this.isMagnetGated(magnet)) {
          return '<div class="bg-white dark-bg-gray-900 rounded-2xl shadow-theme-xs p-8" style="' +
                 'background-color: ' + styling.resultBackgroundColor + ';' +
                 'border-radius: ' + styling.borderRadius + 'px;' +
                 'color: ' + styling.textColor + ';">' +
                 '<div class="text-center mb-6">' +
                 '<h3 class="text-2xl font-bold mb-2">' + leadTitle + '</h3>' +
                 '<p class="text-sm opacity-90 mb-4">' + leadDescription + '</p>' +
                 '</div>' +
                 '<!-- Input Summary -->' +
                 this.renderInputSummary(magnet) +
                 '</div>';
        }
        
        return '<div class="bg-white dark-bg-gray-900 rounded-2xl shadow-theme-xs p-8" style="' +
               'background-color: ' + styling.resultBackgroundColor + ';' +
               'border-radius: ' + styling.borderRadius + 'px;' +
               'color: ' + styling.textColor + ';">' +
               '<div class="text-center mb-6">' +
               '<h3 class="text-2xl font-bold mb-2">' + leadTitle + '</h3>' +
               '<p class="text-sm opacity-90 mb-4">' + leadDescription + '</p>' +
               '</div>' +
               '<!-- Input Summary -->' +
               this.renderInputSummary(magnet) +
               '<!-- Lead Generation Button -->' +
               '<div class="text-center mt-6">' +
               '<button onclick="this.dispatchEvent(new CustomEvent(\\'magnet-continue\\', {bubbles: true, composed: true}))" ' +
               'class="bg-black text-white font-medium py-3 px-6 rounded-lg hover:bg-gray-800 transition-colors w-full">' +
               'Continue' +
               '</button>' +
               '</div>' +
               '</div>';
      }
      
      // For calculators, show normal results
      return '<div class="bg-white dark-bg-gray-900 rounded-2xl shadow-theme-xs p-8" style="' +
             'background-color: ' + styling.resultBackgroundColor + ';' +
             'border-radius: ' + styling.borderRadius + 'px;' +
             'color: ' + styling.textColor + ';">' +
             '<div class="text-center mb-6">' +
             '<h3 class="text-2xl font-bold mb-2">' + resultTitle + '</h3>' +
             '<div class="text-4xl font-bold mb-2">' +
             (typeof this.result === 'number' && !isNaN(this.result) ? this.result.toFixed(2) : this.result) + resultUnit +
             '</div>' +
             resultDescription +
             '</div>' +
             '<!-- Input Summary -->' +
             this.renderInputSummary(magnet) +
             '<!-- Call to Action -->' +
             this.renderCallToAction(magnet) +
             '</div>';
    } else {
      const resultIcon = magnet.type === "calculator" ? "🧮" :
                        magnet.type === "quiz" ? "❓" :
                        magnet.type === "checklist" ? "✅" :
                        magnet.type === "assessment" ? "📊" :
                        magnet.type === "document" ? "📄" :
                        "⚡";
      return '<div class="bg-white dark-bg-gray-900 rounded-2xl shadow-theme-xs p-8" style="' +
             'background-color: ' + styling.resultBackgroundColor + ';' +
             'border-radius: ' + styling.borderRadius + 'px;' +
             'color: ' + styling.textColor + ';">' +
             '<div class="text-center">' +
             '<div class="text-6xl mb-4">' + resultIcon + '</div>' +
             '<h3 class="text-xl font-semibold mb-2">' +
             'Enter your information to see results' +
             '</h3>' +
             '<p class="text-sm opacity-90">' +
             'Fill out the form to see your personalized results.' +
             '</p>' +
             '</div>' +
             '</div>';
    }
  }

  renderInputSummary(magnet) {
    if (!this.values || Object.keys(this.values).length === 0) return '';
    
    let summaryHtml = '<div class="space-y-3 mb-6">' +
                      '<h4 class="text-lg font-semibold mb-3" style="color: #FFFFFF;">Your Inputs</h4>';
    
    Object.entries(this.values).forEach(([key, value]) => {
      const field = magnet.fields.find(f => f.id === key);
      if (!field) return;
      
      // Handle different value types
      if (Array.isArray(value) && value.length > 0) {
        summaryHtml += '<div class="flex justify-between items-center py-2 border-b border-gray-100">' +
                      '<span class="text-sm opacity-75" style="color: #FFFFFF;">' + field.label + '</span>' +
                      '<span class="text-sm opacity-90" style="color: #FFFFFF;">' +
                      value.length + ' selected: ' + value.join(', ') +
                      '</span>' +
                      '</div>';
      } else if (Array.isArray(value) && value.length === 0) {
        summaryHtml += '<div class="flex justify-between items-center py-2 border-b border-gray-100">' +
                      '<span class="text-sm opacity-75" style="color: #FFFFFF;">' + field.label + '</span>' +
                      '<span class="text-sm opacity-90" style="color: #FFFFFF;">None selected</span>' +
                      '</div>';
      } else if (typeof value === 'number') {
        const unitText = field.unit ? ' ' + field.unit : '';
        summaryHtml += '<div class="flex justify-between items-center py-2 border-b border-gray-100">' +
                      '<span class="text-sm opacity-75" style="color: #FFFFFF;">' + field.label + '</span>' +
                      '<span class="text-sm opacity-90" style="color: #FFFFFF;">' +
                      (typeof value === 'number' ? value.toFixed(2) : value) + unitText +
                      '</span>' +
                      '</div>';
      } else if (typeof value === 'string' && value.trim() !== '') {
        summaryHtml += '<div class="flex justify-between items-center py-2 border-b border-gray-100">' +
                      '<span class="text-sm opacity-75" style="color: #FFFFFF;">' + field.label + '</span>' +
                      '<span class="text-sm opacity-90" style="color: #FFFFFF;">' + value + '</span>' +
                      '</div>';
              } else if (typeof value === 'string' && value.trim() === '') {
          summaryHtml += '<div class="flex justify-between items-center py-2 border-b border-gray-100">' +
                        '<span class="text-sm opacity-75" style="color: #FFFFFF;">' + field.label + '</span>' +
                        '<span class="text-sm opacity-90" style="color: #FFFFFF;">Not provided</span>' +
                        '</div>';
        } else if (typeof value === 'object' && value !== null && value.name) {
          // Handle file uploads for document magnets
          summaryHtml += '<div class="flex justify-between items-center py-2 border-b border-gray-100">' +
                        '<span class="text-sm opacity-75" style="color: #FFFFFF;">' + field.label + '</span>' +
                        '<div class="flex items-center gap-2">' +
                        '<span class="text-sm opacity-90" style="color: #FFFFFF;">📄 ' + value.name + ' (' + (value.size / 1024 / 1024).toFixed(2) + ' MB)</span>' +
                        (value.data ? '<button onclick="this.closest(\\'.magnet-widget\\').downloadFile(\\'' + field.id + '\\')" class="text-xs bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600">📥</button>' : '') +
                        '</div>' +
                        '</div>';
        }
    });
    
    summaryHtml += '</div>';
    return summaryHtml;
  }

  downloadFile(fieldId) {
    const fileData = this.values[fieldId];
    if (!fileData || !fileData.data) {
      alert('File data not available for download');
      return;
    }
    
    try {
      // Convert base64 to blob and download
      const base64Data = fileData.data;
      const byteCharacters = atob(base64Data.split(',')[1]);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: fileData.type });
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileData.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading file:', error);
      alert('Error downloading file. Please try again.');
    }
  }

  validateEmail(emailInput) {
    const email = emailInput.value;
    const validationDiv = this.shadowRoot.querySelector(\`#email-validation-\${emailInput.id}\`);
    
    if (!validationDiv) return;
    
    // Email validation regex
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const isValid = emailRegex.test(email);
    
    // Update validation message and styling
    if (email.trim() === '') {
      validationDiv.className = 'mt-1 text-xs hidden';
      emailInput.style.borderColor = styling.primaryColor || '#3B82F6';
    } else if (isValid) {
      validationDiv.className = 'mt-1 text-xs text-green-600';
      validationDiv.textContent = '✓ Valid email address';
      emailInput.style.borderColor = '#10B981';
    } else {
      validationDiv.className = 'mt-1 text-xs text-red-600';
      validationDiv.textContent = 'Please enter a valid email address';
      emailInput.style.borderColor = '#EF4444';
    }
  }

  renderCallToAction(magnet) {
    const ctaTitle = magnet.type === "calculator" ? "Ready to Proceed?" :
                     magnet.type === "quiz" ? "Want to Learn More?" :
                     magnet.type === "checklist" ? "Continue Your Progress?" :
                     magnet.type === "assessment" ? "Get Detailed Analysis?" :
                     magnet.type === "document" ? "Document Uploaded!" :
                     "Ready to Continue?";
    
    const ctaDescription = magnet.type === "calculator" ? "Your calculation is complete! Use this information to make informed decisions." :
                          magnet.type === "quiz" ? "Your results are ready! Discover more insights and recommendations." :
                          magnet.type === "checklist" ? "Great progress! Continue with the remaining items to complete your checklist." :
                          magnet.type === "assessment" ? "Your assessment is complete! Get detailed recommendations and next steps." :
                          magnet.type === "document" ? "We will see your document and will contact you again soon." :
                          "Your results are ready! Take the next step to continue.";
    
    const ctaButtonText = magnet.type === "calculator" ? "Get Started Now" :
                          magnet.type === "quiz" ? "Learn More" :
                          magnet.type === "checklist" ? "Continue" :
                          magnet.type === "assessment" ? "View Details" :
                          magnet.type === "document" ? "Continue" :
                          "Continue";
    
    return '<div class="text-center">' +
           '<h4 class="text-lg font-semibold mb-2" style="color: #FFFFFF;">' + ctaTitle + '</h4>' +
           '<p class="text-sm opacity-90 mb-4" style="color: #FFFFFF;">' + ctaDescription + '</p>' +
                       '<button class="bg-black text-white font-medium py-3 px-6 rounded-lg hover:bg-gray-800 transition-colors cursor-pointer">' +
            ctaButtonText +
            '</button>' +
           '</div>';
  }


}

customElements.define('magnet-widget', MagnetWidget);
  `;

  return new NextResponse(widgetScript, {
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, immutable',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin'
    }
  });
} 