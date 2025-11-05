// Secure frontend replacement for XSS issue
// Use URLSearchParams and safe text insertion
const params = new URLSearchParams(window.location.search);
const userInput = params.get('name') || 'Guest';
// Create a text node to avoid XSS and avoid injecting raw HTML directly into the DOM
const h2 = document.createElement('h2');
h2.textContent = `Welcome ${userInput}`;
document.body.appendChild(h2);

// If using React, use JSX and let React escape for you:
// <h2>{userInput}</h2> // React escapes by default
