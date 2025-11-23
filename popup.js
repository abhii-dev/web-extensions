const HIGHLIGHT_KEY = "whs_highlights";
    function getHighlights() {
      return new Promise((resolve) => {
        chrome.storage.local.get([HIGHLIGHT_KEY], (result) => {
          const stored = result[HIGHLIGHT_KEY];
          if (Array.isArray(stored)) {
            resolve(stored);
          } else {
            resolve([]);
          }
        });
      });
    }

    function formatTime(isoString) {
      if (!isoString) return "";
      try {
        const d = new Date(isoString);
        const hours = d.getHours().toString().padStart(2, "0");
        const minutes = d.getMinutes().toString().padStart(2, "0");
        return `${hours}:${minutes}`;
      } catch {
        return "";
      }
    }

    async function renderList() {
      const listEl = document.getElementById("highlightList");
      listEl.innerHTML = "";

      const highlights = await getHighlights();

      if (!highlights.length) {
        const empty = document.createElement("li");
        empty.textContent = "No highlights saved yet. Select some text on any page to get started.";
        empty.style.fontSize = "12px";
        empty.style.color = "#9ca3af";
        empty.style.padding = "6px";
        listEl.appendChild(empty);
        return;
      }

      for (const item of highlights) {
        const li = document.createElement("li");
        li.className = "whs-item";
        li.dataset.id = item.id;

        const textDiv = document.createElement("div");
        textDiv.className = "whs-item-text";
        textDiv.textContent = item.text || "";

        const metaRow = document.createElement("div");
        metaRow.className = "whs-meta-row";

        const link = document.createElement("a");
        link.className = "whs-url";
        link.href = item.url || "#";
        link.target = "_blank";
        link.textContent = item.url || "Open page";

        const metaRight = document.createElement("div");
        metaRight.className = "whs-meta-right";

        const timeLabel = document.createElement("span");
        timeLabel.className = "whs-time";
        timeLabel.textContent = formatTime(item.createdAt);

        const deleteBtn = document.createElement("button");
        deleteBtn.className = "whs-delete-btn";
        deleteBtn.textContent = "Delete";
        deleteBtn.addEventListener("click", () => handleDelete(item.id));

        metaRight.appendChild(timeLabel);
        metaRight.appendChild(deleteBtn);

        metaRow.appendChild(link);
        metaRow.appendChild(metaRight);

        li.appendChild(textDiv);
        li.appendChild(metaRow);

        listEl.appendChild(li);
      }
    }

    async function handleDelete(id) {
      await new Promise((resolve) => {
        chrome.runtime.sendMessage({ type: "DELETE_HIGHLIGHT", id }, () => resolve());
      });
      renderList();
    }

    async function handleSummarize() {
      const summarySection = document.getElementById("summarySection");
      const summaryText = document.getElementById("summaryText");
      summarySection.classList.remove("hidden");
      summaryText.textContent = "Thinking...";

      const highlights = await getHighlights();
      if (!highlights.length) {
        summaryText.textContent = "There is nothing to summarize yet. Save a few highlights first.";
        return;
      }

      const combinedText = highlights.map((h, index) => `(${index + 1}) ${h.text}`).join("\n");

      if (!OPENAI_API_KEY || OPENAI_API_KEY === "YOUR_OPENAI_API_KEY_HERE") {
        summaryText.textContent =
          "AI summary is not configured. Add your OpenAI API key in popup.js before using this feature.";
        return;
      }

      try {
        const response = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${OPENAI_API_KEY}`
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: [
              {
                role: "system",
                content:
                  "You are helping the user quickly review text snippets they saved from around the web. " +
                  "Write a short, readable summary in a few bullet points."
              },
              {
                role: "user",
                content: `Summarize the following saved highlights:
${combinedText}`
              }
            ],
            temperature: 0.3
          })
        });

        if (!response.ok) {
          throw new Error("API request failed");
        }

        const json = await response.json();
        const content = json.choices?.[0]?.message?.content?.trim() || "";
        summaryText.textContent = content || "I couldn't create a summary for these highlights.";
      } catch (err) {
        console.error("Summary error:", err);
        summaryText.textContent =
          "Something went wrong while talking to the AI API. Double-check your API key and network.";
      }
    }

    document.addEventListener("DOMContentLoaded", () => {
      renderList();

      const summarizeBtn = document.getElementById("summarizeBtn");
      summarizeBtn.addEventListener("click", handleSummarize);
    });
