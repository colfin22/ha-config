/* cctv-page-card — the CCTV tab as ONE card like the Alarm tab (his 02-12 pages plan, built from the accepted Pages mock).
 * Source ~/homelab/cctv-page-mock/card/cctv-page-card.src.js -> gen.py -> /config/www/cctv-page-card.js (resource ?v=N, bump on every edit).
 * Draws the Alarm-style banner, then hosts his existing cards UNCHANGED (configs verbatim from the old CCTV sections):
 *   desktop: cctv-card (left) | cctv-where-card (right), cctv-strip-card underneath;  phone: cctv-card only (as before).
 * Their own box is dropped with an extra stylesheet added to each card (adoptedStyleSheets, so their own renders keep it).
 * Banner: N alerts today · detections · busiest hour · each camera's last alert — the same Frigate reviews query as cctv-strip-card.
 */
const CP_VERSION = "1";
const CP_CAM = "M18 10.48V6C18 4.9 17.1 4 16 4H4C2.9 4 2 4.9 2 6V18C2 19.1 2.9 20 4 20H16C17.1 20 18 19.1 18 18V13.52L22 17.5V6.5L18 10.48Z";
const CP_CHILD_CSS = { desktop: `ha-card{background:none!important;border:0!important;border-radius:0!important;box-shadow:none!important}
.grid ha-card,.tile ha-card{padding:0!important}
.strip{column-gap:0!important;grid-template-columns:minmax(0,1164fr) minmax(0,566fr)!important}
.card{background:none!important;border:0!important;border-radius:0!important;padding:18px 20px!important}
.strip>.card:first-child{border-right:1px solid var(--bd)!important}
`, phone: `ha-card{background:none!important;border:0!important;border-radius:0!important;box-shadow:none!important}
.grid{grid-template-columns:repeat(var(--cols,3),minmax(0,1fr))!important}
.tile{min-width:0}
` };
const CP_CAMS = [["Doorbell", "Doorbell"], ["Front_Van", "Front Van"], ["Front_Car", "Front Car"], ["Rear_Door", "Rear Door"], ["Rear_Shed", "Rear Shed"]];
const CP_CSS = `
:host{--p-deep:var(--secondary-background-color,#0e1420);--p-ink:var(--primary-text-color,#e8eef7);--p-sec:var(--secondary-text-color,#7d8aa6);--p-bd:var(--divider-color,#1d2740);--cy:#35c9e6;display:block}
.lt{--cy:#0a7fa0}
*{box-sizing:border-box}
ha-card#w{overflow:hidden;color:var(--p-ink);container-type:inline-size}
.hero{display:flex;align-items:center;gap:18px;padding:18px 22px;border-bottom:1px solid var(--p-bd);background:linear-gradient(90deg,rgba(53,201,230,.08),transparent 60%)}
.shield{width:54px;height:54px;flex:none;border-radius:50%;display:grid;place-items:center;border:2px solid var(--cy);color:var(--cy)}
.ht{font-size:22px;font-weight:500}
.hs{color:var(--p-sec);margin-top:2px}
.hchips{margin-left:auto;display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}
.hchip{display:flex;align-items:center;gap:6px;background:var(--p-deep);border:1px solid var(--p-bd);border-radius:999px;padding:6px 12px;font-size:13px;color:var(--p-sec)}
.hchip b{color:var(--p-ink);font-weight:500}
.ph .hero{padding:12px 14px;gap:12px;align-items:flex-start;min-height:139px}
.ph .shield{width:42px;height:42px}
.ph .ht{font-size:18px}.ph .hs{font-size:12.5px}
.ph .hchips{margin:8px 0 0;justify-content:flex-start;gap:6px}
.ph .hchip{font-size:11.5px;padding:2px 9px}
.top{display:grid;grid-template-columns:minmax(0,1164fr) minmax(0,566fr)}.top>div{min-width:0}.top>div:first-child{border-right:1px solid var(--p-bd)}
.bot{border-top:1px solid var(--p-bd)}
`;
class CctvPageCard extends HTMLElement {
  setConfig(c) {
    if (!c || !c.main) throw new Error("cctv-page-card: 'main' (the cctv-card config) is required");
    this._c = Object.assign({ layout: "desktop", instance_id: "frigate" }, c); this._els = []; if (this._root) this._build();
  }
  getCardSize() { return 14; }
  getGridOptions() { return { columns: "full" }; }
  set hass(h) {
    const first = !this._hass; this._hass = h;
    if (!this._root) { this._root = this.attachShadow({ mode: "open" }); this._build(); }
    this._els.forEach((e) => { if (e) e.hass = h; });
    const sig = CP_CAMS.map(([k]) => (h.states["image.cctv_last_alert_" + k.toLowerCase()] || {}).state).join("|");
    if (first || sig !== this._sig) { this._sig = sig; this._load(); }
    this._theme();
  }
  connectedCallback() { this._t = setInterval(() => this._load(), 5 * 60000); }
  disconnectedCallback() { clearInterval(this._t); }
  _theme() {
    const ink = getComputedStyle(this).getPropertyValue("--primary-text-color").trim(), m = ink.match(/^#?([0-9a-f]{6})$/i);
    const lum = m ? parseInt(m[1].slice(0, 2), 16) * .299 + parseInt(m[1].slice(2, 4), 16) * .587 + parseInt(m[1].slice(4, 6), 16) * .114 : 255;
    const w = this._root && this._root.getElementById("w"); if (w) w.classList.toggle("lt", lum < 128);
  }
  _build() {
    const ph = this._c.layout === "phone", sz = ph ? 22 : 28;
    const tx = '<div class="ht" id="ht">Alerts today</div><div class="hs" id="hs"></div>', ch = '<div class="hchips" id="hchips"></div>';
    this._root.innerHTML = `<style>${CP_CSS}</style><ha-card class="${ph ? "ph" : "dk"}" id="w"><div class="hero"><div class="shield"><svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="currentColor"><path d="${CP_CAM}"/></svg></div>`
      + (ph ? `<div style="flex:1;min-width:0">${tx}${ch}</div></div>` : `<div>${tx}</div>${ch}</div>`)
      + (ph ? '<div id="s0"></div>' : '<div class="top"><div id="s0"></div><div id="s1"></div></div><div class="bot" id="s2"></div>') + "</ha-card>";
    const cfgs = ph ? [this._c.main] : [this._c.main, this._c.side, this._c.bottom];
    const sheet = new CSSStyleSheet(); sheet.replaceSync(CP_CHILD_CSS[ph ? "phone" : "desktop"]);
    this._els = [];
    (async () => {
      const helpers = await window.loadCardHelpers();
      cfgs.forEach((cfg, i) => {
        if (!cfg) return; const el = helpers.createCardElement(cfg); this._els[i] = el; if (this._hass) el.hass = this._hass;
        this._root.getElementById("s" + i).appendChild(el);
        let n = 0; const add = () => { if (el.shadowRoot) { if (!el.shadowRoot.adoptedStyleSheets.includes(sheet)) el.shadowRoot.adoptedStyleSheets = [...el.shadowRoot.adoptedStyleSheets, sheet]; } else if (n++ < 50) setTimeout(add, 200); }; add();
      });
    })();
    this._theme();
  }
  async _load() {
    if (!this._hass || !this._root) return; const d0 = new Date(); d0.setHours(0, 0, 0, 0);
    let r; try { r = await this._hass.callWS({ type: "frigate/reviews/get", instance_id: this._c.instance_id, after: Math.floor(d0.getTime() / 1000), limit: 3000 }); if (typeof r === "string") r = JSON.parse(r); } catch (e) { return; }
    if (!Array.isArray(r)) return;
    const p2 = (n) => String(n).padStart(2, "0"), hm = (d) => p2(d.getHours()) + ":" + p2(d.getMinutes());
    const today = r.filter((x) => x.start_time * 1000 >= d0.getTime()), al = today.filter((x) => x.severity === "alert"), de = today.filter((x) => x.severity === "detection");
    const hrs = Array(24).fill(0); al.forEach((x) => hrs[new Date(x.start_time * 1000).getHours()]++); const bh = hrs.indexOf(Math.max(...hrs));
    const R = this._root;
    R.getElementById("ht").textContent = `${al.length} alert${al.length === 1 ? "" : "s"} today`;
    R.getElementById("hs").textContent = `${de.length} detections` + (al.length ? ` · busiest hour ${p2(bh)}:00–${p2(bh + 1)}:00 (${hrs[bh]} alerts)` : "");
    R.getElementById("hchips").innerHTML = CP_CAMS.map(([k, n]) => {
      const last = al.filter((x) => x.camera === k).sort((p, q) => q.start_time - p.start_time)[0];
      return `<span class="hchip">${n} <b>${last ? hm(new Date(last.start_time * 1000)) : "no alerts"}</b></span>`;
    }).join("");
  }
}
customElements.define("cctv-page-card", CctvPageCard);
window.customCards = window.customCards || []; window.customCards.push({ type: "cctv-page-card", name: "CCTV page card", description: "The CCTV tab as one card (banner + his cctv cards)" });
console.info("%c CCTV-PAGE-CARD %c v" + CP_VERSION + " ", "background:#35c9e6;color:#00222b", "background:#121826;color:#fff");
