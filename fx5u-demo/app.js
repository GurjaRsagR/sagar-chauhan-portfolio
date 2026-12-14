const historyLength = 28;
const series = { rpm: [], temperature: [], pressure: [], voltage: [] };
const colors = { rpm: "#45d6d0", temperature: "#ffbf69", pressure: "#ba9aff", voltage: "#5dde9b" };
let cycleCount = 1284;
let sequence = 0;
const history = [];

function setValue(id, value) {
  document.getElementById(id).textContent = value;
}

function drawSparkline(canvas, values, color) {
  const rect = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.round(rect.width * ratio));
  canvas.height = Math.max(1, Math.round(rect.height * ratio));
  const ctx = canvas.getContext("2d");
  ctx.scale(ratio, ratio);
  const width = rect.width;
  const height = rect.height;
  ctx.clearRect(0, 0, width, height);
  if (values.length < 2) return;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = values.map((value, index) => ({
    x: (index / (values.length - 1)) * width,
    y: height - 4 - ((value - min) / span) * (height - 10)
  }));
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const point = points[index];
    const middle = (previous.x + point.x) / 2;
    ctx.quadraticCurveTo(previous.x, previous.y, middle, (previous.y + point.y) / 2);
  }
  const last = points[points.length - 1];
  ctx.lineTo(last.x, last.y);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.7;
  ctx.stroke();
  ctx.lineTo(last.x, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  const fill = ctx.createLinearGradient(0, 0, 0, height);
  fill.addColorStop(0, `${color}30`);
  fill.addColorStop(1, `${color}00`);
  ctx.fillStyle = fill;
  ctx.fill();
}

function makeReading() {
  const fluctuate = (center, spread, digits = 1) =>
    Number((center + (Math.random() - 0.5) * spread).toFixed(digits));
  sequence += 1;
  return {
    sequence,
    timestamp: new Date().toISOString(),
    machine: {
      name: "Assembly Test Bench",
      status: "RUNNING",
      sampleId: "DEMO-001",
      operator: "Demo",
      cycleCount: cycleCount++
    },
    values: {
      rpm: Math.round(fluctuate(1420, 90)),
      temperature: fluctuate(38.4, 1.8),
      pressure: fluctuate(5.8, 0.3),
      voltage: fluctuate(24.1, 0.5)
    }
  };
}

function displayEvents() {
  const rows = history.slice(-4).reverse();
  const list = document.getElementById("event-list");
  list.replaceChildren(...rows.map((entry, index) => {
    const row = document.createElement("div");
    row.className = "event-row";
    const mark = document.createElement("span");
    mark.className = "event-mark green-mark";
    mark.textContent = "✓";
    const text = document.createElement("span");
    const title = document.createElement("b");
    title.textContent = index === 0 ? "Simulated telemetry refreshed" : "Demo machine state normal";
    const details = document.createElement("small");
    details.textContent = `${entry.machine.name} · cycle ${entry.machine.cycleCount} · SIMULATION`;
    text.append(title, details);
    const time = document.createElement("time");
    time.textContent = new Date(entry.timestamp).toLocaleTimeString([], {
      hour: "2-digit", minute: "2-digit", second: "2-digit"
    });
    row.append(mark, text, time);
    return row;
  }));
}

function update() {
  const current = makeReading();
  history.push(current);
  if (history.length > historyLength) history.shift();

  setValue("machine-status", current.machine.status);
  setValue("cycle-count", current.machine.cycleCount.toLocaleString());
  setValue("sample-id", current.machine.sampleId);
  setValue("operator", current.machine.operator);
  setValue("last-update", new Date(current.timestamp).toLocaleTimeString([], {
    hour: "2-digit", minute: "2-digit", second: "2-digit"
  }));

  for (const key of Object.keys(series)) {
    setValue(`${key}-value`, key === "rpm"
      ? current.values[key].toLocaleString()
      : current.values[key].toFixed(1));
    series[key].push(current.values[key]);
    if (series[key].length > historyLength) series[key].shift();
    drawSparkline(document.getElementById(`${key}-chart`), series[key], colors[key]);
  }
  displayEvents();
}

function updateClock() {
  document.getElementById("clock").textContent = new Date().toLocaleTimeString([], {
    hour: "2-digit", minute: "2-digit", second: "2-digit"
  });
}

window.addEventListener("resize", () => {
  for (const key of Object.keys(series)) {
    drawSparkline(document.getElementById(`${key}-chart`), series[key], colors[key]);
  }
});

updateClock();
setInterval(updateClock, 1000);
update();
setInterval(update, 2000);
