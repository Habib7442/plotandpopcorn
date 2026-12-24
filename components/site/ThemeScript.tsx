/**
 * Applies the saved theme before first paint so there's no flash (public prd 8.1).
 * "light" | "dark" in localStorage, else the system setting.
 */
const code = `(function(){try{var t=localStorage.getItem("theme");var d=t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d)}catch(e){}})();`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
