import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../App.css"; // using App.css for all styles

function Home() {
  const navigate = useNavigate();

  const messages = [
    "⚡ One-Click Job Apply",
    "🤖 AI-Powered Interview Prep",
    "💻 Coding Platform",
    "📊 Personalized Dashboard"
  ];

  const [index, setIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setIndex((prevIndex) => (prevIndex + 1) % messages.length);
    }, 2500);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="home-wrapper">
      {/* Navbar */}
      <nav className="navbar">
        <div className="logo">🚀 Nipun AI</div>
        <div className="nav-links">
          <button onClick={() => navigate("/login")} className="nav-button">
            Login
          </button>
          <button onClick={() => navigate("/signup")} className="nav-button">
            Signup
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="hero">
        <div className="animated-text-container">
          <span key={index} className="animated-text">
            {messages[index]}
          </span>
        </div>

        <h1>Your trusted AI setu from learning to earning</h1>
        <p>Transforming grasping skills to grabbing jobs</p>

        <div className="button-group">
          <button onClick={() => navigate("/signup")}>Get Started</button>
          <button onClick={() => navigate("/login")}>Login</button>
        </div>

        <div className="footer-message">
          Made with 💡 for every learner with a dream
        </div>
      </div>

      {/* 🌟 Explore Features Section */}
      <div className="feature-section">
        <h2 className="feature-heading">Explore Features 🚀</h2>
        <div className="feature-grid">
          <div
            className="feature-card"
            onClick={() => navigate("/mock-interview")}
          >
            <h3>🤖 AI Mock Interviews</h3>
            <p>
              Practice with AI-powered feedback to improve your interview
              skills and confidence.
            </p>
          </div>

          <div className="feature-card" onClick={() => navigate("/coding")}>
            <h3>💻 Coding Practice</h3>
            <p>
              Solve coding problems and get instant feedback to strengthen your
              logic.
            </p>
          </div>

          <div className="feature-card" onClick={() => navigate("/dashboard")}>
            <h3>📊 Personalized Dashboard</h3>
            <p>
              Track your interview progress, coding stats, and learning journey
              all in one place.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Home;
