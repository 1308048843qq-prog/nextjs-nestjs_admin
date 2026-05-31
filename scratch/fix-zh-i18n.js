const fs = require('fs');
const path = require('path');

const zhPath = path.join(__dirname, '../apps/web/src/i18n/locales/zh.json');
const zh = JSON.parse(fs.readFileSync(zhPath, 'utf8'));

let count = 0;
for (const [key, value] of Object.entries(zh)) {
  if (value === '') {
    zh[key] = key;
    count++;
  }
}

fs.writeFileSync(zhPath, JSON.stringify(zh, null, 2) + '\n', 'utf8');
console.log(`Successfully restored ${count} empty translation keys in zh.json to their original values.`);
