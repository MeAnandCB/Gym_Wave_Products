// Login gate. Note: this runs in the browser, so it keeps casual visitors out but is not real security.
(function(){
const SALT = "74dc1b3a2a72e93d29a1673b";
const HASH = "197866a7fb76a973d6530480266ab2a7755a52dc72bc522b86d9adcf7009f447"; // SHA-256 of SALT:username:password (see login-details.txt)
const KEY = "gym_auth";
const $ = s => document.querySelector(s);
const gate = $("#gate"), form = $("#loginForm"), err = $("#loginError"), pass = $("#loginPass");

function show(screen){ gate.dataset.screen = screen; window.scrollTo(0, 0); if (screen === "login") $("#loginUser").focus(); }
function unlock(){
  document.body.classList.remove("locked"); gate.hidden = true;
  window.dispatchEvent(new Event("hashchange")); // redraw now that the app is visible
}
async function digest(text){
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, "0")).join("");
}

document.querySelectorAll("[data-go]").forEach(b => b.onclick = () => show(b.dataset.go));
$("#showPass").onclick = e => { const hidden = pass.type === "password"; pass.type = hidden ? "text" : "password"; e.target.textContent = hidden ? "Hide" : "Show"; };
form.onsubmit = async e => {
  e.preventDefault(); err.textContent = "";
  if (!window.crypto || !crypto.subtle) { err.textContent = "Login needs a secure (https) address."; return; }
  const h = await digest(SALT + ":" + $("#loginUser").value.trim().toLowerCase() + ":" + pass.value);
  if (h !== HASH) { err.textContent = "Wrong username or password."; pass.select(); return; }
  localStorage.setItem(KEY, HASH); form.reset(); window.scrollTo(0, 0); unlock();
};
$("#logoutBtn").onclick = () => { localStorage.removeItem(KEY); location.replace(location.pathname); };

if (localStorage.getItem(KEY) === HASH) addEventListener("DOMContentLoaded", unlock);
else gate.hidden = false;
})();
