/**
 * Charts Initialization and Phasor Diagram Renderer for 3-Phase Electrical Dashboard
 * Bright Theme (Green, Orange, White)
 */

let lineChartInstance = null;
let barChartInstance = null;
let historyChartInstance = null;

// Initialize Chart.js theme defaults for light background
Chart.defaults.color = '#475569';
Chart.defaults.font.family = "'Inter', sans-serif";

function initCharts() {
  initLineChart();
  initBarChart();
  initHistoryChart();
  drawPhasorDiagram(220, 221, 219, 45, 42, 48, 0, 0, 0); // Default initial values
}

/**
 * Real-Time Line Chart for Voltages & Currents
 */
function initLineChart() {
  const ctx = document.getElementById('liveLineChart').getContext('2d');
  
  const labels = Array.from({ length: 15 }, (_, i) => `${15 - i}s ago`).reverse();

  lineChartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Phase R (V)',
          borderColor: '#ea580c', // Orange
          backgroundColor: 'rgba(234, 88, 12, 0.1)',
          data: Array(15).fill(220),
          borderWidth: 2.5,
          tension: 0.3,
          pointRadius: 2,
          yAxisID: 'yV'
        },
        {
          label: 'Phase S (V)',
          borderColor: '#d97706', // Warm Amber
          backgroundColor: 'rgba(217, 119, 6, 0.1)',
          data: Array(15).fill(221),
          borderWidth: 2.5,
          tension: 0.3,
          pointRadius: 2,
          yAxisID: 'yV'
        },
        {
          label: 'Phase T (V)',
          borderColor: '#059669', // Emerald Green
          backgroundColor: 'rgba(5, 150, 105, 0.1)',
          data: Array(15).fill(219),
          borderWidth: 2.5,
          tension: 0.3,
          pointRadius: 2,
          yAxisID: 'yV'
        },
        {
          label: 'Phase R (A)',
          borderColor: 'rgba(234, 88, 12, 0.7)',
          borderDash: [4, 4],
          data: Array(15).fill(45),
          borderWidth: 1.5,
          tension: 0.3,
          pointRadius: 0,
          yAxisID: 'yI'
        },
        {
          label: 'Phase S (A)',
          borderColor: 'rgba(217, 119, 6, 0.7)',
          borderDash: [4, 4],
          data: Array(15).fill(42),
          borderWidth: 1.5,
          tension: 0.3,
          pointRadius: 0,
          yAxisID: 'yI'
        },
        {
          label: 'Phase T (A)',
          borderColor: 'rgba(5, 150, 105, 0.7)',
          borderDash: [4, 4],
          data: Array(15).fill(48),
          borderWidth: 1.5,
          tension: 0.3,
          pointRadius: 0,
          yAxisID: 'yI'
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false
      },
      plugins: {
        legend: {
          position: 'top',
          labels: {
            usePointStyle: true,
            boxWidth: 8,
            font: { size: 11, weight: '600' }
          }
        },
        tooltip: {
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          titleColor: '#0f172a',
          bodyColor: '#334155',
          borderColor: 'rgba(203, 213, 225, 0.9)',
          borderWidth: 1,
          padding: 10,
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
        }
      },
      scales: {
        x: {
          grid: { color: 'rgba(226, 232, 240, 0.8)' },
          ticks: { color: '#64748b' }
        },
        yV: {
          type: 'linear',
          display: true,
          position: 'left',
          title: { display: true, text: 'Tegangan (Volt)', color: '#475569', font: { weight: '600' } },
          grid: { color: 'rgba(226, 232, 240, 0.9)' },
          ticks: { color: '#64748b' },
          suggestedMin: 180,
          suggestedMax: 260
        },
        yI: {
          type: 'linear',
          display: true,
          position: 'right',
          title: { display: true, text: 'Arus (Ampere)', color: '#475569', font: { weight: '600' } },
          grid: { drawOnChartArea: false },
          ticks: { color: '#64748b' },
          suggestedMin: 0,
          suggestedMax: 100
        }
      }
    }
  });
}

/**
 * Bar Chart for Power Breakdown per Phase (P, Q, S)
 */
function initBarChart() {
  const ctx = document.getElementById('powerBarChart').getContext('2d');

  barChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Phase R', 'Phase S', 'Phase T'],
      datasets: [
        {
          label: 'Daya Aktif (kW)',
          data: [8.91, 8.40, 9.46],
          backgroundColor: ['#ea580c', '#d97706', '#059669'],
          borderRadius: 6
        },
        {
          label: 'Daya Reaktif (kVAR)',
          data: [4.31, 4.07, 4.58],
          backgroundColor: ['rgba(234, 88, 12, 0.35)', 'rgba(217, 119, 6, 0.35)', 'rgba(5, 150, 105, 0.35)'],
          borderRadius: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'top',
          labels: { font: { size: 11, weight: '600' } }
        },
        tooltip: {
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          titleColor: '#0f172a',
          bodyColor: '#334155',
          borderColor: 'rgba(203, 213, 225, 0.9)',
          borderWidth: 1
        }
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: '#64748b' } },
        y: {
          grid: { color: 'rgba(226, 232, 240, 0.9)' },
          ticks: { color: '#64748b' },
          beginAtZero: true,
          title: { display: true, text: 'Power (kW / kVAR)', color: '#475569' }
        }
      }
    }
  });
}

/**
 * History Consumption Line & Bar Chart
 */
function initHistoryChart() {
  const ctx = document.getElementById('historyChart').getContext('2d');

  const hours = ['00:00', '02:00', '04:00', '06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00'];
  const kWhData = [18.2, 16.5, 15.0, 22.4, 38.5, 45.2, 48.0, 46.5, 42.1, 39.8, 32.5, 24.1];
  const costData = kWhData.map(val => Math.round(val * 1444.70));

  historyChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: hours,
      datasets: [
        {
          type: 'bar',
          label: 'Energi (kWh)',
          data: kWhData,
          backgroundColor: 'rgba(16, 185, 129, 0.6)', // Green
          borderColor: '#10b981',
          borderWidth: 1,
          borderRadius: 4,
          yAxisID: 'yKwh'
        },
        {
          type: 'line',
          label: 'Est. Biaya (Rp x1000)',
          data: costData.map(c => (c / 1000).toFixed(1)),
          borderColor: '#f97316', // Orange
          backgroundColor: 'rgba(249, 115, 22, 0.1)',
          tension: 0.3,
          fill: true,
          yAxisID: 'yCost'
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'top', labels: { font: { weight: '600' } } },
        tooltip: {
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          titleColor: '#0f172a',
          bodyColor: '#334155',
          borderColor: 'rgba(203, 213, 225, 0.9)',
          borderWidth: 1,
          callbacks: {
            label: function(context) {
              if (context.dataset.yAxisID === 'yCost') {
                return `Biaya: Rp ${(context.raw * 1000).toLocaleString('id-ID')}`;
              }
              return `Energi: ${context.raw} kWh`;
            }
          }
        }
      },
      scales: {
        x: { grid: { color: 'rgba(226, 232, 240, 0.8)' }, ticks: { color: '#64748b' } },
        yKwh: {
          type: 'linear',
          position: 'left',
          title: { display: true, text: 'Konsumsi (kWh)', color: '#475569' },
          grid: { color: 'rgba(226, 232, 240, 0.9)' },
          ticks: { color: '#64748b' }
        },
        yCost: {
          type: 'linear',
          position: 'right',
          title: { display: true, text: 'Biaya (Ribu Rp)', color: '#475569' },
          grid: { drawOnChartArea: false },
          ticks: { color: '#64748b' }
        }
      }
    }
  });
}

/**
 * Draw 3-Phase Vector / Phasor Diagram on HTML5 Canvas (Bright Theme)
 */
function drawPhasorDiagram(vr, vs, vt, ir, is, it, pfR_angle = 0, pfS_angle = 0, pfT_angle = 0) {
  const canvas = document.getElementById('phasorCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const width = canvas.width;
  const height = canvas.height;
  const cx = width / 2;
  const cy = height / 2;
  const maxRadius = Math.min(width, height) / 2 - 25;

  ctx.clearRect(0, 0, width, height);

  // Concentric background circles for bright background
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.8)';
  ctx.lineWidth = 1;
  [0.33, 0.66, 1].forEach(rRatio => {
    ctx.beginPath();
    ctx.arc(cx, cy, maxRadius * rRatio, 0, 2 * Math.PI);
    ctx.stroke();
  });

  // Crosshair axes (0°, 90°, 180°, 270°)
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(cx - maxRadius - 10, cy); ctx.lineTo(cx + maxRadius + 10, cy);
  ctx.moveTo(cx, cy - maxRadius - 10); ctx.lineTo(cx, cy + maxRadius + 10);
  ctx.stroke();
  ctx.setLineDash([]);

  // Labels for reference angles
  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 10px Inter';
  ctx.fillText('0°', cx + maxRadius + 5, cy + 3);
  ctx.fillText('90°', cx - 8, cy - maxRadius - 5);
  ctx.fillText('180°', cx - maxRadius - 22, cy + 3);
  ctx.fillText('270°', cx - 10, cy + maxRadius + 14);

  // Standard 3-Phase nominal angles:
  const angleVR = 0;
  const angleVS = -2 * Math.PI / 3;
  const angleVT = 2 * Math.PI / 3;

  const angleIR = angleVR - pfR_angle;
  const angleIS = angleVS - pfS_angle;
  const angleIT = angleVT - pfT_angle;

  const scaleV = maxRadius / 260;
  const scaleI = (maxRadius * 0.8) / 80;

  function drawVector(angleRad, length, color, label, isDashed = false) {
    const endX = cx + length * Math.cos(angleRad);
    const endY = cy - length * Math.sin(angleRad);

    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = isDashed ? 2.0 : 3.0;

    if (isDashed) ctx.setLineDash([4, 3]);
    else ctx.setLineDash([]);

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw Arrowhead
    const headLen = 8;
    const arrowAngle = Math.atan2(cy - endY, endX - cx);
    ctx.beginPath();
    ctx.moveTo(endX, endY);
    ctx.lineTo(endX - headLen * Math.cos(arrowAngle - Math.PI / 6), endY + headLen * Math.sin(arrowAngle - Math.PI / 6));
    ctx.lineTo(endX - headLen * Math.cos(arrowAngle + Math.PI / 6), endY + headLen * Math.sin(arrowAngle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();

    // Label Text
    const labelX = endX + 14 * Math.cos(angleRad);
    const labelY = endY - 14 * Math.sin(angleRad);
    ctx.font = 'bold 11px Outfit';
    ctx.fillText(label, labelX - 8, labelY + 4);
  }

  // Draw Voltage Vectors (Solid) - Orange (R), Amber (S), Green (T)
  drawVector(angleVR, vr * scaleV, '#ea580c', `VR (${vr}V)`);
  drawVector(angleVS, vs * scaleV, '#d97706', `VS (${vs}V)`);
  drawVector(angleVT, vt * scaleV, '#059669', `VT (${vt}V)`);

  // Draw Current Vectors (Dashed)
  drawVector(angleIR, ir * scaleI, 'rgba(234, 88, 12, 0.75)', `IR (${ir}A)`, true);
  drawVector(angleIS, is * scaleI, 'rgba(217, 119, 6, 0.75)', `IS (${is}A)`, true);
  drawVector(angleIT, it * scaleI, 'rgba(5, 150, 105, 0.75)', `IT (${it}A)`, true);
}

/**
 * Update Line Chart datasets dynamically
 */
function updateLineChartData(vr, vs, vt, ir, is, it) {
  if (!lineChartInstance) return;
  
  const timestamp = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  
  lineChartInstance.data.labels.shift();
  lineChartInstance.data.labels.push(timestamp);

  // V Phase R, S, T
  lineChartInstance.data.datasets[0].data.shift(); lineChartInstance.data.datasets[0].data.push(vr);
  lineChartInstance.data.datasets[1].data.shift(); lineChartInstance.data.datasets[1].data.push(vs);
  lineChartInstance.data.datasets[2].data.shift(); lineChartInstance.data.datasets[2].data.push(vt);

  // I Phase R, S, T
  lineChartInstance.data.datasets[3].data.shift(); lineChartInstance.data.datasets[3].data.push(ir);
  lineChartInstance.data.datasets[4].data.shift(); lineChartInstance.data.datasets[4].data.push(is);
  lineChartInstance.data.datasets[5].data.shift(); lineChartInstance.data.datasets[5].data.push(it);

  lineChartInstance.update('none');
}

/**
 * Update Bar Chart datasets dynamically
 */
function updateBarChartData(pR, pS, pT, qR, qS, qT) {
  if (!barChartInstance) return;
  barChartInstance.data.datasets[0].data = [pR, pS, pT];
  barChartInstance.data.datasets[1].data = [qR, qS, qT];
  barChartInstance.update('none');
}
