"use client";

/**
 * Applies the saved theme before first paint so there's no flash (public prd 8.1).
 * "light" | "dark" in localStorage, else the system setting.
 */
const code = `(function(){var t=null;try{t=localStorage.getItem("theme")}catch(e){}try{var d=t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d)}catch(e){}})();`;

/**
 * The server HTML carries a real script, which runs before first paint. When
 * React builds this element in the browser it would never run anyway, so it is
 * an inert text/plain block there (React warns about executable scripts it
 * creates on the client).
 */
export function ThemeScript() {
  const browser = typeof window !== "undefined";
  return <script suppressHydrationWarning type={browser ? "text/plain" : undefined} dangerouslySetInnerHTML={{ __html: code }} />;
}
