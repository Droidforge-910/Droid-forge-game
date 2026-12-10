/**
 * ============================================================================
 * DEDICATED UNIVERSAL AD MANAGER (ads.js)
 * ============================================================================
 * Instructions:
 * 1. Niche diye gaye slots mein apna Adsterra (ya kisi bhi network ka)
 *    <script>...</script> code paste karein.
 * 2. Jis slot ko chalu karna hai uska `enabled: true` kar dein.
 * 3. Script tags automatically execute honge (including document.write & async).
 * ============================================================================
 */

const AD_CONFIG = {
  // 1. TOP BANNER AD (Header ke neeche dikhega — e.g. 320x50 Banner)
  topBanner: {
    enabled: true, // <-- Ad chalu karne ke liye true karein
    code: `
      <!-- YAHAN APNA TOP BANNER AD SCRIPT PASTE KAREIN -->
    `
  },

  // 2. RESULT SCREEN AD (Score card ke neeche dikhega — e.g. 300x250 ya Native Banner)
  resultBanner: {
    enabled: true, // <-- Ad chalu karne ke liye true karein
    code: `
    <script async fetchpriority="high" data-cfasync="false" src="https://bicea.org/21/7672a087bf04b47a16bd5fd7e49d5210"></script>
<div id="container-7672a087bf04b47a16bd5fd7e49d5210"></div>
    `
  },

  // 3. GLOBAL / SOCIAL BAR / POPUNDER SCRIPT (Poore page par chalne wala script)
  globalScript: {
    enabled: false, // <-- Ad chalu karne ke liye true karein
    code: `
      <!-- YAHAN APNA SOCIAL BAR YA POPUNDER SCRIPT PASTE KAREIN -->
    `
  }
};

/**
 * Universal Script Injector (Supports inline JS, external src scripts, and HTML banners)
 */
function injectAdMarkup(containerEl, rawHtml) {
  if (!containerEl || !rawHtml || !rawHtml.trim()) return;

  containerEl.classList.remove("hidden");
  containerEl.innerHTML = "";

  const tempDiv = document.createElement("div");
  tempDiv.innerHTML = rawHtml.trim();

  Array.from(tempDiv.childNodes).forEach(node => {
    if (node.tagName === "SCRIPT") {
      const freshScript = document.createElement("script");
      // Copy all attributes (src, async, data-cfasync, type, etc.)
      Array.from(node.attributes).forEach(attr => {
        freshScript.setAttribute(attr.name, attr.value);
      });
      if (node.textContent) {
        freshScript.textContent = node.textContent;
      }
      containerEl.appendChild(freshScript);
    } else {
      containerEl.appendChild(node.cloneNode(true));
    }
  });
}

function initAllAds() {
  try {
    if (AD_CONFIG.topBanner && AD_CONFIG.topBanner.enabled) {
      injectAdMarkup(document.getElementById("ad-slot-top"), AD_CONFIG.topBanner.code);
    }
    if (AD_CONFIG.resultBanner && AD_CONFIG.resultBanner.enabled) {
      injectAdMarkup(document.getElementById("ad-slot-result"), AD_CONFIG.resultBanner.code);
    }
    if (AD_CONFIG.globalScript && AD_CONFIG.globalScript.enabled) {
      const globalHolder = document.createElement("div");
      globalHolder.style.display = "none";
      document.body.appendChild(globalHolder);
      injectAdMarkup(globalHolder, AD_CONFIG.globalScript.code);
    }
  } catch (err) {
    console.warn("Ad loader skipped:", err);
  }
}

// Auto-initialize ads once DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initAllAds);
} else {
  initAllAds();
}