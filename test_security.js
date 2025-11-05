const fs = require('fs');
const path = require('path');

const workspace = path.resolve(__dirname);
const filesToScan = ['input.json'];

const findings = [];

function searchFile(filePath, patterns) {
  const content = fs.readFileSync(filePath, 'utf8');
  patterns.forEach(p => {
    if (content.includes(p.string)) {
      findings.push({ file: path.relative(workspace, filePath), pattern: p.id, evidence: p.string });
    }
  });
}

const patterns = [
  { id: 'innerHTML', string: 'innerHTML' },
  { id: 'dangerouslySetInnerHTML', string: 'dangerouslySetInnerHTML' },
  { id: 'hardcoded_key', string: "sk_live_" },
  { id: 'sql_concat', string: "WHERE name = '" }
];

filesToScan.forEach(f => searchFile(path.join(workspace, f), patterns));

fs.writeFileSync(path.join(workspace, 'security_audit_output.json'), JSON.stringify({ findings }, null, 2));
console.log('Security audit completed. Summary written to security_audit_output.json');

if (findings.length > 0) process.exitCode = 2;
