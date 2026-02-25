// Fix double-encoded UTF-8: file was read as Latin-1 then written as UTF-8
// Result: bytes like [0xC3, 0xA2] (UTF-8 for â) became chars 'Ã' + '¢' stored as UTF-8
// Fix: read file as UTF-8 -> encode each char back to Latin-1 bytes -> decode as UTF-8
const fs = require('fs');
const files = [
    'f:\\smbweb test\\ToeicAI\\src\\pages\\Speaking.tsx',
    'f:\\smbweb test\\ToeicAI\\src\\pages\\Writing.tsx',
];

for (const filePath of files) {
    const content = fs.readFileSync(filePath, 'utf8');
    // Convert: treat the string as if each char is a Latin-1 byte, re-decode as UTF-8
    const bytes = Buffer.from(content, 'latin1');
    const fixed = bytes.toString('utf8');
    // Sanity check: if fixed has fewer replacement chars, it worked
    const badBefore = (content.match(/Ã|Ä|Æ|Â/g) || []).length;
    const badAfter = (fixed.match(/Ã|Ä|Æ|Â/g) || []).length;
    console.log(filePath.split('\\').pop(), '| bad chars before:', badBefore, '-> after:', badAfter);
    if (badAfter < badBefore) {
        fs.writeFileSync(filePath, fixed, 'utf8');
        console.log('  => FIXED and saved');
    } else {
        console.log('  => No improvement, skipping');
    }
}
