document.addEventListener("DOMContentLoaded", () => {
  // 1. Load saved settings when the popup is opened
  chrome.storage.sync.get(
    [
      "viewMode",
      "fontFamily",
      "fontSize",
      "fontColor",
      "bgColor",
      "hideImages",
    ],
    (data) => {
      if (data.viewMode) {
        document.querySelector(
          `input[name="viewMode"][value="${data.viewMode}"]`,
        ).checked = true;
      }
      if (data.fontFamily)
        document.getElementById("fontFamily").value = data.fontFamily;
      if (data.fontSize)
        document.getElementById("fontSize").value = data.fontSize;
      if (data.fontColor)
        document.getElementById("fontColor").value = data.fontColor;
      if (data.bgColor) document.getElementById("bgColor").value = data.bgColor;
      if (data.hideImages !== undefined)
        document.getElementById("hideImages").checked = data.hideImages;
    },
  );

  // 2. Handle the "Apply Changes" button click
  document.getElementById("applyBtn").addEventListener("click", () => {
    const viewMode = document.querySelector(
      'input[name="viewMode"]:checked',
    ).value;
    const fontFamily = document.getElementById("fontFamily").value;
    const fontSize = document.getElementById("fontSize").value;
    const fontColor = document.getElementById("fontColor").value;
    const bgColor = document.getElementById("bgColor").value;
    const hideImages = document.getElementById("hideImages").checked;

    // WARNING LOGIC: Check if font and background colors are the same
    if (viewMode === "custom" && fontColor === bgColor) {
      alert(
        "⚠️ WARNING: You have selected the same color for both the Background and the Font. Please change one of them to ensure the text remains readable.",
      );
      return; // Stop the function here so changes aren't applied
    }

    const settings = {
      viewMode,
      fontFamily,
      fontSize,
      fontColor,
      bgColor,
      hideImages,
    };

    // Save settings and apply them to the current tab
    chrome.storage.sync.set(settings, () => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]) {
          chrome.scripting.executeScript({
            target: { tabId: tabs[0].id },
            func: applyStylesToPage,
            args: [settings],
          });
        }
      });
    });
  });
});

// 3. This function gets injected and runs directly inside the webpage
function applyStylesToPage(settings) {
  const styleId = "page-customizer-injected-style";
  let styleEl = document.getElementById(styleId);

  // Remove existing custom styles if they exist to reset the page
  if (styleEl) {
    styleEl.remove();
  }

  // If "Normal View" is selected, we stop here (page remains default)
  if (settings.viewMode === "normal") {
    return;
  }

  // Create and inject new CSS styles for "Customized View"
  styleEl = document.createElement("style");
  styleEl.id = styleId;

  // Force colors and fonts on all elements, but preserve native link colors
  let css = `
    body, body * {
      font-family: ${settings.fontFamily} !important;
      color: ${settings.fontColor} !important;
      background-color: ${settings.bgColor} !important;
    }
    body, p, span, a, h1, h2, h3, h4, h5, h6, li, td, th, div {
      font-size: ${settings.fontSize}px !important;
    }
    a:link {
      color: #0000EE !important;
    }
    a:visited {
      color: #551A8B !important;
    }
    a:active {
      color: #EE0000 !important;
    }
  `;

  // Add CSS to hide images if the toggle is checked
  if (settings.hideImages) {
    css += `
      img, picture, svg, video, canvas {
        display: none !important;
      }
      * {
        background-image: none !important;
      }
    `;
  }

  styleEl.textContent = css;
  document.documentElement.appendChild(styleEl);
}
