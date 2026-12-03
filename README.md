# CellProof — 45-Second B2B BMS Health & PDF Certificate Demo

Electrochemistry-driven LiFePO4 BMS diagnostic layer & white-label PDF warranty certificate demo built for B2B outreach (solar installers, lithium pack assemblers, and battery dealers).

## 1. Zero-Setup Instant Preview (2 Seconds)
Double-click **`instant-demo.html`** in Chrome/Edge — no terminal or `npm install` needed. Includes live scenario switching, Raw-vs-Diagnosis toggle, White-Label company branding, and 1-click PDF Health Certificate download.

## 2. Full React + TypeScript + Vite Development (Production / Vercel Ready)
The `src/` folder contains the modular V1 architecture (`src/core/jbdParser.ts` + `src/core/healthEngine.ts`) ready for Vercel/Netlify deployment now and `@capacitor-community/bluetooth-le` in V1:

```bash
npm install
npm run dev
```

To deploy a shareable live link for WhatsApp / LinkedIn / Cold Email outreach:
```bash
npm run build
# Drag-and-drop the dist/ folder into Netlify Drop or connect repo to Vercel
```

## 3. 45-Second B2B Loom Pitch Script
1. **0–10s (Click "Raw BMS Numbers"):** *"Standard JBD/JK BMS apps dump 40 raw registers and claim '84% SoC Normal' even when a cell is failing."*
2. **10–25s (Click "Chemistry Diagnosis" + Switch between Scenario 1 & Scenario 2):** *"CellProof runs deterministic electrochemistry checks—catching Weak Cell #4 sag early, and catching 14x Customer Deep Over-Discharge events on warranty returns."*
3. **25–45s (Type Prospect's Company Name + Click "Download 1-Page PDF Certificate"):** *"With one tap offline, your technician generates a timestamped PDF Health & Warranty Certificate with your company's brand."*
