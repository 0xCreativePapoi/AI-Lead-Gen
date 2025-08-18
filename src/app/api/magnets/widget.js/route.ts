import { NextResponse } from "next/server";

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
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
    this.isGated = true; // Start gated by default
    this.isCalculating = false;
    this.values = {};
    this.result = null;
    this.storedContactInfo = null; // Store contact info for gate-before access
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
        .text-gray-500 { color: #ffffff; /* Force white for right panel */ }
        .text-gray-400 { color: #ffffff; /* Force white for right panel */ }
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
          .dark-text-gray-400 { color: #ffffff; /* Force white for right panel */ }
          .dark-bg-yellow-900-20 { background-color: rgba(120, 113, 108, 0.2); }
          .dark-border-yellow-800 { border-color: #92400e; }
          .dark-text-yellow-200 { color: #fde68a; }
          .dark-bg-gray-950 { background-color: #030712; }
        }
        
        /* Borders and Shadows */
        .rounded-2xl { border-radius: 1rem; }
        .rounded-lg { border-radius: 0.5rem; }
        .border { border-width: 1px; }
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
        .border-blue-200 { border-color: #bfdbfe; }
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
    console.log('MagnetWidget: Magnet:', magnet);
    console.log('MagnetWidget: Is gated:', this.isGated);
    
    if (this.isMagnetGated(magnet) && magnet.gatingStrategy?.type === "gate-before" && this.isGated) {
      console.log('MagnetWidget: Rendering Gate Before Access form');
      this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderGateBeforeForm(magnet, magnetId, userId, baseUrl);
      this.addEventListeners(magnet, magnetId, userId, baseUrl);
    } else if (this.isMagnetGated(magnet) && magnet.gatingStrategy?.type === "gate-output" && this.isGated) {
      console.log('MagnetWidget: Rendering magnet with gated results');
      this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderMagnetWithGatedResults(magnet, magnetId, userId, baseUrl);
      this.addEventListeners(magnet, magnetId, userId, baseUrl);
    } else {
      console.log('MagnetWidget: Rendering normal magnet');
      this.shadowRoot.querySelector('.magnet-container').innerHTML = this.renderNormalMagnet(magnet, magnetId, userId, baseUrl);
      this.addEventListeners(magnet, magnetId, userId, baseUrl);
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
      this.renderMagnet(magnet, magnetId, userId, baseUrl);
    } catch (error) {
      console.error('Error submitting lead:', error);
      // Still unlock the magnet even if lead submission fails
      this.isGated = false;
      this.renderMagnet(magnet, magnetId, userId, baseUrl);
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
        
        // Re-render the magnet
        this.renderMagnet(magnet, magnetId, userId, baseUrl);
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
    return magnet.gatingStrategy && (magnet.gatingStrategy.type === "gate-before" || magnet.gatingStrategy.type === "gate-output");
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
              <div class="rounded-2xl p-8 shadow-theme-xs" style="
                background-color: \${styling.backgroundColor};
                border-radius: \${styling.borderRadius}px;
                font-family: \${styling.fontFamily};
              ">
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
            <label class="block text-sm font-medium mb-1" style="color: \${styling.textColor}">
              \${field.label}
              \${field.required ? '<span class="text-red-500 ml-1">*</span>' : ''}
            </label>
            <input
              type="\${field.type}"
              id="\${field.id}"
              placeholder="\${field.placeholder}"
              \${field.required ? 'required' : ''}
                             \${field.type === 'email' ? 'onchange="this.closest(\\'.magnet-widget\\').validateEmail(this)"' : ''}
              class="w-full rounded-lg border px-3 py-2 text-sm focus-ring-2 focus-ring-opacity-50 outline-none transition-all"
              style="
                border: 1px solid \${styling.primaryColor};
                background-color: \${styling.backgroundColor};
                color: #808080;
              "
            />
            \${field.type === 'email' ? \`
              <div id="email-validation-\${field.id}" class="mt-1 text-xs hidden"></div>
            \` : ''}
          </div>
        \`).join('')}
        
        <button
          type="submit"
          class="w-full px-4 py-3 text-white rounded-lg font-medium cursor-pointer mt-6 hover-scale"
          style="
            background-color: \${buttonColor}; 
            border: 1px solid \${buttonColor};
            transition: all 0.2s ease-in-out;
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
      
      // For gate-before access, we already have contact info, so just save question-answers
      if (this.storedContactInfo) {
        console.log('MagnetWidget: Gate-before access detected, updating existing lead');
        this.handleGateBeforeContinue(magnet, magnetId, userId, baseUrl);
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
      // For gate-before access, DON'T save lead yet - just store contact info
      if (magnet.gatingStrategy?.type === "gate-before") {
        this.storedContactInfo = leadData;
        console.log('MagnetWidget: Stored contact info for gate-before access:', leadData);
        console.log('⚠️ NO LEAD SAVED YET - waiting for user to complete magnet and click continue');
        
        // Unlock the magnet without saving lead
        this.isGated = false;
        this.renderMagnet(magnet, magnetId, userId, baseUrl);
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