import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { toast } from "react-toastify";
import { useDispatch } from "react-redux";
import {
  useLoginUserMutation,
  useRegisterUserMutation,
} from "../../features/api/authApi";
import { storeUserInfo } from "../../features/slices/userSlice";

const Register = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [registerUser, { isLoading }] = useRegisterUserMutation();
  const [loginUser] = useLoginUserMutation();

  const [userInfo, setUserInfo] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    setUserInfo((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const { name, email, password } = userInfo;
    if (!name.trim() || !email.trim() || !password) {
      toast.warning("Name, email, and password are required");
      return;
    }

    try {
      await registerUser({
        name: name.trim(),
        email: email.trim(),
        password,
      }).unwrap();

      const loginData = await loginUser({
        name: name.trim(),
        password,
      }).unwrap();

      dispatch(storeUserInfo(loginData));
      toast.success("Account created");
      navigate("/");
    } catch (error) {
      toast.error(error?.data?.message || "Could not create account");
    }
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
              Create your account
            </h1>
            <p className="text-sm text-neutral-500">
              Join the community to contribute Haitian kitchens and reviews.
            </p>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="reg-name"
                className="block text-xs font-medium text-neutral-700 mb-1.5"
              >
                Username
              </label>
              <input
                id="reg-name"
                name="name"
                type="text"
                required
                placeholder="e.g., JeanPierre"
                value={userInfo.name}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-transparent"
              />
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="block text-xs font-medium text-neutral-700 mb-1.5"
              >
                Email Address
              </label>
              <input
                id="reg-email"
                name="email"
                type="email"
                required
                placeholder="you@example.com"
                value={userInfo.email}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-transparent"
              />
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="block text-xs font-medium text-neutral-700 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  placeholder="At least 6 characters"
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
              {isLoading ? "Creating account..." : "Create Account"}
            </button>
          </form>

          <p className="text-center text-xs text-neutral-500 pt-2 border-t border-neutral-100">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-semibold text-neutral-950 hover:text-[#1D4ED8] underline underline-offset-2"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
