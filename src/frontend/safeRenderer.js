// Secure frontend rendering to avoid XSS
// - decode URL safely
// - place user input in textContent (not innerHTML)
// - validate and sanitize when needed

export function renderWelcomeFromQuery(locationSearch, rootEl) {
  // Obtain the `name` parameter safely
  const params = new URLSearchParams(locationSearch);
  const name = params.get('name') || 'Guest';

  // Basic validation: limit length and strip control characters
  const safeName = String(name).slice(0, 128).replace(/[\x00-\x1F\x7F]/g, '');

  // Use textContent to prevent HTML interpretation
  const container = rootEl || document.getElementById('root') || document.body;
  const h2 = document.createElement('h2');
  h2.textContent = `Welcome ${safeName}`; // safe assignment
  // Clear previous content safely
  while (container.firstChild) container.removeChild(container.firstChild);
  container.appendChild(h2);
}

// Optional: If you MUST render sanitized HTML, use a library like DOMPurify.
// Example (uncomment if DOMPurify is available):
// import DOMPurify from 'dompurify';
// h2.innerHTML = DOMPurify.sanitize(`<span>${safeName}</span>`);
