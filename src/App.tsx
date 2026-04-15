import { Authenticated, Unauthenticated, useMutation } from "convex/react";
import { api } from "../convex/_generated/api";
import { SignInForm } from "./SignInForm";
import { Toaster } from "sonner";
import { useEffect } from "react";
import Dashboard from "./Dashboard";

export default function App() {
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <Authenticated>
        <AuthenticatedApp />
      </Authenticated>
      <Unauthenticated>
        <LandingPage />
      </Unauthenticated>
      <Toaster theme="dark" />
    </div>
  );
}

function AuthenticatedApp() {
  const seedDemoData = useMutation(api.plates.seedDemoData);
  useEffect(() => {
    seedDemoData();
  }, []);

  return <Dashboard />;
}

function LandingPage() {
  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center gap-3">
        <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
          <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
        </div>
        <span className="text-xl font-bold text-white">ANPR<span className="text-blue-400">Vision</span></span>
      </header>

      <main className="flex-1 flex items-center justify-center px-4">
        <div className="max-w-4xl w-full text-center">
          <div className="inline-flex items-center gap-2 bg-blue-500/10 border border-blue-500/30 rounded-full px-4 py-1.5 text-blue-400 text-sm font-medium mb-6">
            <span className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></span>
            AI-Powered Number Plate Recognition
          </div>
          <h1 className="text-5xl md:text-6xl font-bold text-white mb-6 leading-tight">
            Intelligent Vehicle<br />
            <span className="text-blue-400">Identification Platform</span>
          </h1>
          <p className="text-xl text-gray-400 mb-10 max-w-2xl mx-auto">
            Real-time ANPR system for law enforcement, smart cities, and security services.
            Detect, recognize, and track vehicles with AI precision.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12 text-left">
            {[
              { icon: "🎯", title: "99.2% Accuracy", desc: "AI-enhanced OCR with multi-angle correction" },
              { icon: "⚡", title: "Real-time Processing", desc: "Sub-200ms plate detection and recognition" },
              { icon: "🔒", title: "Secure & Scalable", desc: "Enterprise-grade security with cloud infrastructure" },
            ].map((f) => (
              <div key={f.title} className="bg-gray-900 border border-gray-800 rounded-xl p-5">
                <div className="text-2xl mb-2">{f.icon}</div>
                <div className="font-semibold text-white mb-1">{f.title}</div>
                <div className="text-sm text-gray-400">{f.desc}</div>
              </div>
            ))}
          </div>

          <div className="max-w-sm mx-auto">
            <SignInForm />
          </div>
        </div>
      </main>
    </div>
  );
}
