/* eslint-disable no-unused-vars */
import React, { useState, useRef, useEffect } from "react";
import Webcam from "react-webcam";
import { v4 as uuid } from "uuid";
import "../styles/MockInterview.css";
import hrQuestions from "./data/hr.json";
import technicalQuestions from "./data/technical.json";

const interviewers = [
  { id: "Arjun", name: "Arjun", img: "/placeholders/Arjun.webp" },
  { id: "Priya", name: "Priya", img: "/placeholders/Priya.webp" },
  { id: "Meera", name: "Meera", img: "/placeholders/Meera.webp" },
];

const technicalDomains = [
  "Machine Learning",
  "Data Science",
  "DSA",
  "AI",
  "Core CS",
  "Microcontrollers",
  "Digital Systems",
];

export default function MockInterviewSession() {
  const [step, setStep] = useState(1);
  const [selectedType, setSelectedType] = useState("");
  const [selectedDomain, setSelectedDomain] = useState("");
  const [selectedInterviewer, setSelectedInterviewer] = useState(interviewers[0]);
  const [question, setQuestion] = useState("");
  const [transcript, setTranscript] = useState("");
  const [feedback, setFeedback] = useState("");
  const [score, setScore] = useState(null);
  const [recording, setRecording] = useState(false);
  const [recordedChunks, setRecordedChunks] = useState([]);
  const [seconds, setSeconds] = useState(120);
  const [status, setStatus] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const webcamRef = useRef(null);
  const mediaRecorderRef = useRef(null);

  // No FFmpeg loading - we'll use WebM files directly
  useEffect(() => {
    console.log("🔧 Using WebM fallback mode - no FFmpeg required");
  }, []);

  // === Pick Random Question ===
  const getQuestion = (type, domain = "") => {
    if (type === "HR") {
      const random = hrQuestions[Math.floor(Math.random() * hrQuestions.length)];
      setQuestion(random);
      speakQuestion(random);
    } else if (type === "Technical" && domain) {
      const domainSet = technicalQuestions[domain] || [];
      const random = domainSet[Math.floor(Math.random() * domainSet.length)];
      setQuestion(random);
      speakQuestion(random);
    }
  };

  // === Speak Question Out Loud ===
  const speakQuestion = (text) => {
    if (!text) return;
    const synth = window.speechSynthesis;
    
    synth.cancel();
    
    const utter = new SpeechSynthesisUtterance(text);
    utter.pitch = 1;
    utter.rate = 0.9;
    utter.volume = 0.8;
    
    const voices = synth.getVoices();
    const preferredVoice = voices.find(v => 
      v?.name?.includes("Google") || 
      v?.name?.includes("Samantha") || 
      v?.lang?.includes("en-US")
    );
    
    if (preferredVoice) {
      utter.voice = preferredVoice;
    }
    
    synth.speak(utter);
  };

  // === Recording Logic ===
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: 1280,
          height: 720,
          facingMode: "user"
        },
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 44100,
          channelCount: 1
        }
      });

      if (webcamRef.current) {
        webcamRef.current.srcObject = stream;
      }

      const recorder = new MediaRecorder(stream, { 
        mimeType: 'video/webm;codecs=vp9,opus'
      });
      
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          setRecordedChunks((prev) => [...prev, e.data]);
        }
      };

      recorder.onstop = () => {
        if (stream) {
          stream.getTracks().forEach(track => track.stop());
        }
      };
      
      recorder.start(1000);
      mediaRecorderRef.current = recorder;
      setRecording(true);
      setRecordedChunks([]);
      
    } catch (error) {
      console.error("Error starting recording:", error);
      alert("Could not access camera/microphone. Please check permissions.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
      
      if (webcamRef.current && webcamRef.current.srcObject) {
        webcamRef.current.srcObject.getTracks().forEach(track => track.stop());
        webcamRef.current.srcObject = null;
      }
    }
    setRecording(false);
  };

  // Timer effect
  useEffect(() => {
    if (!recording) return;
    const timer = setInterval(() => {
      setSeconds((s) => {
        if (s <= 1) {
          stopRecording();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [recording]);

  // === Process Recording - No FFmpeg needed ===
  const processRecording = async () => {
    if (!recordedChunks.length) {
      alert("No recording found. Please record your answer first.");
      return;
    }
    
    setSubmitting(true);
    setStatus("Processing audio…");

    try {
      const webmBlob = new Blob(recordedChunks, { type: "video/webm" });
      
      if (webmBlob.size === 0) {
        throw new Error("Video file is empty.");
      }

      console.log("🎬 Using WebM file directly (no conversion needed)...");
      setStatus("Preparing audio for transcription…");

      // Use WebM file directly
      const audioFile = new File([webmBlob], `recording-${uuid()}.webm`, { type: "video/webm" });

      // === Transcription ===
      console.log("🗣️ Sending to transcription API...");
      setStatus("Transcribing audio…");
      
      const formData = new FormData();
      formData.append("file", audioFile);

      // ✅ CHANGED: Port 3000 to 5000
      const transRes = await fetch("http://localhost:5000/api/transcribe", {
        method: "POST",
        body: formData,
      });
      
      if (!transRes.ok) {
        const errorText = await transRes.text().catch(() => 'Unknown error');
        throw new Error(`Transcription API error: ${transRes.status} - ${errorText}`);
      }
      
      const transData = await transRes.json();
      const txt = transData?.transcript || "";
      setTranscript(txt);
      
      if (!txt.trim()) {
        throw new Error("No speech detected in the recording. Please try speaking more clearly.");
      }

      console.log("✅ Transcription received:", txt);
      setStatus("Getting AI feedback…");

      // === Gemini Feedback ===
      console.log("🤖 Getting AI feedback...");
      
      // ✅ CHANGED: Port 3000 to 5000
      const feedbackRes = await fetch("http://localhost:5000/api/gemini", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: `Evaluate this interview answer and provide constructive feedback.\n\nQuestion: ${question}\nAnswer: ${txt}\n\nPlease provide:\n1. A score out of 10\n2. 3 specific improvement tips\n3. Positive feedback on what was done well\n4. Areas for development\n\nFormat your response clearly.`,
        }),
      });
      
      if (!feedbackRes.ok) {
        throw new Error(`Feedback API error: ${feedbackRes.status}`);
      }
      
      const feedbackData = await feedbackRes.json();
      const fb = feedbackData?.text || "No feedback available at the moment.";
      setFeedback(fb);
      
      // Extract score from feedback
      const scoreMatch = fb?.match(/(\d{1,2})\s*\/\s*10/) || fb?.match(/(\d{1,2})\s*out of\s*10/) || fb?.match(/score[\s:]*(\d{1,2})/i);
      setScore(scoreMatch ? Math.min(10, parseInt(scoreMatch[1])) : null);

      setSubmitting(false);
      setDone(true);
      setStatus("Done!");
      
      console.log("✅ Analysis complete!");
      
    } catch (error) {
      console.error("❌ Processing Error:", error);
      const errorMsg = error?.message || "Unknown error occurred during processing";
      alert(`⚠️ ${errorMsg}`);
      setStatus("Error in processing");
      setSubmitting(false);
    }
  };

  const restart = () => {
    setRecordedChunks([]);
    setTranscript("");
    setFeedback("");
    setScore(null);
    setDone(false);
    setSeconds(120);
    setRecording(false);
    if (selectedType === "HR") {
      getQuestion("HR");
    } else if (selectedType === "Technical") {
      getQuestion("Technical", selectedDomain);
    }
  };

  // === UI ===
  return (
    <div className="liftoff-wrapper">
      {/* Info banner about WebM fallback */}
      <div style={{
        padding: '12px',
        margin: '10px 20px',
        background: '#e3f2fd',
        border: '1px solid #90caf9',
        borderRadius: '8px',
        textAlign: 'center',
        fontSize: '0.9rem'
      }}>
        <div style={{ fontWeight: 'bold', color: '#1565c0' }}>🎯 Ready for Interview</div>
        <div style={{ fontSize: '0.8rem', marginTop: '4px', color: '#1976d2' }}>
          Audio processing optimized for your browser - no additional setup required
        </div>
      </div>

      {/* STEP 1: Choose Interview Type */}
      {step === 1 && (
        <div className="interview-section">
          <h1 className="liftoff-title">
            Choose your <span className="highlight">Interview Type</span>
          </h1>
          <div className="liftoff-description">
            <div className="feature-card" onClick={() => { setSelectedType("HR"); getQuestion("HR"); setStep(3); }}>
              💬 <h2>HR Interview</h2>
              <p>Practice behavioral and situational questions.</p>
            </div>
            <div className="feature-card" onClick={() => setStep(2)}>
              ⚙️ <h2>Technical Interview</h2>
              <p>Choose your technical domain and test knowledge.</p>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: Technical Domain */}
      {step === 2 && (
        <div className="interview-section">
          <h1 className="liftoff-title">Choose your <span className="highlight">Domain</span></h1>
          <div className="liftoff-description">
            {technicalDomains.map((d) => (
              <div
                key={d}
                className="feature-card"
                onClick={() => {
                  setSelectedType("Technical");
                  setSelectedDomain(d);
                  getQuestion("Technical", d);
                  setStep(3);
                }}
              >
                {d}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* STEP 3: Interview Page */}
      {step === 3 && (
        <div className="interview-section">
          <h2 className="liftoff-title">Question</h2>
          <div className="feature-card" style={{ width: "80%", margin: "0 auto", fontSize: "1.1rem" }}>
            {question || "Loading question..."}
          </div>
          <p style={{ marginTop: "1rem", opacity: 0.8 }}>Asked by {selectedInterviewer?.name || "Interviewer"}</p>

          <div className="webcam-frame" style={{ marginTop: "2rem" }}>
            <Webcam 
              ref={webcamRef} 
              mirrored 
              audio={false}
              muted={true}
              className="webcam"
              videoConstraints={{
                width: 1280,
                height: 720,
                facingMode: "user"
              }}
            />
          </div>

          <div className="interview-controls visible">
            {!recording && recordedChunks.length === 0 && (
              <button 
                onClick={startRecording} 
                className="lux-btn start-btn"
              >
                🎥 Start Recording (2 mins)
              </button>
            )}
            {recording && (
              <button onClick={stopRecording} className="lux-btn stop-btn">
                ⏹ Stop Recording ({seconds}s)
              </button>
            )}
            {!recording && recordedChunks.length > 0 && !done && (
              <button 
                onClick={processRecording} 
                className="lux-btn process-btn" 
                disabled={submitting}
              >
                {submitting ? `${status}...` : "🧠 Analyze Answer"}
              </button>
            )}
            {done && (
              <button onClick={restart} className="lux-btn restart-btn">
                🔁 Next Question
              </button>
            )}
          </div>

          {recording && (
            <div style={{ 
              marginTop: '1rem', 
              padding: '0.5rem', 
              backgroundColor: '#fff3cd', 
              border: '1px solid #ffeaa7',
              borderRadius: '4px',
              color: '#856404',
              textAlign: 'center'
            }}>
              💡 <strong>Tip:</strong> Using headphones will prevent audio echo
            </div>
          )}

          {submitting && (
            <div style={{ 
              marginTop: '1rem', 
              padding: '1rem', 
              backgroundColor: '#e8f5e8', 
              border: '1px solid #4caf50',
              borderRadius: '8px',
              color: '#2e7d32',
              textAlign: 'center'
            }}>
              ⏳ {status} This may take a few moments...
            </div>
          )}

          {done && (
            <div style={{ width: "90%", margin: "2rem auto", textAlign: "left" }}>
              {score !== null && (
                <div className="score-box" style={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  padding: '1rem',
                  borderRadius: '8px',
                  textAlign: 'center',
                  marginBottom: '1.5rem',
                  fontSize: '1.2rem',
                  fontWeight: 'bold'
                }}>
                  ⭐ Your Score: {score}/10
                </div>
              )}
              
              <div className="transcript-box" style={{
                background: '#f8f9fa',
                padding: '1.5rem',
                borderRadius: '8px',
                marginBottom: '1.5rem',
                border: '1px solid #e9ecef'
              }}>
                <h3 style={{ color: '#495057', marginBottom: '1rem' }}>📝 Your Answer Transcript</h3>
                <p style={{ 
                  background: 'white', 
                  padding: '1rem', 
                  borderRadius: '4px',
                  border: '1px solid #dee2e6',
                  lineHeight: '1.5'
                }}>
                  {transcript || "No transcript available"}
                </p>
              </div>
              
              <div className="feedback-box" style={{
                background: '#fff3e0',
                padding: '1.5rem',
                borderRadius: '8px',
                border: '1px solid #ffcc80'
              }}>
                <h3 style={{ color: '#e65100', marginBottom: '1rem' }}>💡 AI Feedback & Suggestions</h3>
                <p style={{ 
                  whiteSpace: 'pre-wrap',
                  lineHeight: '1.6',
                  background: 'white',
                  padding: '1rem',
                  borderRadius: '4px',
                  border: '1px solid #ffcc80'
                }}>
                  {feedback || "No feedback available"}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}