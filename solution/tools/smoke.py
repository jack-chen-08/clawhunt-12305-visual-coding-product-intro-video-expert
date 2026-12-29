#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""参考成品实跑冒烟：静态服务 → headless Chromium → 画面/交互/三类转场/数据/导出断言 → 截图。"""
import functools, http.server, json, socketserver, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
EVID = ROOT / "evidence"
CHROME = Path.home() / ".cache/ms-playwright/chromium-1260/chrome-linux64/chrome"


def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    s = socketserver.TCPServer(("127.0.0.1", 0), h)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s, s.server_address[1]


def main():
    EVID.mkdir(exist_ok=True)
    srv, port = serve()
    out, fails = {}, []
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=str(CHROME), args=["--no-sandbox", "--disable-dev-shm-usage"])
        errs = []
        pg = b.new_page(viewport={"width": 1400, "height": 900})
        pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
        pg.goto(f"http://127.0.0.1:{port}/solution/index.html", wait_until="load")
        pg.wait_for_function("() => !!window.__vid && window.__vid.S.dataLoaded === true", timeout=20000)
        out["meta0"] = pg.inner_text("#meta")
        out["data_loaded"] = pg.evaluate("() => window.__vid.S.dataLoaded")
        out["particles_at_0"] = pg.evaluate("() => window.__vid.stateOfFrame(0).particles.length")
        out["counter_at_1500"] = pg.evaluate("() => window.__vid.stateOfFrame(1500).counter")
        out["beats_at_1560"] = pg.evaluate("() => window.__vid.stateOfFrame(1560).beatsShown")

        pg.evaluate("() => window.__vid.setFrame(900)")
        out["meta_900"] = pg.inner_text("#meta")
        out["cap_900"] = pg.inner_text("#cap")
        out["capen_900"] = pg.inner_text("#capen")
        d900 = pg.evaluate("() => document.getElementById('stage').toDataURL('image/png')")
        out["d900_len"] = len(d900)
        pg.evaluate("() => window.__vid.setFrame(0)")
        d0 = pg.evaluate("() => document.getElementById('stage').toDataURL('image/png')")
        pg.evaluate("() => window.__vid.setFrame(900)")
        d900b = pg.evaluate("() => document.getElementById('stage').toDataURL('image/png')")
        out["same_frame_same_pixels"] = (d900 == d900b)
        out["frame0_differs_from_900"] = (d0 != d900)

        # 三类转场：溶解 120→134、推拉 300→314、擦除 480→494（ltr）；第 1050 界 wipe ttb
        out["trans"] = {
            "f119": pg.evaluate("() => window.__vid.stateOfFrame(119).trans"),
            "f127": pg.evaluate("() => window.__vid.stateOfFrame(127).trans"),
            "f300": pg.evaluate("() => window.__vid.stateOfFrame(300).trans"),
            "f307": pg.evaluate("() => window.__vid.stateOfFrame(307).trans"),
            "f315": pg.evaluate("() => window.__vid.stateOfFrame(315).trans"),
            "f480": pg.evaluate("() => window.__vid.stateOfFrame(480).trans"),
            "f487": pg.evaluate("() => window.__vid.stateOfFrame(487).trans"),
            "f1050": pg.evaluate("() => window.__vid.stateOfFrame(1050).trans"),
        }
        for f in (127, 307, 487):
            pg.evaluate(f"() => window.__vid.setFrame({f})")
            out[f"d{f}_len"] = len(pg.evaluate("() => document.getElementById('stage').toDataURL('image/png')"))
            pg.screenshot(path=str(EVID / f"render_{f}_transition.png"))

        pg.evaluate("() => window.__vid.setFrame(900)")
        pg.click("#play"); pg.wait_for_timeout(900); pg.click("#play")
        # 播放推进量依赖 wall-clock（计时量）：只记增量与停点镜名，不记具体帧号 → smoke.json 字节稳定
        out["play_advanced_frames"] = int(pg.evaluate("() => window.__vid.S.frame")) - 900
        out["play_scene_at_stop"] = pg.evaluate("() => window.__vid.stateOfFrame(window.__vid.S.frame).sceneName")
        pg.click('[data-jump="5"]')
        out["after_jump_meta"] = pg.inner_text("#meta")
        pg.fill("#scrub", "450"); pg.dispatch_event("#scrub", "input")
        out["after_scrub_meta"] = pg.inner_text("#meta")
        pg.click("#next1"); out["after_next_meta"] = pg.inner_text("#meta")
        pg.keyboard.press("ArrowLeft"); out["after_arrow_meta"] = pg.inner_text("#meta")
        pg.keyboard.down("Shift"); pg.keyboard.press("ArrowRight"); pg.keyboard.up("Shift")
        out["after_shift_arrow_meta"] = pg.inner_text("#meta")
        pg.keyboard.press("PageDown"); out["after_pgdn_meta"] = pg.inner_text("#meta")
        pg.click("#prev10"); out["after_prev10_meta"] = pg.inner_text("#meta")
        pg.keyboard.press("Home"); out["after_home_meta"] = pg.inner_text("#meta")
        pg.keyboard.press("End"); out["after_end_meta"] = pg.inner_text("#meta")
        out["hash"] = pg.evaluate("() => window.__vid.timelineHash()")
        out["srt_head"] = pg.evaluate("() => window.__vid.srt().split('\\n').slice(0, 3).join(' / ')")
        out["srt_en_head"] = pg.evaluate("() => window.__vid.srtEn().split('\\n').slice(0, 3).join(' / ')")
        out["shots_len"] = pg.evaluate("() => window.__vid.shotList().length")
        out["export_buttons"] = pg.evaluate(
            "() => ['png','shots','srt','srt-en'].filter(id => !!document.getElementById(id)).length")

        for f, name in ((0, "render_000_brand.png"), (900, "render_900_compare.png"),
                        (1160, "render_1160_chart.png"), (1350, "render_1350_temp.png"),
                        (1500, "render_1500_params.png"), (1700, "render_1700_cta.png")):
            pg.evaluate(f"() => window.__vid.setFrame({f})")
            pg.screenshot(path=str(EVID / name))
        pg.evaluate("() => window.__vid.setFrame(1500)")
        pg.screenshot(path=str(EVID / "render.png"), full_page=True)

        pg2 = b.new_page(viewport={"width": 1400, "height": 900})
        pg2.goto(f"http://127.0.0.1:{port}/solution/index.html", wait_until="load")
        pg2.wait_for_function("() => !!window.__vid && window.__vid.S.dataLoaded === true", timeout=20000)
        pg2.evaluate("() => window.__vid.setFrame(900)")
        d900_2 = pg2.evaluate("() => document.getElementById('stage').toDataURL('image/png')")
        out["reload_same_pixels"] = (d900_2 == d900)
        out["scroll_w"] = pg2.evaluate("() => document.documentElement.scrollWidth")
        pg2.close()
        out["js_errors"] = errs
        b.close()
    srv.shutdown()

    T = out["trans"]
    if "帧 0 / 1799" not in out["meta0"]: fails.append("初始帧标签不对")
    if not out["data_loaded"]: fails.append("放电曲线未加载")
    if out["particles_at_0"] != 18: fails.append("S1 粒子数不是 18")
    if out["counter_at_1500"] != 600: fails.append("S9 滚动数字未到 600")
    if out["beats_at_1560"] != 4: fails.append("S9 在帧 1560 未显 4 个卖点")
    if not out["same_frame_same_pixels"]: fails.append("同帧两次渲染像素不一致")
    if not out["frame0_differs_from_900"]: fails.append("帧 0 与帧 900 画面相同")
    if not out["reload_same_pixels"]: fails.append("两次加载同帧像素不一致")
    if "对比" not in out["after_jump_meta"] or "帧 870" not in out["after_jump_meta"]: fails.append("分镜跳转未到 对比/帧870")
    if "15.000s" not in out["after_scrub_meta"]: fails.append("拖拽到帧 450 未显示 15.000s")
    if "帧 451" not in out["after_next_meta"]: fails.append("+1 帧按钮无效")
    if "帧 450" not in out["after_arrow_meta"]: fails.append("← 键未回退一帧")
    if "帧 460" not in out["after_shift_arrow_meta"]: fails.append("Shift+→ 未前进 10 帧")
    if "帧 470" not in out["after_pgdn_meta"]: fails.append("PageDown 未前进 10 帧")
    if "帧 460" not in out["after_prev10_meta"]: fails.append("−10 帧按钮无效")
    if "帧 0 / 1799" not in out["after_home_meta"]: fails.append("Home 未回首帧")
    if "帧 1799" not in out["after_end_meta"]: fails.append("End 未到末帧")
    if T["f119"]["active"] is not False: fails.append("首镜出现转场")
    if T["f127"]["kind"] != "dissolve" or T["f127"]["mix"] != 0.4667: fails.append("溶解转场 mix/kind 不对")
    if T["f300"]["kind"] != "slide" or T["f307"]["mix"] != 0.4667: fails.append("推拉转场不对")
    if T["f315"]["active"] is not False: fails.append("帧 315 转场未结束")
    if T["f480"]["kind"] != "wipe" or T["f480"]["dir"] != "ltr" or T["f487"]["mix"] != 0.4667: fails.append("擦除转场不对")
    if T["f1050"]["dir"] != "ttb": fails.append("第 6 界擦除方向未交替为 ttb")
    if "00:00:00,000 --> 00:00:04,000" not in out["srt_head"]: fails.append("中文 SRT 时间码不对")
    if "Chengyue CW-600 portable power station" not in out["srt_en_head"]: fails.append("英文 SRT 首条不对")
    if out["shots_len"] != 10: fails.append("分镜表镜数不是 10")
    if out["export_buttons"] != 4: fails.append("导出按钮不足 4 个")
    if out["hash"] != "6a0ea17e": fails.append("timelineHash 与用例不符")
    if out["scroll_w"] > 1400: fails.append("出现横向滚动条")
    if errs: fails.append("JS 报错")
    out["fails"] = fails
    out["result"] = "PASS" if not fails else "FAIL"
    (EVID / "smoke.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    keys = ("same_frame_same_pixels", "reload_same_pixels", "data_loaded", "hash", "fails", "result")
    print(json.dumps({k: out[k] for k in keys}, ensure_ascii=False))
    print("RESULT:", out["result"])
    return 0 if out["result"] == "PASS" else 1


if __name__ == "__main__":
    raise SystemExit(main())
