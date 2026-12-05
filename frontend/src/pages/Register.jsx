import { useState } from "react";
import axios from "axios";
import { Navigate, useLocation } from "react-router-dom";
import { saveUserSession, useSessionUser } from "../utils/localStorageHelper";

const API_URL = import.meta.env.VITE_API_URL;

const Register = () => {
  const { state } = useLocation();
  const user = useSessionUser();
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState(1);

  const [loading, setLoading] = useState(false);

  const sendOtp = async () => {
    if (!email) return alert("Enter email");

    try {
      setLoading(true);

      await axios.post(`${API_URL}/auth/send-otp`, { email });

      alert("OTP sent to your email 📩"); // 👈 important
      setStep(2);

    } catch (err) {
      console.log(err);
      alert("Failed to send OTP ❌");
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async () => {
    setLoading(true);
    try {
      const { data } = await axios.post(`${API_URL}/auth/verify-otp`, { email, otp: otp.trim() });
      saveUserSession(data.user, data.token);
    } catch (err) {
      alert(err.response?.status === 400 ? "Invalid or expired OTP" : "Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (user) return <Navigate to={state?.from ?? "/"} replace />;

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center">

      <div className="w-full max-w-sm bg-white rounded-xl shadow-lg overflow-hidden">

        {/* TOP BANNER */}
        <div className="bg-brand p-6 text-white">
          <h2 className="text-xl font-semibold">Great Quality</h2>
          <p className="text-sm">Lowest Prices</p>
        </div>

        {/* CONTENT */}
        <div className="p-6">

          <h2 className="text-lg font-semibold mb-4">
            Sign up or log in to view your profile
          </h2>

          {step === 1 && (
            <>
              <label className="text-sm text-muted">Email</label>

              <input
                type="email"
                placeholder="Enter your email"
                className="w-full border-b-2 border-control focus:outline-none focus:border-brand py-2 mb-6"
                onChange={(e) => setEmail(e.target.value)}
              />

              <button
                onClick={sendOtp}
                disabled={loading}
                className="w-full button-primary py-2 rounded-lg font-semibold"
              >
                {loading ? "Sending..." : "Continue"}
              </button>
            </>
          )}

          {step === 2 && (
            <>
              <label className="text-sm text-muted">Enter OTP</label>

              <input
                type="text"
                placeholder="Enter OTP"
                className="w-full border-b-2 border-control focus:outline-none focus:border-brand py-2 mb-6"
                onChange={(e) => setOtp(e.target.value)}
              />

              <button
                onClick={verifyOtp}
                disabled={loading}
                className="w-full button-primary py-2 rounded-lg font-semibold"
              >
                {loading ? "Verifying..." : "Verify OTP"}
              </button>
            </>
          )}

          {/* TERMS */}
          <p className="text-xs text-muted mt-6 text-center">
            By continuing, you agree to Terms & Conditions and Privacy Policy
          </p>

        </div>
      </div>
    </div>
  );
};

export default Register;
