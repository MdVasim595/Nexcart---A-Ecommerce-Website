import { useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { authApi, forgetRememberedDevice, signInOnRememberedDevice } from "../utils/api";
import { getRememberedDevice, saveRememberedDevice, saveUserSession, useSessionUser } from "../utils/localStorageHelper";

const inputClass = "min-h-11 w-full min-w-0 rounded-lg border border-control px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

export default function Register() {
  const { state } = useLocation();
  const user = useSessionUser();
  const [device, setDevice] = useState(getRememberedDevice);
  const [email, setEmail] = useState(() => device?.email ?? "");
  const [challengeEmail, setChallengeEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [rememberDevice, setRememberDevice] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submitEmail(event) {
    event.preventDefault();
    const address = email.trim().toLowerCase();
    setError("");
    setBusy(true);
    try {
      if (device?.email === address) {
        const session = await signInOnRememberedDevice(device);
        if (session) {
          saveUserSession(session.user, session.token);
          return;
        }
        setDevice(null);
      }
      await authApi.post("/auth/send-otp", { email: address });
      setChallengeEmail(address);
    } catch (error) {
      setError(error.response?.data?.message || "Unable to continue. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { data } = await authApi.post("/auth/verify-otp", {
        email: challengeEmail, otp, rememberDevice,
      });
      if (data.deviceToken) {
        // Revoke the previous credential when this browser remembers a new account.
        forgetRememberedDevice().catch(() => {});
        saveRememberedDevice(data.user.email, data.deviceToken);
      }
      saveUserSession(data.user, data.token);
    } catch (error) {
      setError(error.response?.data?.message || "Unable to sign in. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function forgetDevice() {
    setError("");
    setBusy(true);
    try {
      await forgetRememberedDevice();
      setDevice(null);
      setEmail("");
    } catch {
      setError("Unable to forget this device. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function changeEmail() {
    setChallengeEmail("");
    setOtp("");
    setError("");
  }

  if (user) return <Navigate to={state?.from ?? "/"} replace />;

  return (
    <main className="mx-auto flex w-full min-w-0 max-w-5xl justify-center px-4 pb-10 pt-8 sm:pt-16">
      <section aria-labelledby="register-title" className="w-full min-w-0 max-w-sm overflow-hidden rounded-xl border border-line bg-white shadow-sm">
        <div className="bg-brand px-5 py-5 text-white sm:px-6">
          <p className="text-xl font-semibold">Great Quality</p>
          <p className="text-sm">Lowest Prices</p>
        </div>
        <div className="p-5 sm:p-6">
          <h1 id="register-title" className="text-xl font-semibold leading-snug">
            {challengeEmail ? "Verify your email" : "Sign up or log in"}
          </h1>
          {challengeEmail && (
            <p role="status" className="mt-2 text-sm text-muted">
              We sent a 6-digit code to <span className="break-all font-medium">{challengeEmail}</span>.
            </p>
          )}
          {error && <p role="alert" className="mt-3 rounded-md bg-danger-soft p-3 text-sm text-danger">{error}</p>}

          {challengeEmail ? (
            <form onSubmit={verifyOtp} className="mt-4 space-y-4">
              <fieldset disabled={busy} className="min-w-0 space-y-4 disabled:opacity-70">
                <label className="block space-y-1 text-sm font-medium">
                  <span>Verification code</span>
                  <input type="text" name="otp" inputMode="numeric" autoComplete="one-time-code" value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} required pattern="[0-9]{6}" placeholder="6-digit code" className={inputClass} />
                </label>
                <label className="flex items-start gap-2 text-sm">
                  <input type="checkbox" checked={rememberDevice} onChange={(event) => setRememberDevice(event.target.checked)} className="mt-0.5 size-4 shrink-0" />
                  <span>Remember this device so I can log in without another code.</span>
                </label>
                <button type="submit" className="button-primary min-h-11 w-full rounded-lg px-3 py-2 font-semibold">
                  {busy ? "Verifying…" : "Verify and continue"}
                </button>
                <button type="button" onClick={changeEmail} className="text-sm font-medium text-brand underline-offset-4 hover:underline">
                  Change email
                </button>
              </fieldset>
            </form>
          ) : (
            <form onSubmit={submitEmail} className="mt-4 space-y-4">
              <label className="block space-y-1 text-sm font-medium">
                <span>Email</span>
                <input type="email" name="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Enter your email" className={inputClass} />
              </label>
              <button type="submit" disabled={busy} className="button-primary min-h-11 w-full rounded-lg px-3 py-2 font-semibold disabled:opacity-70">
                {busy ? "Please wait…" : "Continue"}
              </button>
              {device && (
                <button type="button" onClick={forgetDevice} disabled={busy} className="text-sm font-medium text-brand underline-offset-4 hover:underline">
                  Forget this device
                </button>
              )}
            </form>
          )}
          <p className="mt-5 text-center text-xs text-muted">
            By continuing, you agree to the Terms &amp; Conditions and Privacy Policy.
          </p>
        </div>
      </section>
    </main>
  );
}
