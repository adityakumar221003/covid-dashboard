import React from "react";
import { Link } from "react-router-dom";

const NotFound = () => {
  return (
    <div className="relative min-h-screen overflow-hidden bg-gray-100 text-gray-900 flex items-center justify-center px-6">
      {/* Animated background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Glow */}
        <div className="absolute left-1/2 top-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/5 blur-3xl animate-pulse" />

        {/* Grid */}
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)",
            backgroundSize: "60px 60px",
          }}
        />

        {/* Floating circles */}
        <div className="absolute left-[15%] top-[20%] h-2 w-2 rounded-full bg-white/30 animate-ping" />
        <div className="absolute right-[20%] top-[30%] h-1.5 w-1.5 rounded-full bg-white/40 animate-pulse" />
        <div className="absolute bottom-[25%] left-[25%] h-1.5 w-1.5 rounded-full bg-white/20 animate-ping" />
        <div className="absolute bottom-[20%] right-[15%] h-2 w-2 rounded-full bg-white/30 animate-pulse" />
      </div>

      {/* Main content */}
      <main className="relative z-10 w-full max-w-3xl text-center">
        {/* Small badge */}
  

        {/* 404 */}
        <div className="relative select-none">
          <h1
            className="
              text-[clamp(8rem,25vw,18rem)]
              font-black
              leading-none
              tracking-[-0.08em]
              text-gray-900
              drop-shadow-[0_0_40px_rgba(255,255,255,0.08)]
            "
          >
            404
          </h1>

          {/* Decorative line */}
          <div className="absolute left-1/2 top-1/2 h-px w-0 -translate-x-1/2 bg-white/40 animate-[expand_1.2s_ease-out_forwards]" />
        </div>

        {/* Text */}
        <div className="mx-auto -mt-4 max-w-xl">
          <h2 className="text-2xl font-semibold tracking-tight text-gray-600 sm:text-3xl">
            Looks like you took a wrong turn.
          </h2>

          <p className="mt-4 text-base leading-7 text-gray-400 sm:text-lg">
            The page you're looking for doesn't exist, was moved, or may have
            been removed.
          </p>
        </div>

        {/* Actions */}
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            to="/"
            className="
              group
              inline-flex
              items-center
              justify-center
              gap-2
              rounded-lg
              bg-white
              px-6
              py-3
              text-sm
              font-semibold
              text-gray-800
              shadow-lg
              shadow-black/20
              transition-all
              duration-300
              hover:-translate-y-0.5
              hover:bg-gray-100
              hover:shadow-xl
            "
          >
            <svg
              className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-1"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 12l9-9 9 9M5 10v10a1 1 0 001 1h4m8-11v10a1 1 0 01-1 1h-4"
              />
            </svg>

            Back to Dashboard
          </Link>

          <button
            onClick={() => window.history.back()}
            className="
              inline-flex
              items-center
              justify-center
              rounded-lg
              border
              border-gray
              bg-gray-200
              px-6
              py-3
              text-sm
              font-medium
              text-gray-700
              backdrop-blur-sm
              transition-all
              duration-300
              hover:-translate-y-0.5
              hover:border-gray/20
              hover:bg-gray-100
              hover:text-gray-900
            "
          >
            Go Back
          </button>
        </div>

      </main>

      {/* Custom animation */}
      <style>{`
        @keyframes expand {
          0% {
            width: 0;
            opacity: 0;
          }
          50% {
            opacity: 1;
          }
          100% {
            width: 65%;
            opacity: 0;
          }
        }
      `}</style>
    </div>
  );
};

export default NotFound;