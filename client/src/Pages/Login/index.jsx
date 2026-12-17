import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, ArrowLeft } from "lucide-react";
import { toast } from "react-toastify";
import { useDispatch, useSelector } from "react-redux";
import { useLoginUserMutation } from "../../features/api/authApi";
import { storeUserInfo } from "../../features/slices/userSlice";

const Login = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isLoggedIn } = useSelector((state) => state.User);
  const [loginUser, { isLoading }] = useLoginUserMutation();

  const [userInfo, setUserInfo] = useState({ name: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (isLoggedIn) {
      navigate("/");
    }
  }, [isLoggedIn, navigate]);

  const handleChange = (e) => {
    setUserInfo((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const submitCredentials = async (name, password) => {
    try {
      const data = await loginUser({ name, password }).unwrap();
      dispatch(storeUserInfo(data));
      toast.success("Signed in");
      navigate("/");
    } catch (error) {
      toast.error(error?.data?.message || "Invalid credentials");
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!userInfo.name.trim() || !userInfo.password) {
      toast.warning("Username or email and password are required");
      return;
    }
    await submitCredentials(userInfo.name.trim(), userInfo.password);
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col justify-center px-4 py-12">
      <div className="w-full max-w-md mx-auto space-y-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-neutral-600 hover:text-neutral-950 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to HaitianSpots
        </Link>

        <div className="bg-white border border-neutral-200 rounded-2xl p-8 space-y-6">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-950">
              Sign in to HaitianSpots
            </h1>
            <p className="text-sm text-neutral-500">
              Save favorite places, add new spots, and post community notes.
            </p>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-name"
                className="block text-xs font-medium text-neutral-700 mb-1.5"
              >
                Username or Email
              </label>
              <input
                id="login-name"
                name="name"
                type="text"
                autoComplete="username"
                required
                placeholder="NadiaJean or you@example.com"
                value={userInfo.name}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-transparent"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-medium text-neutral-700 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  placeholder="Enter your password"
                  value={userInfo.password}
                  onChange={handleChange}
                  className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-transparent"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-neutral-400 hover:text-neutral-700 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-neutral-950 rounded-lg hover:bg-[#1D4ED8] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {isLoading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <div className="pt-4 border-t border-neutral-100 space-y-3">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => submitCredentials("NadiaJean", "haiti2026")}
              className="w-full py-2.5 px-4 text-xs font-medium text-neutral-800 bg-neutral-100 rounded-lg hover:bg-neutral-200 transition-colors cursor-pointer"
            >
              Continue with Demo Account (NadiaJean)
            </button>

            <p className="text-center text-xs text-neutral-500">
              Don’t have an account?{" "}
              <Link
                to="/register"
                className="font-semibold text-neutral-950 hover:text-[#1D4ED8] underline underline-offset-2"
              >
                Create one
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
