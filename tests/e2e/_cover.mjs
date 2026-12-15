import { chromium } from "playwright";
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
for (const c of ["what-you-can-do", "get-a-price", "list-your-business", "about"]) {
  await p.goto(`file:///home/claude/reels/cover.html?c=${c}`); await p.waitForTimeout(800); await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: `/home/claude/reels/final/cover-${c}.jpg`, type: "jpeg", quality: 92 }); console.log(c);
}
await b.close();
