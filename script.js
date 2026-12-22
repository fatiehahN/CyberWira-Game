const gameFrame = document.getElementById("cyberwira-game");
const gameFrameWrap = document.getElementById("game-frame-wrap");
const gamePlaceholder = document.getElementById("game-placeholder");
const fullscreenButton = document.getElementById("fullscreen-button");
const reloadButton = document.getElementById("reload-button");
const currentYear = document.getElementById("current-year");

currentYear.textContent = new Date().getFullYear();

// Show the setup message until a real itch.io embed URL has been added.
const embedUrl = gameFrame.getAttribute("src");
if (embedUrl && !embedUrl.includes("PASTE_YOUR_ITCH_EMBED_URL_HERE")) {
  gamePlaceholder.hidden = true;
} else {
  gameFrame.style.visibility = "hidden";
}

fullscreenButton.addEventListener("click", async () => {
  try {
    await gameFrame.requestFullscreen();
  } catch (error) {
    console.error("Could not enter fullscreen:", error);
    alert("Unable to enter fullscreen. Please try again.");
  }
});

reloadButton.addEventListener("click", () => {
  if (embedUrl && !embedUrl.includes("PASTE_YOUR_ITCH_EMBED_URL_HERE")) {
    gameFrame.src = embedUrl;
  } else {
    alert("Add your itch.io embed URL to index.html first.");
  }
});