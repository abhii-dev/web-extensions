let activeBubble = null;

// Remove existing bubble if present.
function removeBubble() {
  if (activeBubble && activeBubble.parentNode) {
    activeBubble.parentNode.removeChild(activeBubble);
  }
  activeBubble = null;
}

function buildBubble(x, y, selectedText) {
  removeBubble();

  const bubble = document.createElement("div");
  bubble.id = "whs-save-bubble";
  bubble.textContent = "Save highlight?";
  bubble.style.position = "fixed";
  bubble.style.left = `${x + 10}px`;
  bubble.style.top = `${y + 10}px`;
  bubble.style.zIndex = "999999";
  bubble.style.padding = "6px 10px";
  bubble.style.borderRadius = "999px";
  bubble.style.fontSize = "13px";
  bubble.style.fontFamily = "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  bubble.style.backgroundColor = "#111827";
  bubble.style.color = "white";
  bubble.style.display = "flex";
  bubble.style.alignItems = "center";
  bubble.style.gap = "8px";
  bubble.style.boxShadow = "0 8px 20px rgba(0,0,0,0.25)";

  const saveBtn = document.createElement("button");
  saveBtn.textContent = "Save";
  saveBtn.style.border = "none";
  saveBtn.style.cursor = "pointer";
  saveBtn.style.padding = "2px 8px";
  saveBtn.style.borderRadius = "999px";
  saveBtn.style.fontSize = "12px";
  saveBtn.style.background = "#4f46e5";
  saveBtn.style.color = "white";

  const cancelBtn = document.createElement("button");
  cancelBtn.textContent = "×";
  cancelBtn.style.border = "none";
  cancelBtn.style.cursor = "pointer";
  cancelBtn.style.padding = "2px 6px";
  cancelBtn.style.borderRadius = "999px";
  cancelBtn.style.fontSize = "12px";
  cancelBtn.style.background = "transparent";
  cancelBtn.style.color = "#d1d5db";

  saveBtn.addEventListener("click", () => {
    const context = window.getSelection()?.toString() || selectedText;

    chrome.runtime.sendMessage(
      {
        type: "SAVE_HIGHLIGHT",
        text: selectedText,
        url: window.location.href,
        context
      },
      () => {
      }
    );
    removeBubble();
  });

  cancelBtn.addEventListener("click", () => {
    removeBubble();
  });

  bubble.appendChild(saveBtn);
  bubble.appendChild(cancelBtn);

  document.body.appendChild(bubble);
  activeBubble = bubble;
}

document.addEventListener("mouseup", (event) => {
  // Allow user to click inside existing bubble without closing it.
  if (activeBubble && activeBubble.contains(event.target)) {
    return;
  }

  const selection = window.getSelection();
  const text = selection ? selection.toString().trim() : "";

  removeBubble();

  if (!text) {
    return;
  }


  if (event.clientY < 0) return;

  buildBubble(event.clientX, event.clientY, text);
});

document.addEventListener("mousedown", (event) => {
  if (activeBubble && !activeBubble.contains(event.target)) {
    removeBubble();
  }
});
