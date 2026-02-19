const fs = require('fs');
const path = require('path');
function scan(d, depth) {
  if (depth > 5) return;
  try {
    const items = fs.readdirSync(d);
    for (const i of items) {
      const full = path.join(d, i);
      if (i === 'link.exe') console.log(full);
      if (depth < 5) {
        try {
          const s = fs.statSync(full);
          if (s.isDirectory()) scan(full, depth + 1);
        } catch(e) {}
      }
    }
  } catch(e) {}
}
const pf = process.env.ProgramFiles || 'C:/Program Files';
scan(path.join(pf, 'Microsoft Visual Studio'), 0);
