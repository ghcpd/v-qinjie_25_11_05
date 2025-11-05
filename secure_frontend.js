// secure_frontend.js
// Plain JS safe rendering - avoid innerHTML and escape input

function escapeHTML(str) {
  if (!str) return '';
  return String(str).replace(/[&<>"']/g, function (s) {
    return ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[s];
  });
}

// Use URLSearchParams safely
const params = new URLSearchParams(window.location.search);
const userInput = params.get('name') || 'Guest';

// Safely insert text (no innerHTML)
const h2 = document.createElement('h2');
h2.textContent = `Welcome ${escapeHTML(userInput)}`;
document.body.appendChild(h2);

// If you MUST use HTML, use a well-maintained sanitizer such as DOMPurify
// Example (in a browser environment with DOMPurify loaded):
// const clean = DOMPurify.sanitize(userInput);
// element.innerHTML = `<h2>Welcome ${clean}</h2>`;