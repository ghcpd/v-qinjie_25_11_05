// Safe vanilla JS example avoiding innerHTML and escaping user input
function getQueryParam(name) {
  const params = new URLSearchParams(window.location.search);
  return params.get(name) || '';
}

function escapeHtml(str) {
  return str.replace(/[&<>'"`=\/]/g, function (s) {
    return ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;',
      '`': '&#96;',
      '=': '&#61;',
      '/': '&#47;'
    })[s];
  });
}

const userInput = getQueryParam('name');
const safe = escapeHtml(userInput);
const h2 = document.createElement('h2');
h2.textContent = `Welcome ${safe}`;
document.body.appendChild(h2);

// React recommended pattern (JSX): <h2>Welcome {userInput}</h2>
// Do not use dangerouslySetInnerHTML with untrusted content.
