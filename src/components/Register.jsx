import React, { useState } from "react";
import { useNavigate } from "react-router";
import axios from "axios";
import { ToastContainer, toast } from "react-toastify";

const Register = () => {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const submit = async (e) => {
    e.preventDefault();

    try {
      const { data } = await axios.post(
        `${process.env.API_BASE_URL}/auth/register`,
        { name, email, password }
      );

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      localStorage.setItem("role", data.user.role);

      toast.success("Account created successfully 🎉");

      setTimeout(() => {
        if (data.user.role === "admin") navigate("/admin");
        else navigate("/login");
      }, 1500);
    } catch (err) {
      toast.error(err.response?.data?.message || "Registration failed ❌");
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-6 relative"
      style={{
        backgroundImage:
          "url('https://i.pinimg.com/1200x/31/80/97/318097cca3f05daa469f2af119506d1e.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* ✨ Warm Luxury Overlay (Updated Here) */}
      <div className="absolute inset-0 bg-[#F8F5F2]/70 backdrop-blur-sm"></div>

      {/* Register Card */}
      <form
        onSubmit={submit}
        className="relative z-10 w-full max-w-md
        bg-white/95 backdrop-blur-md
        p-10 rounded-3xl shadow-2xl
        border border-white/40"
      >
        {/* Brand */}
        <div className="text-center mb-6">
          <h1 className="text-2xl font-extrabold tracking-wide">
            <span className="text-black">Urban</span>
            <span className="text-[#B76E79]">Style</span>
          </h1>
        </div>

        {/* Title */}
        <h2 className="text-3xl font-bold text-gray-900 text-center mb-2">
          Create Account
        </h2>
        <p className="text-sm text-gray-500 text-center mb-8">
          Sign up to start shopping
        </p>

        {/* Name */}
        <div className="mb-5">
          <input
            type="text"
            placeholder="Enter your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full p-4 rounded-xl border border-gray-300
            focus:outline-none focus:ring-2 focus:ring-[#B76E79]
            transition"
            required
          />
        </div>

        {/* Email */}
        <div className="mb-5">
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full p-4 rounded-xl border border-gray-300
            focus:outline-none focus:ring-2 focus:ring-[#B76E79]
            transition"
            required
          />
        </div>

        {/* Password */}
        <div className="mb-6">
          <input
            type="password"
            placeholder="Create a password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full p-4 rounded-xl border border-gray-300
            focus:outline-none focus:ring-2 focus:ring-[#B76E79]
            transition"
            required
          />
        </div>

        {/* Button */}
        <button
          type="submit"
          className="w-full py-4 rounded-xl font-semibold
          bg-black text-white
          hover:bg-[#B76E79] hover:text-black
          transition duration-300"
        >
          Create Account
        </button>

        {/* Login Redirect */}
        <p className="text-sm text-center text-gray-600 mt-8">
          Already have an account?{" "}
          <span
            onClick={() => navigate("/login")}
            className="text-[#B76E79] font-medium cursor-pointer hover:underline"
          >
            Login
          </span>
        </p>
      </form>

      {/* Toast */}
      <ToastContainer
        position="top-right"
        autoClose={2000}
        theme="light"
      />
    </div>
  );
};

export default Register;
