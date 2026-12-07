const fs = require("fs");
const dir = ".cloud-attachments";
const file = "d55a7d448e7c6d75c11650a4d848a4289647ee3ea32c35fa44c27a811a654110.txt";
let text = fs.readFileSync(`${dir}/${file}`, "utf8");
text = text.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
text = text.replace(/\\n/g, "\n").replace(/\\"/g, '"');

const i = text.indexOf('"landMeta"');
console.log("count landMeta:", (text.match(/"landMeta"/g) || []).length);
console.log(text.slice(Math.max(0, i - 200), i + 600).replace(/\s+/g, " "));
