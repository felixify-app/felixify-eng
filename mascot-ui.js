import { MASCOT_CATALOG, RARITY_CONFIG } from "./mascot-catalog.js";
import {
  loadMascotState,
  saveMascotState,
  spinMascotGacha,
  exchangeDustToTicket,
  equipMascot,
} from "./mascot-gacha.js";

export function mountMascotPanel(container) {
  if (!container) return;

  let state = loadMascotState();
  let dragMode = false;
  let dragging = false;
  let offset = { x: 0, y: 0 };

  const getCurrent = () =>
    MASCOT_CATALOG.find((m) => m.id === state.equipped) || MASCOT_CATALOG[0];

  function applyPosition(panel) {
    if (!panel || !state.pos || typeof state.pos.left !== "number") return;
    panel.style.position = "fixed";
    panel.style.left = `${state.pos.left}px`;
    panel.style.top = `${state.pos.top}px`;
    panel.style.margin = "0";
    panel.style.zIndex = "9999";
  }

  function render() {
    const current = getCurrent();
    const rarity = RARITY_CONFIG[current.rarity] || RARITY_CONFIG.COMMON;

    container.innerHTML = `
      <div id="mascot-panel" style="background:#0f172a;color:#f8fafc;border:1px solid #1e293b;border-radius:16px;padding:16px;max-width:920px;margin:24px auto;display:grid;grid-template-columns:280px 1fr;gap:16px;box-shadow:0 16px 40px rgba(0,0,0,.35);">
        <div style="background:#111827;border:1px solid #1f2937;border-radius:12px;padding:14px;text-align:center;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
            <span style="font-size:12px;color:#94a3b8;font-weight:700;">MASCOT PANEL</span>
            <button type="button" id="btn-drag-toggle" style="font-size:12px;padding:4px 8px;border-radius:8px;border:1px solid #334155;background:${dragMode ? "#0ea5e9" : "#1e293b"};color:#fff;cursor:pointer;">
              ${dragMode ? "Đang kéo" : "Di chuyển"}
            </button>
          </div>
          <img src="${current.img}" alt="${current.name}" style="width:128px;height:128px;object-fit:contain;margin:6px auto;display:block;" onerror="this.style.opacity='0.35'" />
          <div style="font-weight:700;">${current.name} <span style="color:${rarity.color};font-size:12px;">(${rarity.label})</span></div>
          <div style="font-size:12px;color:#cbd5e1;margin-top:6px;">
            Vé: <b>${state.tickets}</b> | Bụi: <b>${state.dust}</b> | Pity: <b>${state.pity}/10</b> | Đã có: <b>${state.owned.length}/${MASCOT_CATALOG.length}</b>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px;">
            <button type="button" id="btn-spin" style="padding:8px;border-radius:10px;border:0;background:#10b981;color:#052e16;font-weight:700;cursor:pointer;">Quay (1 vé)</button>
            <button type="button" id="btn-exchange" style="padding:8px;border-radius:10px;border:0;background:#3b82f6;color:#fff;font-weight:700;cursor:pointer;">Đổi 50 bụi → 1 vé</button>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:12px;">
          <div id="mascot-toast" style="min-height:38px;padding:10px 12px;border-radius:10px;background:#1e293b;color:#fde68a;font-size:13px;">
            ${state.lastRewardText || "Hoàn thành quiz để nhận Vé & Bụi, sau đó quay mở khoá trang phục."}
          </div>
          <div style="font-weight:700;font-size:14px;">Trang phục & Biến thể</div>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:10px;">
            ${MASCOT_CATALOG.map((item) => {
              const owned = state.owned.includes(item.id);
              const active = state.equipped === item.id;
              return `
                <button type="button" data-equip="${item.id}" ${owned ? "" : "disabled"} style="padding:8px;border-radius:12px;border:${active ? "2px solid #10b981" : "1px solid #334155"};background:${active ? "#064e3b" : "#111827"};color:#f8fafc;opacity:${owned ? "1" : "0.5"};cursor:${owned ? "pointer" : "not-allowed"};">
                  <img src="${item.img}" alt="${item.name}" style="width:56px;height:56px;object-fit:contain;margin:0 auto 4px;display:block;" onerror="this.style.opacity='0.2'" />
                  <div style="font-size:12px;font-weight:600;">${owned ? item.name : "🔒 " + item.name}</div>
                </button>
              `;
            }).join("")}
          </div>
        </div>
      </div>
    `;

    const panel = container.querySelector("#mascot-panel");
    applyPosition(panel);

    container.querySelector("#btn-drag-toggle").onclick = () => {
      dragMode = !dragMode;
      if (dragMode && panel) {
        const rect = panel.getBoundingClientRect();
        panel.style.position = "fixed";
        panel.style.left = `${rect.left}px`;
        panel.style.top = `${rect.top}px`;
        panel.style.margin = "0";
        panel.style.zIndex = "9999";
      }
      render();
    };

    if (panel) {
      panel.onmousedown = (e) => {
        if (!dragMode || e.target.closest("button")) return;
        dragging = true;
        const rect = panel.getBoundingClientRect();
        offset = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      };
    }

    container.querySelector("#btn-spin").onclick = () => {
      const res = spinMascotGacha();
      state = res.state;
      render();
    };

    container.querySelector("#btn-exchange").onclick = () => {
      const res = exchangeDustToTicket(50);
      state = res.state;
      render();
    };

    container.querySelectorAll("[data-equip]").forEach((btn) => {
      btn.onclick = () => {
        state = equipMascot(btn.dataset.equip);
        render();
      };
    });
  }

  window.addEventListener("mousemove", (e) => {
    if (!dragging) return;
    const panel = container.querySelector("#mascot-panel");
    if (!panel) return;
    const left = Math.max(8, Math.min(window.innerWidth - panel.offsetWidth - 8, e.clientX - offset.x));
    const top = Math.max(8, Math.min(window.innerHeight - panel.offsetHeight - 8, e.clientY - offset.y));
    state.pos = { left, top };
    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
  });

  window.addEventListener("mouseup", () => {
    if (!dragging) return;
    dragging = false;
    saveMascotState(state);
  });

  window.addEventListener("felixify:mascot-updated", (e) => {
    state = e.detail || loadMascotState();
    render();
  });

  render();
}