// 交互层：唯一可变状态是整数 S.frame（外加 dataLoaded 布尔）；画面永远是 stateOfFrame(S.frame) 的纯函数输出。
// 播放只按 requestAnimationFrame 推进帧号（不累加画面状态），拖拽/跳镜/±1/±10/Home/End 都只改 S.frame。
import {
  FPS, FRAMES, SCENES, stateOfFrame, checksum, timelineHash, srt, srtEn, shotList,
  parseCurveCsv, initCurve, curveLoaded, curveSeries,
} from "./timeline.mjs";
import { draw } from "./render.mjs";

const cv = document.getElementById("stage");
const ctx = cv.getContext("2d");
const META = document.getElementById("meta");
const CAP = document.getElementById("cap");
const CAPEN = document.getElementById("capen");
const SCRUB = document.getElementById("scrub");
const PLAY = document.getElementById("play");

export const S = { frame: 0, dataLoaded: false };
let timer = null, t0 = 0, f0 = 0;

export function paint() {
  const st = stateOfFrame(S.frame);
  draw(ctx, cv.width, cv.height, st);
  META.textContent = `帧 ${S.frame} / ${FRAMES - 1} · ${st.t.toFixed(3)}s · S${String(st.sceneIndex + 1).padStart(2, "0")} ${st.sceneName} · 卖点 ${st.beatsShown}/${st.beatsTotal} · 转场 ${st.trans.active ? `${st.trans.kind} ${st.trans.mix}` : "—"}`;
  CAP.textContent = st.caption || "（无字幕）";
  CAPEN.textContent = st.captionEn || "";
  SCRUB.value = String(S.frame);
  return st;
}

export function setFrame(f) {
  const n = Math.round(Number(f) || 0);
  S.frame = Math.max(0, Math.min(FRAMES - 1, n));
  return paint();
}
export const step = (d) => setFrame(S.frame + d);

export function pause() {
  if (timer !== null) cancelAnimationFrame(timer);
  timer = null; PLAY.textContent = "播放";
}
export function play() {
  if (timer !== null) return;
  if (S.frame >= FRAMES - 1) S.frame = 0;
  t0 = performance.now(); f0 = S.frame;
  PLAY.textContent = "暂停";
  const tick = (now) => {
    setFrame(f0 + Math.floor(((now - t0) / 1000) * FPS));
    if (S.frame >= FRAMES - 1) pause(); else timer = requestAnimationFrame(tick);
  };
  timer = requestAnimationFrame(tick);
}

function download(name, text, type = "text/plain;charset=utf-8") {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(new Blob([text], { type }));
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

document.getElementById("png").onclick = () => {
  const a = document.createElement("a");
  a.download = `cw600_frame_${String(S.frame).padStart(4, "0")}.png`;
  a.href = cv.toDataURL("image/png"); document.body.appendChild(a); a.click(); a.remove();
};
document.getElementById("shots").onclick = () =>
  download("12305_shots.json", JSON.stringify({ fps: FPS, frames: FRAMES, hash: timelineHash(), shots: shotList() }, null, 1), "application/json");
document.getElementById("srt").onclick = () => download("12305_字幕_zh.srt", srt());
document.getElementById("srt-en").onclick = () => download("12305_字幕_en.srt", srtEn());

PLAY.onclick = () => (timer === null ? play() : pause());
document.getElementById("prev1").onclick = () => step(-1);
document.getElementById("next1").onclick = () => step(1);
document.getElementById("prev10").onclick = () => step(-10);
document.getElementById("next10").onclick = () => step(10);
document.getElementById("first").onclick = () => setFrame(0);
document.getElementById("last").onclick = () => setFrame(FRAMES - 1);
SCRUB.max = String(FRAMES - 1);
SCRUB.oninput = () => setFrame(SCRUB.value);
document.querySelectorAll("[data-jump]").forEach((b) => {
  b.onclick = () => setFrame(SCENES[Number(b.dataset.jump)].start * FPS);
});

window.addEventListener("keydown", (e) => {
  const k = e.key;
  if (k === "ArrowRight") { step(e.shiftKey ? 10 : 1); e.preventDefault(); }
  else if (k === "ArrowLeft") { step(e.shiftKey ? -10 : -1); e.preventDefault(); }
  else if (k === "PageDown") { step(10); e.preventDefault(); }
  else if (k === "PageUp") { step(-10); e.preventDefault(); }
  else if (k === "Home") { setFrame(0); e.preventDefault(); }
  else if (k === "End") { setFrame(FRAMES - 1); e.preventDefault(); }
  else if (k === " ") { timer === null ? play() : pause(); e.preventDefault(); }
});

async function loadData() {
  try {
    const res = await fetch(`../inputs/${encodeURIComponent("放电曲线.csv")}`);
    initCurve(parseCurveCsv(await res.text()));
    S.dataLoaded = curveLoaded();
  } catch (err) { console.error(err); }
  paint();
}

window.__vid = {
  S, FRAMES, stateOfFrame, checksum, timelineHash, srt, srtEn, shotList, curveSeries,
  setFrame, step, paint, play, pause,
};
paint();
loadData();
