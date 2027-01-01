const screens = import.meta.glob("./tools/**/*.tsx");

const priority = ["/text/", "/images/", "/pro/", "/career/", "/business/", "/pdf/"];
const rank = (path: string) => {
  const index = priority.findIndex((folder) => path.includes(folder));
  return index < 0 ? priority.length : index;
};

async function preloadTools() {
  const connection = (navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  }).connection;
  if (connection?.saveData || connection?.effectiveType?.includes("2g")) return;

  for (const path of Object.keys(screens).sort((a, b) => rank(a) - rank(b))) {
    try {
      await screens[path]();
    } catch {
      // The tool will try again when it is opened.
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
}

const start = () => {
  setTimeout(() => void preloadTools(), 1500);
};

if (document.readyState === "complete") start();
else window.addEventListener("load", start, { once: true });
