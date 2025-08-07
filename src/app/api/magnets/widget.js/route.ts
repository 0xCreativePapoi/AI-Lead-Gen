import { NextResponse } from "next/server";

export async function GET() {
  const widgetScript = `
class MagnetWidget extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  connectedCallback() {
    const magnetId = this.getAttribute('magnet-id');
    const userId = this.getAttribute('user-id');
    
    // Determine the base URL - handle both localhost and production
    let baseUrl = window.location.origin;
    if (baseUrl === 'null' || baseUrl === 'file://') {
      // If opened as file, default to localhost
      baseUrl = 'http://localhost:3003';
    }
    
    console.log('MagnetWidget: Base URL:', baseUrl);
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
        .magnet-container {
          background: white;
          border-radius: 8px;
          padding: 24px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }
        .loading {
          text-align: center;
          padding: 40px;
          color: #6b7280;
        }
        .error {
          text-align: center;
          padding: 40px;
          color: #ef4444;
        }
        .magnet-content {
          width: 100%;
        }
        .lead-form {
          background: #f3f4f6;
          border-radius: 8px;
          padding: 20px;
          margin: 20px 0;
        }
        .lead-form input, .lead-form textarea {
          width: 100%;
          padding: 12px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          margin: 8px 0;
          font-size: 14px;
        }
        .lead-form button {
          background: #3b82f6;
          color: white;
          padding: 12px 24px;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          font-size: 14px;
          font-weight: 500;
        }
        .lead-form button:hover {
          background: #2563eb;
        }
        .magnet-result {
          background: #ecfdf5;
          border: 1px solid #10b981;
          border-radius: 8px;
          padding: 16px;
          margin: 16px 0;
        }
        .magnet-result h3 {
          color: #065f46;
          margin: 0 0 8px 0;
        }
        .magnet-result p {
          color: #047857;
          margin: 0;
        }
        .debug-info {
          background: #fef3c7;
          border: 1px solid #f59e0b;
          border-radius: 4px;
          padding: 8px;
          margin: 8px 0;
          font-size: 12px;
          color: #92400e;
        }
      </style>
      <div class="magnet-container">
        <div class="loading">Loading magnet...</div>
        <div class="debug-info">
          Base URL: \${baseUrl}<br>
          Magnet ID: \${magnetId}<br>
          User ID: \${userId}
        </div>
      </div>
    \`;
    
    this.loadMagnet(magnetId, userId, baseUrl, sampleLeadForms);
  }

  async loadMagnet(magnetId, userId, baseUrl, sampleLeadForms) {
    try {
      console.log('MagnetWidget: Attempting to fetch magnet from:', \`\${baseUrl}/api/magnets/embed/\${magnetId}\`);
      
      const response = await fetch(\`\${baseUrl}/api/magnets/embed/\${magnetId}\`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        mode: 'cors'
      });
      
      console.log('MagnetWidget: Response status:', response.status);
      
      if (!response.ok) {
        throw new Error(\`HTTP \${response.status}: \${response.statusText}\`);
      }
      
      const data = await response.json();
      console.log('MagnetWidget: Response data:', data);
      
      if (!data.success) {
        this.showError('Magnet not found');
        return;
      }
      
      const magnet = data.magnet.content;
      // Add lead forms to magnet if not present
      if (!magnet.leadForms) {
        magnet.leadForms = sampleLeadForms;
      }
      this.renderMagnet(magnet, magnetId, userId, baseUrl);
    } catch (error) {
      console.error('MagnetWidget: Error loading magnet:', error);
      this.showError(\`Failed to load magnet: \${error.message}\`);
    }
  }

  renderMagnet(magnet, magnetId, userId, baseUrl) {
    const container = this.shadowRoot.querySelector('.magnet-container');
    
    if (magnet.gatingStrategy && magnet.gatingStrategy.type !== 'no-gate') {
      // Show lead capture form first
      container.innerHTML = \`
        <div class="lead-form">
          <h3>Get Your Results</h3>
          <p>Enter your details to access the \${magnet.title}</p>
          <form id="lead-form">
            <input type="email" placeholder="Email" required>
            <input type="text" placeholder="Name" required>
            <button type="submit">Get Results</button>
          </form>
        </div>
      \`;
      
      const form = container.querySelector('#lead-form');
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleLeadSubmission(magnet, magnetId, userId, baseUrl, form);
      });
    } else {
      // Show magnet directly
      this.showMagnetContent(magnet, magnetId, userId, baseUrl);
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
      await fetch(\`\${baseUrl}/api/leads\`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          magnetId: magnetId,
          data: { inputs: leadData }
        })
      });
      
      // Show magnet content
      this.showMagnetContent(magnet, magnetId, userId, baseUrl);
    } catch (error) {
      console.error('Error submitting lead:', error);
      this.showMagnetContent(magnet, magnetId, userId, baseUrl);
    }
  }

  showMagnetContent(magnet, magnetId, userId, baseUrl) {
    const container = this.shadowRoot.querySelector('.magnet-container');
    
    // Render magnet based on type
    let content = \`<h2>\${magnet.title}</h2>\`;
    
    if (magnet.type === 'calculator') {
      content += this.renderCalculator(magnet);
    } else if (magnet.type === 'quiz') {
      content += this.renderQuiz(magnet);
    } else {
      content += \`<p>\${magnet.description}</p>\`;
    }
    
    container.innerHTML = content;
    
    // Add event listeners for form submission
    const form = container.querySelector('form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleMagnetSubmission(magnet, magnetId, userId, baseUrl, form);
      });
    }
  }

  renderCalculator(magnet) {
    let html = '<form id="calculator-form">';
    magnet.fields.forEach(field => {
      html += \`
        <div style="margin: 16px 0;">
          <label>\${field.label}</label>
          <input type="\${field.type}" name="\${field.name}" required>
        </div>
      \`;
    });
    html += '<button type="submit">Calculate</button></form>';
    return html;
  }

  renderQuiz(magnet) {
    let html = '<form id="quiz-form">';
    magnet.fields.forEach(field => {
      html += \`
        <div style="margin: 16px 0;">
          <label>\${field.label}</label>
          <select name="\${field.name}" required>
            \${field.options.map(opt => \`<option value="\${opt.value}">\${opt.label}</option>\`).join('')}
          </select>
        </div>
      \`;
    });
    html += '<button type="submit">Get Results</button></form>';
    return html;
  }

  async handleMagnetSubmission(magnet, magnetId, userId, baseUrl, form) {
    const formData = new FormData(form);
    const inputs = {};
    for (let [key, value] of formData.entries()) {
      inputs[key] = value;
    }
    
    try {
      // Submit result
      const response = await fetch(\`\${baseUrl}/api/leads\`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          magnetId: magnetId,
          data: { inputs }
        })
      });
      
      // Show result
      this.showResult(magnet, inputs);
    } catch (error) {
      console.error('Error submitting result:', error);
      this.showResult(magnet, inputs);
    }
  }

  showResult(magnet, inputs) {
    const container = this.shadowRoot.querySelector('.magnet-container');
    
    // Simple result calculation (you can enhance this)
    let result = '<div class="magnet-result">';
    result += '<h3>Your Results</h3>';
    result += '<p>Thank you for using our calculator!</p>';
    result += '<p>Your inputs: ' + Object.values(inputs).join(', ') + '</p>';
    result += '</div>';
    
    container.innerHTML = result;
  }

  showError(message) {
    const container = this.shadowRoot.querySelector('.magnet-container');
    container.innerHTML = \`<div class="error">\${message}</div>\`;
  }
}

customElements.define('magnet-widget', MagnetWidget);
  `;

  return new NextResponse(widgetScript, {
    headers: {
      'Content-Type': 'application/javascript',
      'Cache-Control': 'public, max-age=3600',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  });
} 