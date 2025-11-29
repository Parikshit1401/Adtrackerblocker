// popup.js

function setText(id, text) {
  document.getElementById(id).textContent = text;
}

function renderHosts(perHost) {
  const tbody = document.getElementById("hostsBody");
  tbody.innerHTML = "";

  const entries = Object.entries(perHost);
  if (entries.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 2;
    cell.textContent = "No trackers blocked yet on this tab.";
    row.appendChild(cell);
    tbody.appendChild(row);
    return;
  }

  // sort by count descending
  entries.sort(([, a], [, b]) => b - a);

  for (const [host, count] of entries) {
    const row = document.createElement("tr");

    const hostCell = document.createElement("td");
    hostCell.textContent = host;

    const countCell = document.createElement("td");
    countCell.textContent = count;

    row.appendChild(hostCell);
    row.appendChild(countCell);
    tbody.appendChild(row);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  // 1) find the active tab
  chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
    if (!tabs || !tabs.length) {
      setText("total", "0");
      setText("status", "No active tab found.");
      return;
    }

    const tabId = tabs[0].id;

    // 2) ask background for stats for this tab
    chrome.runtime.sendMessage(
      { type: "getStatsForTab", tabId },
      stats => {
        if (!stats) {
          setText("total", "0");
          setText("status", "No stats available yet.");
          return;
        }

        setText("total", String(stats.total));
        renderHosts(stats.perHost);
        setText(
          "status",
          "Counts = how many requests were blocked by your rules on this tab."
        );
      }
    );
  });
});
