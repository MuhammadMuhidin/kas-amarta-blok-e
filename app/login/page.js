"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { startAuthentication, startRegistration } from "@simplewebauthn/browser";

import Toast from "@/components/Toast";
import Link from "next/link";
import PublicIcon from "@/components/public/PublicIcon";
import ConfirmModal from "@/components/ConfirmModal";
import { ADMIN_ACCESS_ROLES } from "@/lib/adminRoles";

const SECURITY_STEPS = [
  { key: "password", number: "1", label: "Identity" },
  { key: "otp", number: "2", label: "OTP" },
  { key: "pin", number: "3", label: "Final Key" },
];

function getLoginErrorMessage(message, fallback = "Login failed") {
  const text = String(message || "").trim();
  const normalized = text.toLowerCase();

  if (!text) return fallback;
  if (normalized.includes("wrong password")) return "Wrong password";
  if (normalized.includes("wrong pin")) return "Wrong PIN";
  if (normalized.includes("otp harus 6 digit")) return "OTP must be 6 digits";
  if (normalized.includes("otp tidak valid")) return "Invalid OTP";
  if (normalized.includes("otp sudah expired")) return "OTP has expired";
  if (normalized.includes("otp tidak ditemukan") || normalized.includes("belum dikirim")) {
    return "OTP was not found or has not been sent";
  }
  if (normalized.includes("too many") || normalized.includes("rate limit")) {
    return "Too many attempts. Please try again later";
  }
  if (normalized.includes("passkey") || normalized.includes("webauth")) return text;

  return text;
}

function getStepIndex(step) {
  return SECURITY_STEPS.findIndex((item) => item.key === step);
}

export default function Login() {
  const router = useRouter();
  const [isDark, setIsDark] = useState(false);
  const [role, setRole] = useState("admin");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [otpRequested, setOtpRequested] = useState(false);
  const [pin, setPin] = useState("");
  const [needPin, setNeedPin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [toast, setToast] = useState({ show: false, type: "info", message: "" });

  useEffect(() => {
    async function checkExistingSession() {
      try {
        const res = await fetch("/api/admin/sessions/check", { cache: "no-store" });
        if (res.ok) {
          router.replace("/admin");
          return;
        }
        if (res.status === 401) await fetch("/api/logout", { method: "POST", cache: "no-store" });
      } finally {
        setCheckingSession(false);
      }
    }
    checkExistingSession();
  }, [router]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const updateTheme = () => setIsDark(media.matches);
    updateTheme();
    media.addEventListener("change", updateTheme);
    return () => media.removeEventListener("change", updateTheme);
  }, []);

  function notify(message, type = "info") {
    setToast({ show: true, type, message });
    setTimeout(() => setToast((prev) => ({ ...prev, show: false })), 2600);
  }

  function resetOtpStep() {
    setOtp("");
    setOtpRequested(false);
    setNeedPin(false);
    setPin("");
  }

  const step = needPin ? "pin" : otpRequested ? "otp" : "password";
  const stepIndex = getStepIndex(step);
  const subtitle = step === "password"
    ? "Select your role and verify your access credentials."
    : step === "otp"
      ? "Enter the 6-digit OTP sent to the registered WhatsApp number."
      : "Complete verification with your administrator PIN.";
  const sectionTitle = step === "password"
    ? "1. Verify Your Identity"
    : step === "otp"
      ? "2. Confirm WhatsApp OTP"
      : "3. Unlock Dashboard";

  async function requestOtp(e) {
    e?.preventDefault();
    if (loading || sendingOtp || needPin) return;
    if (!password.trim()) return notify("Password is required", "warning");

    setSendingOtp(true);

    try {
      const res = await fetch("/api/admin/auth/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        return notify(getLoginErrorMessage(data.error, "Failed to send OTP"), "error");
      }

      // WhatsApp Services OFF:
      // Backend membuat OTP internal, lalu frontend langsung login tanpa menampilkan layar OTP.
      if (data.otp_delivery === "disabled" && data.login_otp) {
        setOtpRequested(true);
        setOtp(data.login_otp);
        notify(data.message || "WhatsApp disabled. Continuing login.", "info");

        const loginRes = await fetch("/api/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            role,
            otp: data.login_otp,
            password,
          }),
        });

        const loginData = await loginRes.json();

        if (!loginRes.ok) {
          return notify(getLoginErrorMessage(loginData.error, "Login failed"), "error");
        }

        if (loginData.need_pin) {
          setNeedPin(true);
          notify("Enter admin PIN", "info");
          return;
        }

        if (loginData.need_webauth) {
          notify("Passkey verification is required", "info");
          await loginWithWebAuth();
          return;
        }

        notify("Login successful", "success");
        router.replace("/admin");
        return;
      }

      // WhatsApp Services ON:
      // Flow normal, user input OTP dari WhatsApp.
      setOtpRequested(true);
      setOtp("");
      notify(data.message || "OTP sent to WhatsApp", "success");
    } catch (err) {
      notify(getLoginErrorMessage(err.message, "Failed to send OTP"), "error");
    } finally {
      setSendingOtp(false);
    }
  }

  async function submit(e) {
    e.preventDefault();
    if (loading) return;
    if (!password.trim()) return notify("Password is required", "warning");
    if (!otpRequested) return notify("Please request an OTP first", "warning");
    if (!otp.trim()) return notify("OTP is required", "warning");
    if (needPin && !pin.trim()) return notify("PIN is required", "warning");

    setLoading(true);

    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          otp,
          password,
          pin: needPin ? pin : undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        return notify(getLoginErrorMessage(data.error, "Login failed"), "error");
      }

      if (data.need_pin) {
        setNeedPin(true);
        notify("Enter admin PIN", "info");
        return;
      }

      if (data.need_webauth) {
        notify("Passkey verification is required", "info");
        await loginWithWebAuth();
        return;
      }

      notify("Login successful", "success");
      router.replace("/admin");
    } catch (err) {
      notify(getLoginErrorMessage(err.message, "Login failed"), "error");
    } finally {
      setLoading(false);
    }
  }

  async function loginWithWebAuth() {
    try {
      const optionsRes = await fetch("/api/webauth/auth/options");
      const options = await optionsRes.json();
      if (!optionsRes.ok) return notify(getLoginErrorMessage(options.error, "Passkey is not available"), "error");

      const credential = await startAuthentication(options);
      const verifyRes = await fetch("/api/webauth/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credential),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) return notify(getLoginErrorMessage(verifyData.error, "Passkey verification failed"), "error");

      notify("Passkey verified successfully", "success");
      router.replace("/admin");
    } catch (err) {
      notify(getLoginErrorMessage(err.message, "Passkey verification cancelled"), "error");
    }
  }

  async function handleConfirmRegister() {
    setConfirmOpen(false);
    setLoading(true);
    try {
      notify("Preparing passkey", "info");
      const optionsRes = await fetch("/api/webauth/register/options");
      const options = await optionsRes.json();
      if (!optionsRes.ok) return notify(getLoginErrorMessage(options.error, "Failed to prepare passkey"), "error");

      const credential = await startRegistration(options);
      const verifyRes = await fetch("/api/webauth/register/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credential),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) return notify(getLoginErrorMessage(verifyData.error, "Passkey registration failed"), "error");
      notify("Passkey registered successfully", "success");
    } catch (err) {
      notify(getLoginErrorMessage(err.message, "Passkey registration cancelled"), "error");
    } finally {
      setLoading(false);
    }
  }

  if (checkingSession) return <main className="public-login-shell"><section className="public-login-card" role="status" aria-label="Checking session"><div className="public-login-mark"><PublicIcon name="shield" size={26}/></div><h1>Amarta Secure Access</h1><p>Checking session...</p></section></main>;

  return (
    <main className="public-login-shell">
      <Toast {...toast} />
      <ConfirmModal open={confirmOpen} isDark={isDark} title="Register new passkey?" message="The existing passkey will be replaced." confirmText="Register" cancelText="Cancel" onCancel={()=>setConfirmOpen(false)} onConfirm={handleConfirmRegister}/>
      <header className="public-login-brand"><Link href="/"><PublicIcon name="left"/>Amarta Residence · Blok E</Link></header>
      <form className="public-login-card" onSubmit={step==="password"?requestOtp:submit} data-enter>
        <div className="public-login-mark"><PublicIcon name="shield" size={26}/></div>
        <h1>Amarta Secure Access</h1>
        <p>{subtitle}</p>
        <ol className="public-login-steps">{SECURITY_STEPS.map((item,index)=><li key={item.key} aria-current={index===stepIndex?"step":undefined} className={index<=stepIndex?"is-current":""}><span>{item.number}</span><strong>{item.label}</strong></li>)}</ol>
        <section className="public-login-fields">
          <h2>{sectionTitle}</h2>
          {step==="password" && <>
            <label htmlFor="public-login-role">Role</label>
            <select id="public-login-role" value={role} disabled={loading||sendingOtp} onChange={event=>{setRole(event.target.value);resetOtpStep();}}>{ADMIN_ACCESS_ROLES.map(item=><option key={item.value} value={item.value}>{item.label}</option>)}</select>
            <label htmlFor="public-login-password">Password</label>
            <input id="public-login-password" type="password" autoComplete="current-password" placeholder="Enter your password" value={password} disabled={loading||sendingOtp} onChange={event=>{setPassword(event.target.value);resetOtpStep();}}/>
            <button className="public-primary-button" type="submit" disabled={loading||sendingOtp||!password.trim()}>{sendingOtp?"Checking...":"Continue"}</button>
          </>}
          {step==="otp" && <>
            <label htmlFor="public-login-otp">OTP Code</label>
            <input id="public-login-otp" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="OTP Code" value={otp} disabled={loading} onChange={event=>setOtp(event.target.value.replace(/\D/g,"").slice(0,6))}/>
            <button className="public-primary-button" type="submit" disabled={loading||otp.length!==6}>{loading?"Verifying...":"Verify OTP"}</button>
          </>}
          {step==="pin" && <>
            <label htmlFor="public-login-pin">Admin PIN</label>
            <input id="public-login-pin" type="password" placeholder="Admin PIN" value={pin} disabled={loading} onChange={event=>setPin(event.target.value)}/>
            <button className="public-primary-button" type="submit" disabled={loading||!pin.trim()}>{loading?"Processing...":"Unlock Dashboard"}</button>
            <button className="public-secondary-button" type="button" disabled={loading} onClick={()=>setConfirmOpen(true)}>Register Passkey</button>
          </>}
        </section>
        <p className="public-login-protection">Protected by password, OTP, PIN, and passkey verification.</p>
      </form>
    </main>
  );
}
