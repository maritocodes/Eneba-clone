import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import Button from "../atoms/Button";

const API_BASE_URL =
  import.meta.env.VITE_API_URL?.replace(/\/+$/, "") ||
  "http://localhost:8080/api/v1";

interface RegisterFormProps {
  onSuccess?: (user: unknown) => void;
}

const RegisterForm = ({ onSuccess }: RegisterFormProps) => {
  const navigate = useNavigate();
  const { setSession, refreshUser } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!email || !password || !confirmPassword) {
      setError("Please fill out all fields.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error?.message || data?.message || "Could not create account.");
        return;
      }

      setSession(data.token, data.user);

      onSuccess?.(data?.user ?? data);
      if (!data?.user) {
        await refreshUser();
      }
      navigate("/");
    } catch {
      setError("Network error while registering. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form className="w-fit flex flex-col" onSubmit={handleSubmit} noValidate>
      <h2 className="mb-0!">Register</h2>
      <h3 className="text-white/60 text-xs mb-6 font-extrabold">
        Already have an account?{" "}
        <Link
          to="/login"
          className="text-action hover:text-action-hover cursor-pointer transition-all duration-150 ease-in-out"
        >
          Login
        </Link>
      </h3>

      <input
        className="p-5 mb-2 bg-[#32117d]/50 hover:bg-black/40 transition-all duration-150 ease-in-out cursor-pointer text-white placeholder:text-white/50 outline-none"
        placeholder="Email"
        type="email"
        name="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        disabled={isSubmitting}
      />

      <input
        className="p-5 mb-2 bg-[#32117d]/50 hover:bg-black/40 transition-all duration-150 ease-in-out cursor-pointer text-white placeholder:text-white/50 outline-none"
        placeholder="Password"
        type={showPassword ? "text" : "password"}
        name="password"
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        disabled={isSubmitting}
      />

      <input
        className="p-5 bg-[#32117d]/50 hover:bg-black/40 transition-all duration-150 ease-in-out cursor-pointer text-white placeholder:text-white/50 outline-none"
        placeholder="Confirm password"
        type={showPassword ? "text" : "password"}
        name="confirmPassword"
        autoComplete="new-password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        disabled={isSubmitting}
      />

      <button
        type="button"
        onClick={() => setShowPassword((prev) => !prev)}
        className="mb-4 mt-2 self-start bg-none border-none text-xs text-action/80 hover:text-action-hover cursor-pointer"
      >
        <span>{showPassword ? "Hide Passwords" : "Show Passwords"}</span>
      </button>

      {error && (
        <p role="alert" className="mb-4 text-xs font-semibold text-red-400">
          {error}
        </p>
      )}

      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? "Creating account..." : "Register"}
      </Button>
    </form>
  );
};

export default RegisterForm;