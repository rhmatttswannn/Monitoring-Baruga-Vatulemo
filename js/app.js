/**
 * Main Application Logic & Real-time Simulator for 3-Phase Electrical Dashboard
 */

// Core State Object
const state = {
  isStreaming: true,
  updateIntervalMs: 1000,
  timerId: null,
  faultMode: 'normal', // 'normal', 'under_vt', 'over_ir', 'imbalance', 'low_pf'

  // Nominal / Measured Live Data
  phaseR: { v: 220.0, i: 45.0, pf: 0.90, frequency: 50.0 },
  phaseS: { v: 221.2, i: 42.5, pf: 0.89, frequency: 50.0 },
  phaseT: { v: 219.5, i: 48.0, pf: 0.91, frequency: 50.0 },

  // Accumulated Totals
  totalKWh: 1428.65,
  tariffRate: 1444.70, // Rp per kWh (PLN Industri/Komersial)

  // Thresholds
  thresholds: {
    vMin: 200,
    vMax: 245,
    iMax: 80,
    pfMin: 0.85,
    unbalanceMax: 5.0 // %
  },

  // Event Log history
  logs: [
    { timestamp: '22:05:12', type: 'INFO', message: 'Sistem monitoring 3 Phase diinisialisasi.' },
    { timestamp: '22:00:00', type: 'SUCCESS', message: 'Sinkronisasi data KWh Meter berhasil.' }
  ]
};

// Initialize on DOM Ready
document.addEventListener('DOMContentLoaded', () => {
  initCharts();
  bindUIEvents();
  startStreaming();
});

/**
 * Main Streaming Loop
 */
function startStreaming() {
  if (state.timerId) clearInterval(state.timerId);
  state.isStreaming = true;
  updateStreamButtonState();

  state.timerId = setInterval(() => {
    simulateLiveData();
    calculateAndRender();
  }, state.updateIntervalMs);
}

function stopStreaming() {
  if (state.timerId) clearInterval(state.timerId);
  state.timerId = null;
  state.isStreaming = false;
  updateStreamButtonState();
}

function updateStreamButtonState() {
  const btn = document.getElementById('btnToggleStream');
  if (!btn) return;
  if (state.isStreaming) {
    btn.innerHTML = `<i class="fas fa-pause mr-2"></i> Pause Live`;
    btn.className = "px-4 py-2 text-sm font-medium rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30 transition-all";
  } else {
    btn.innerHTML = `<i class="fas fa-play mr-2"></i> Resume Live`;
    btn.className = "px-4 py-2 text-sm font-medium rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30 transition-all";
  }
}

/**
 * Data Generator Simulator based on selected mode
 */
function simulateLiveData() {
  const noise = (amplitude) => (Math.random() - 0.5) * amplitude;

  switch (state.faultMode) {
    case 'under_vt':
      state.phaseR.v = 220.0 + noise(2);
      state.phaseS.v = 219.0 + noise(2);
      state.phaseT.v = 175.0 + noise(3); // Critical drop
      state.phaseR.i = 45.0 + noise(1);
      state.phaseS.i = 44.0 + noise(1);
      state.phaseT.i = 58.0 + noise(2);
      state.phaseR.pf = 0.90; state.phaseS.pf = 0.89; state.phaseT.pf = 0.82;
      break;

    case 'over_ir':
      state.phaseR.v = 218.0 + noise(2);
      state.phaseS.v = 220.0 + noise(2);
      state.phaseT.v = 219.0 + noise(2);
      state.phaseR.i = 88.5 + noise(4); // Overcurrent spike > 80A
      state.phaseS.i = 42.0 + noise(1);
      state.phaseT.i = 43.0 + noise(1);
      state.phaseR.pf = 0.88; state.phaseS.pf = 0.90; state.phaseT.pf = 0.91;
      break;

    case 'imbalance':
      state.phaseR.v = 242.0 + noise(2);
      state.phaseS.v = 215.0 + noise(2);
      state.phaseT.v = 196.0 + noise(3);
      state.phaseR.i = 72.0 + noise(3);
      state.phaseS.i = 35.0 + noise(2);
      state.phaseT.i = 18.0 + noise(1);
      state.phaseR.pf = 0.85; state.phaseS.pf = 0.88; state.phaseT.pf = 0.78;
      break;

    case 'low_pf':
      state.phaseR.v = 220.0 + noise(1.5);
      state.phaseS.v = 221.0 + noise(1.5);
      state.phaseT.v = 219.0 + noise(1.5);
      state.phaseR.i = 50.0 + noise(2);
      state.phaseS.i = 48.0 + noise(2);
      state.phaseT.i = 52.0 + noise(2);
      state.phaseR.pf = 0.72; // Low PF penalty
      state.phaseS.pf = 0.70;
      state.phaseT.pf = 0.74;
      break;

    case 'normal':
    default:
      state.phaseR.v = 220.0 + noise(2);
      state.phaseS.v = 221.0 + noise(2);
      state.phaseT.v = 219.5 + noise(2);
      state.phaseR.i = 45.0 + noise(2);
      state.phaseS.i = 43.0 + noise(2);
      state.phaseT.i = 47.0 + noise(2);
      state.phaseR.pf = 0.91 + noise(0.02);
      state.phaseS.pf = 0.89 + noise(0.02);
      state.phaseT.pf = 0.92 + noise(0.02);
      break;
  }

  // Constrain PF between 0.50 and 1.00
  state.phaseR.pf = Math.min(1.0, Math.max(0.5, state.phaseR.pf));
  state.phaseS.pf = Math.min(1.0, Math.max(0.5, state.phaseS.pf));
  state.phaseT.pf = Math.min(1.0, Math.max(0.5, state.phaseT.pf));
}

/**
 * Main Mathematical & UI Rendering calculations
 */
function calculateAndRender() {
  const r = state.phaseR;
  const s = state.phaseS;
  const t = state.phaseT;

  // 1. Line-to-Line Voltages (V_RS, V_ST, V_TR for 120 deg shifted phases)
  // Formula: V_line = sqrt(V1^2 + V2^2 + V1*V2)
  const vRS = Math.sqrt(r.v * r.v + s.v * s.v + r.v * s.v);
  const vST = Math.sqrt(s.v * s.v + t.v * t.v + s.v * t.v);
  const vTR = Math.sqrt(t.v * t.v + r.v * r.v + t.v * r.v);

  // 2. Active Power per Phase (kW): P = V * I * pf / 1000
  const pR = (r.v * r.i * r.pf) / 1000;
  const pS = (s.v * s.i * s.pf) / 1000;
  const pT = (t.v * t.i * t.pf) / 1000;

  // 3. Reactive Power per Phase (kVAR): Q = V * I * sin(acos(pf)) / 1000
  const sinR = Math.sin(Math.acos(r.pf));
  const sinS = Math.sin(Math.acos(s.pf));
  const sinT = Math.sin(Math.acos(t.pf));

  const qR = (r.v * r.i * sinR) / 1000;
  const qS = (s.v * s.i * sinS) / 1000;
  const qT = (t.v * t.i * sinT) / 1000;

  // 4. Apparent Power per Phase (kVA): S = V * I / 1000
  const sR = (r.v * r.i) / 1000;
  const sS = (s.v * s.i) / 1000;
  const sT = (t.v * t.i) / 1000;

  // 5. System Totals
  const pTotal = pR + pS + pT;
  const qTotal = qR + qS + qT;
  const sTotal = Math.sqrt(pTotal * pTotal + qTotal * qTotal);
  const iTotal = r.i + s.i + t.i;
  const pfAvg = sTotal > 0 ? (pTotal / sTotal) : 1.0;
  const freqAvg = (r.frequency + s.frequency + t.frequency) / 3.0;

  // Accumulate KWh energy (dt = 1 sec = 1/3600 hour)
  const dtKWh = (pTotal * (state.updateIntervalMs / 1000)) / 3600;
  state.totalKWh += dtKWh;
  const currentCost = state.totalKWh * state.tariffRate;

  // 6. Phase Unbalance Calculations (IEEE/NEMA standard)
  // % Voltage Unbalance = (Max Deviation from Avg V / Avg V) * 100
  const vAvg = (r.v + s.v + t.v) / 3;
  const maxVDev = Math.max(Math.abs(r.v - vAvg), Math.abs(s.v - vAvg), Math.abs(t.v - vAvg));
  const vUnbalance = (maxVDev / vAvg) * 100;

  // % Current Unbalance = (Max Deviation from Avg I / Avg I) * 100
  const iAvg = (r.i + s.i + t.i) / 3;
  const maxIDev = Math.max(Math.abs(r.i - iAvg), Math.abs(s.i - iAvg), Math.abs(t.i - iAvg));
  const iUnbalance = iAvg > 0 ? (maxIDev / iAvg) * 100 : 0;

  // 7. Check Thresholds and trigger Alarm Notifications
  checkThresholds(r, s, t, vUnbalance, iUnbalance, pfAvg);

  // 8. Render Top Summary Cards
  setText('valTotalKw', `${pTotal.toFixed(2)} kW`);
  setText('valTotalCurrent', `${iTotal.toFixed(1)} A`);
  setText('valAvgPf', pfAvg.toFixed(2));
  setText('valFreq', `${freqAvg.toFixed(1)} Hz`);
  setText('valTotalKwh', `${state.totalKWh.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kWh`);
  setText('valEstCost', `Rp ${currentCost.toLocaleString('id-ID', { maximumFractionDigits: 0 })}`);

  // PF Indicator style
  const pfBadge = document.getElementById('badgePfStatus');
  if (pfBadge) {
    if (pfAvg >= 0.85) {
      pfBadge.textContent = 'Bagus (Good)';
      pfBadge.className = 'px-2 py-0.5 text-xs rounded bg-emerald-500/20 text-emerald-300 font-medium';
    } else {
      pfBadge.textContent = 'Penalti (Bad)';
      pfBadge.className = 'px-2 py-0.5 text-xs rounded bg-rose-500/20 text-rose-300 font-medium animate-pulse';
    }
  }

  // Render Phase R Cards
  setText('rV', `${r.v.toFixed(1)} V`);
  setText('rI', `${r.i.toFixed(1)} A`);
  setText('rP', `${pR.toFixed(2)} kW`);
  setText('rQ', `${qR.toFixed(2)} kVAR`);
  setText('rS', `${sR.toFixed(2)} kVA`);
  setText('rPF', r.pf.toFixed(2));
  setBarWidth('rLoadBar', Math.min(100, (r.i / state.thresholds.iMax) * 100));

  // Render Phase S Cards
  setText('sV', `${s.v.toFixed(1)} V`);
  setText('sI', `${s.i.toFixed(1)} A`);
  setText('sP', `${pS.toFixed(2)} kW`);
  setText('sQ', `${qS.toFixed(2)} kVAR`);
  setText('sS', `${sS.toFixed(2)} kVA`);
  setText('sPF', s.pf.toFixed(2));
  setBarWidth('sLoadBar', Math.min(100, (s.i / state.thresholds.iMax) * 100));

  // Render Phase T Cards
  setText('tV', `${t.v.toFixed(1)} V`);
  setText('tI', `${t.i.toFixed(1)} A`);
  setText('tP', `${pT.toFixed(2)} kW`);
  setText('tQ', `${qT.toFixed(2)} kVAR`);
  setText('tS', `${sT.toFixed(2)} kVA`);
  setText('tPF', t.pf.toFixed(2));
  setBarWidth('tLoadBar', Math.min(100, (t.i / state.thresholds.iMax) * 100));

  // Line-to-Line Voltages
  setText('vRS', `${vRS.toFixed(1)} V`);
  setText('vST', `${vST.toFixed(1)} V`);
  setText('vTR', `${vTR.toFixed(1)} V`);

  // Unbalance indicators
  setText('valVUnbalance', `${vUnbalance.toFixed(2)}%`);
  setText('valIUnbalance', `${iUnbalance.toFixed(2)}%`);
  
  const statusUnbalance = document.getElementById('statusUnbalance');
  if (statusUnbalance) {
    if (vUnbalance > state.thresholds.unbalanceMax || iUnbalance > 15) {
      statusUnbalance.textContent = 'PERINGATAN: Unbalance Tinggi!';
      statusUnbalance.className = 'text-xs font-bold text-rose-400 animate-pulse';
    } else {
      statusUnbalance.textContent = 'Normal (< 5% NEMA Standard)';
      statusUnbalance.className = 'text-xs text-emerald-400';
    }
  }

  // Update Charts & Phasor Canvas
  updateLineChartData(
    Number(r.v.toFixed(1)), Number(s.v.toFixed(1)), Number(t.v.toFixed(1)),
    Number(r.i.toFixed(1)), Number(s.i.toFixed(1)), Number(t.i.toFixed(1))
  );
  updateBarChartData(
    Number(pR.toFixed(2)), Number(pS.toFixed(2)), Number(pT.toFixed(2)),
    Number(qR.toFixed(2)), Number(qS.toFixed(2)), Number(qT.toFixed(2))
  );

  const pfR_angle = Math.acos(r.pf);
  const pfS_angle = Math.acos(s.pf);
  const pfT_angle = Math.acos(t.pf);
  drawPhasorDiagram(
    Math.round(r.v), Math.round(s.v), Math.round(t.v),
    Math.round(r.i), Math.round(s.i), Math.round(t.i),
    pfR_angle, pfS_angle, pfT_angle
  );
}

/**
 * Check limits and log alarm events
 */
let lastAlarmTime = 0;
function checkThresholds(r, s, t, vUnbalance, iUnbalance, pfAvg) {
  const now = Date.now();
  if (now - lastAlarmTime < 5000) return; // Limit log spam

  const th = state.thresholds;
  let alarmTriggered = false;

  // Check Voltage limits
  [ { name: 'Phase R', val: r.v }, { name: 'Phase S', val: s.v }, { name: 'Phase T', val: t.v } ].forEach(p => {
    if (p.val < th.vMin) {
      addLog('DANGER', `DROP TEGANGAN: ${p.name} di bawah batas aman (${p.val.toFixed(1)}V < ${th.vMin}V)`);
      alarmTriggered = true;
    } else if (p.val > th.vMax) {
      addLog('DANGER', `OVER VOLTAGE: ${p.name} melebihi batas aman (${p.val.toFixed(1)}V > ${th.vMax}V)`);
      alarmTriggered = true;
    }
  });

  // Check Current limits
  [ { name: 'Phase R', val: r.i }, { name: 'Phase S', val: s.i }, { name: 'Phase T', val: t.i } ].forEach(p => {
    if (p.val > th.iMax) {
      addLog('WARNING', `OVERCURRENT: ${p.name} melebihi kapasitas max (${p.val.toFixed(1)}A > ${th.iMax}A)`);
      alarmTriggered = true;
    }
  });

  // Check PF limit
  if (pfAvg < th.pfMin) {
    addLog('WARNING', `POWER FACTOR DROPPED: PF Rata-rata ${pfAvg.toFixed(2)} < ${th.pfMin}`);
    alarmTriggered = true;
  }

  // Check Unbalance
  if (vUnbalance > th.unbalanceMax) {
    addLog('DANGER', `UNBALANCE TEGANGAN: Ketidakseimbangan fasa ${vUnbalance.toFixed(2)}% melebihi batas 5%`);
    alarmTriggered = true;
  }

  if (alarmTriggered) {
    lastAlarmTime = now;
    renderLogTable();
    showSystemStatusAlert(true);
  } else {
    showSystemStatusAlert(false);
  }
}

function addLog(type, message) {
  const time = new Date().toLocaleTimeString('id-ID');
  state.logs.unshift({ timestamp: time, type, message });
  if (state.logs.length > 25) state.logs.pop(); // Keep last 25 entries
  renderLogTable();
}

function renderLogTable() {
  const container = document.getElementById('logContainer');
  if (!container) return;

  container.innerHTML = state.logs.map(log => {
    let badgeClass = 'bg-slate-100 text-slate-700 border-slate-300';
    if (log.type === 'DANGER') badgeClass = 'bg-rose-100 text-rose-700 border border-rose-300';
    else if (log.type === 'WARNING') badgeClass = 'bg-amber-100 text-amber-800 border border-amber-300';
    else if (log.type === 'SUCCESS') badgeClass = 'bg-emerald-100 text-emerald-800 border border-emerald-300';

    return `
      <tr class="border-b border-slate-200 hover:bg-slate-50 text-xs transition-colors">
        <td class="px-3 py-2 text-slate-500 font-mono">${log.timestamp}</td>
        <td class="px-3 py-2">
          <span class="px-2 py-0.5 rounded font-bold ${badgeClass}">${log.type}</span>
        </td>
        <td class="px-3 py-2 text-slate-800 font-medium">${log.message}</td>
      </tr>
    `;
  }).join('');
}

function showSystemStatusAlert(hasAlert) {
  const indicator = document.getElementById('systemStatusIndicator');
  const indicatorMobile = document.getElementById('systemStatusIndicatorMobile');

  if (hasAlert) {
    if (indicator) indicator.innerHTML = `<span class="inline-block w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping mr-2"></span><span class="text-rose-700 font-semibold">WARNING / ALARM DETECTED</span>`;
    if (indicatorMobile) indicatorMobile.innerHTML = `<span class="inline-block w-2 h-2 rounded-full bg-rose-500 animate-ping mr-1.5"></span><span class="text-rose-700 font-bold">ALARM</span>`;
  } else {
    if (indicator) indicator.innerHTML = `<span class="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 mr-2"></span><span class="text-emerald-700 font-semibold">SISTEM NORMAL</span>`;
    if (indicatorMobile) indicatorMobile.innerHTML = `<span class="inline-block w-2 h-2 rounded-full bg-emerald-500 mr-1.5"></span><span class="text-emerald-700 font-bold">NORMAL</span>`;
  }
}

/**
 * Event Bindings
 */
function bindUIEvents() {
  // Streaming Toggle Button
  const btnToggle = document.getElementById('btnToggleStream');
  if (btnToggle) {
    btnToggle.addEventListener('click', () => {
      if (state.isStreaming) stopStreaming();
      else startStreaming();
    });
  }

  // Fault Simulator Radio / Buttons
  const faultButtons = document.querySelectorAll('[data-fault-mode]');
  faultButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      faultButtons.forEach(b => b.classList.remove('bg-blue-600', 'text-white', 'border-blue-400'));
      btn.classList.add('bg-blue-600', 'text-white', 'border-blue-400');

      const mode = btn.getAttribute('data-fault-mode');
      state.faultMode = mode;
      addLog('INFO', `Simulasi mode diubah ke: ${btn.textContent.trim()}`);
      calculateAndRender();
    });
  });

  // Export CSV
  const btnExport = document.getElementById('btnExportCsv');
  if (btnExport) {
    btnExport.addEventListener('click', exportLogsToCsv);
  }

  // Print PDF / Report
  const btnPrint = document.getElementById('btnPrintReport');
  if (btnPrint) {
    btnPrint.addEventListener('click', () => window.print());
  }

  // Tariff Rate Modal / Change
  const inputTariff = document.getElementById('inputTariffRate');
  if (inputTariff) {
    inputTariff.value = state.tariffRate;
    inputTariff.addEventListener('change', (e) => {
      const val = parseFloat(e.target.value);
      if (!isNaN(val) && val > 0) {
        state.tariffRate = val;
        addLog('INFO', `Tarif listrik diubah menjadi Rp ${val.toLocaleString('id-ID')} / kWh`);
        calculateAndRender();
      }
    });
  }

  // Threshold form submission
  const formThreshold = document.getElementById('thresholdForm');
  if (formThreshold) {
    formThreshold.addEventListener('submit', (e) => {
      e.preventDefault();
      state.thresholds.vMin = parseFloat(document.getElementById('inputVMin').value) || 200;
      state.thresholds.vMax = parseFloat(document.getElementById('inputVMax').value) || 245;
      state.thresholds.iMax = parseFloat(document.getElementById('inputIMax').value) || 80;
      state.thresholds.pfMin = parseFloat(document.getElementById('inputPfMin').value) || 0.85;

      addLog('SUCCESS', 'Pengaturan ambang batas alarm diperbarui.');
      closeThresholdModal();
    });
  }
}

/**
 * CSV Export Utility
 */
function exportLogsToCsv() {
  let csvContent = "data:text/csv;charset=utf-8,Waktu,Tipe,Pesan Log\n";
  state.logs.forEach(row => {
    csvContent += `"${row.timestamp}","${row.type}","${row.message}"\n`;
  });

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `log_monitoring_3phase_${new Date().toISOString().slice(0,10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Modal helper
window.openThresholdModal = function() {
  const modal = document.getElementById('thresholdModal');
  if (modal) modal.classList.remove('hidden');
}

window.closeThresholdModal = function() {
  const modal = document.getElementById('thresholdModal');
  if (modal) modal.classList.add('hidden');
}

// Helper functions for UI manipulation
function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

function setBarWidth(id, pct) {
  const el = document.getElementById(id);
  if (el) {
    const clamped = Math.max(0, Math.min(100, pct));
    el.style.width = `${clamped}%`;
    if (clamped > 85) el.className = "progress-bar-fill h-full bg-rose-500";
    else if (clamped > 70) el.className = "progress-bar-fill h-full bg-amber-500";
    else el.className = "progress-bar-fill h-full bg-emerald-500";
  }
}
