const fs = require("fs");
const path = require("path");

const source = "校園太陽能板發電效能四格漫畫.md";
const outputDir = "輸出";
const outputFile = "校園太陽能板發電效能四格漫畫_排版.html";

function escapeHtml(value) {
  return value.replace(/[&<>"]/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
  })[char]);
}

function scenePrompt(title, text) {
  const combined = `${title} ${text}`;

  if (combined.includes("灰塵")) return "畫面提示：板面覆著灰塵，旁邊有發電量告示牌。";
  if (combined.includes("鳥糞")) return "畫面提示：白色鳥糞遮住太陽能板一角。";
  if (combined.includes("樹影") || combined.includes("樹枝")) return "畫面提示：樹枝或影子落在太陽能板上。";
  if (combined.includes("落葉") || combined.includes("葉子")) return "畫面提示：屋頂與板面散落葉子。";
  if (combined.includes("陰") || combined.includes("雲")) return "畫面提示：天空多雲，發電量曲線偏低。";
  if (combined.includes("下雨") || combined.includes("雨水")) return "畫面提示：雨滴落下，或雨後板面變乾淨。";
  if (combined.includes("太熱") || combined.includes("通風") || combined.includes("好悶")) return "畫面提示：太陽強烈，板下空氣流通或雜物移開。";
  if (combined.includes("接頭") || combined.includes("電線")) return "畫面提示：維修人員檢查電線接頭。";
  if (combined.includes("逆變器") || combined.includes("翻譯機")) return "畫面提示：逆變器設備亮起檢查燈號。";
  if (combined.includes("監控") || combined.includes("電腦")) return "畫面提示：電腦螢幕顯示今日發電比平常少。";
  if (combined.includes("裂痕") || combined.includes("破損")) return "畫面提示：太陽能板角落有裂痕，維修人員檢查。";
  if (combined.includes("鳥巢") || combined.includes("雜物")) return "畫面提示：屋頂雜物被安全移除。";
  if (combined.includes("施工") || combined.includes("材料")) return "畫面提示：施工材料造成影子，之後移到旁邊。";
  if (combined.includes("巡檢") || combined.includes("定期")) return "畫面提示：檢查表、工具箱與太陽能板。";
  if (combined.includes("排行榜") || combined.includes("發電量")) return "畫面提示：班級看板顯示每日發電排行榜。";

  return "畫面提示：校園屋頂太陽能板與師生互動。";
}

const markdown = fs.readFileSync(source, "utf8");
const sections = [...markdown.matchAll(/^##\s+(\d+)\.\s+(.+?)\r?\n([\s\S]*?)(?=^##\s+\d+\.\s+|\s*$)/gm)]
  .map((match) => ({
    number: match[1],
    title: match[2].trim(),
    panels: [...match[3].matchAll(/\|\s*第\s*(\d+)\s*格\s*\|\s*(.*?)\s*\|/g)]
      .map((panel) => ({
        number: panel[1],
        text: panel[2].replace(/\s+/g, " ").trim(),
      })),
  }));

if (sections.length === 0) {
  throw new Error(`No comic sections found in ${source}`);
}

fs.mkdirSync(outputDir, { recursive: true });

const pages = sections.map((section) => `
  <section class="page">
    <header>
      <div class="kicker">校園太陽能板發電效能四格漫畫</div>
      <h1>${escapeHtml(section.number)}. ${escapeHtml(section.title)}</h1>
    </header>
    <div class="comic-grid">
      ${section.panels.map((panel) => `
        <article class="panel">
          <div class="frame">
            <div class="number">${escapeHtml(panel.number)}</div>
            <div class="scene">${escapeHtml(scenePrompt(section.title, panel.text))}</div>
          </div>
          <p class="caption">${escapeHtml(panel.text)}</p>
        </article>
      `).join("")}
    </div>
    <footer>大南國小太陽能教育平台 | 四格漫畫排版稿</footer>
  </section>
`).join("");

const html = `<!doctype html>
<html lang="zh-Hant">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>校園太陽能板發電效能四格漫畫排版稿</title>
  <style>
    @page { size: A4; margin: 12mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: #e8edf0;
      color: #17202a;
      font-family: "Noto Sans TC", "Microsoft JhengHei", Arial, sans-serif;
    }
    .page {
      width: 210mm;
      min-height: 297mm;
      margin: 0 auto 16px;
      padding: 14mm 13mm 12mm;
      background: #fff;
      display: flex;
      flex-direction: column;
      page-break-after: always;
    }
    header {
      border-bottom: 3px solid #17202a;
      padding-bottom: 6mm;
      margin-bottom: 7mm;
    }
    .kicker {
      font-size: 11pt;
      color: #50616d;
      font-weight: 700;
      letter-spacing: 0;
    }
    h1 {
      margin: 2mm 0 0;
      font-size: 25pt;
      line-height: 1.2;
    }
    .comic-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      grid-template-rows: 1fr 1fr;
      gap: 7mm;
      flex: 1;
    }
    .panel {
      display: grid;
      grid-template-rows: 1fr auto;
      min-height: 99mm;
      break-inside: avoid;
    }
    .frame {
      position: relative;
      border: 3px solid #111820;
      border-radius: 2px;
      background:
        linear-gradient(to right, rgba(17, 24, 32, .12) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(17, 24, 32, .12) 1px, transparent 1px),
        #fbfdff;
      background-size: 12mm 12mm;
      min-height: 73mm;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 12mm 7mm 8mm;
    }
    .number {
      position: absolute;
      top: 0;
      left: 0;
      width: 14mm;
      height: 14mm;
      border-right: 3px solid #111820;
      border-bottom: 3px solid #111820;
      background: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18pt;
      font-weight: 900;
      line-height: 1;
    }
    .scene {
      max-width: 100%;
      text-align: center;
      font-size: 12pt;
      line-height: 1.45;
      color: #52616b;
    }
    .caption {
      margin: 2.5mm 0 0;
      min-height: 17mm;
      border: 2px solid #111820;
      border-radius: 2px;
      padding: 2.8mm 3.5mm;
      background: #fff;
      font-size: 11.5pt;
      line-height: 1.45;
      font-weight: 700;
      text-align: left;
    }
    footer {
      margin-top: 6mm;
      text-align: center;
      font-size: 10pt;
      color: #6c7880;
    }
    @media screen {
      .page { box-shadow: 0 8px 30px rgba(20, 30, 40, .18); }
    }
    @media print {
      body { background: #fff; }
      .page { margin: 0; box-shadow: none; }
    }
  </style>
</head>
<body>
${pages}
</body>
</html>`;

const target = path.join(outputDir, outputFile);
fs.writeFileSync(target, html, "utf8");

console.log(`Created ${target}`);
console.log(`Pages: ${sections.length}`);
