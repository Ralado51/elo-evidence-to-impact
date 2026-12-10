// Public synthetic demo only: when the server publishes /v3/demo-login.json (it does so only if the operator set the demo prefill variables),
// the therapist sign-in form is filled in so jurors can just press "Entrar". Nothing is stored; the account only holds synthetic data.
(async () => {
  try {
    const user = document.getElementById("signin-username"), pass = document.getElementById("signin-password");
    if (!user || !pass) return;
    const r = await fetch("./demo-login.json", { cache: "no-store" });
    if (!r.ok) return;
    const { username, password } = await r.json();
    if (typeof username !== "string" || typeof password !== "string") return;
    if (!user.value) user.value = username;
    if (!pass.value) pass.value = password;
  } catch { /* no prefill outside the public demo */ }
})();
