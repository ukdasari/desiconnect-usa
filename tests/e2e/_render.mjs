import { chromium } from "playwright";
import { spawn } from "node:child_process";
const [,, reel, mode, ...times] = process.argv;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
await p.goto(`file:///home/claude/reels/reel.html?reel=${reel}`);
await p.waitForFunction(() => window.READY);
await p.waitForTimeout(300);
const D = await p.evaluate(() => window.DURATION);
if (mode === "frames") {
  for (const t of times) { await p.evaluate((t) => window.renderAt(t), +t); await p.screenshot({ path: `/tmp/f-${reel}-${t}.jpg`, type: "jpeg", quality: 85 }); }
} else {
  const out = `/home/claude/reels/out/${reel}.tmp.mp4`;
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", "30", "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", "-r", "30", "-movflags", "+faststart", out], { stdio: ["pipe", "inherit", "inherit"] });
  const N = Math.round(D * 30);
  for (let i = 0; i < N; i++) {
    await p.evaluate((t) => window.renderAt(t), i / 30);
    const buf = await p.screenshot({ type: "jpeg", quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
  }
  ff.stdin.end();
  const code = await new Promise((r) => ff.on("close", r));
  console.log(reel, "frames", N, "exit", code);
}
await b.close();
