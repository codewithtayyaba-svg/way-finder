"use client";

import { useState } from "react";
import "./Ai-Assistant.css";

export default function AIAssistant() {
    const [message, setMessage] = useState("");
    const [messages, setMessages] = useState([]);

    const suggestions = [
        {
            icon: "🏨",
            title: "Find Hotels",
            description: "Explore comfortable accommodations",
            prompt: "Suggest affordable hotels for my trip."
        },
        {
            icon: "🛣️",
            title: "Best Travel Routes",
            description: "Explore routes for your journey",
            prompt: "Help me find the best travel route."
        },
        {
            icon: "💰",
            title: "Trip Budget",
            description: "Estimate your travel expenses",
            prompt: "Help me calculate my trip budget."
        }
    ];

    const questions = [
        "What are the best places to visit in Swat?",
        "Plan a 3-day trip to Hunza.",
        "Suggest affordable hotels in Murree.",
        "What is the estimated budget for Naran?"
    ];

    const handleSend = () => {
        if (!message.trim()) return;

        setMessages([
            ...messages,
            { text: message, sender: "user" }
        ]);

        setMessage("");
    };

    const handleSuggestion = (prompt) => {
        setMessage(prompt);
    };

    return (
        <main className="ai-page">

            {/* Hero Section */}
            <section className="ai-hero">
                <div className="ai-hero-content">

                    <div className="ai-badge">
                        <span className="online-dot"></span>
                        Your Smart Travel Companion
                    </div>

                    <h1>
                        Your Journey,
                        <br />
                        <span>Our Intelligence.</span>
                    </h1>

                    <p>
                        Explore Pakistan, plan your trips and get personalized travel
                        recommendations with your AI travel assistant.
                    </p>

                    <div className="ai-hero-bottom">
                        <div className="ai-avatar">✦</div>
                        <div>
                            <h4>Way Finder AI</h4>
                            <span>Ready to help you explore</span>
                        </div>
                    </div>

                </div>

                <div className="ai-hero-image">
                    <div className="image-overlay-card">
                        <span>✦ Your next adventure starts here</span>
                    </div>
                </div>
            </section>


            {/* Quick Actions */}
            <section className="ai-actions-section">

                <div className="ai-section-heading">
                    <div>
                        <span className="ai-small-heading">EXPLORE WITH AI</span>
                        <h2>How can I help you today?</h2>
                    </div>

                    <p>
                        Choose a service or ask anything about your journey.
                    </p>
                </div>

                <div className="ai-action-grid">

                    {suggestions.map((item, index) => (
                        <button
                            className="ai-action-card"
                            key={index}
                            onClick={() => handleSuggestion(item.prompt)}
                        >
                            <div className="ai-action-icon">
                                {item.icon}
                            </div>

                            <h3>{item.title}</h3>
                            <p>{item.description}</p>

                            <span className="ai-card-arrow">↗</span>
                        </button>
                    ))}

                </div>

            </section>


            {/* Chat Section */}
            <section className="ai-chat-section">

                <div className="ai-chat-header">
                    <div className="ai-chat-profile">
                        <div className="ai-chat-icon">✦</div>
                        <div>
                            <h3>Chat with Way Finder AI</h3>
                            <span>
                                <span className="online-dot"></span>
                                Your personal travel assistant
                            </span>
                        </div>
                    </div>

                    <span className="ai-powered">AI ASSISTANT</span>
                </div>


                <div className="ai-chat-body">

                    {messages.length === 0 ? (

                        <div className="ai-welcome-message">
                            <div className="ai-welcome-icon">✦</div>

                            <h3>Hello, Traveler! 👋</h3>

                            <p>
                                I&apos;m here to make your travel planning easier.
                                Tell me where you want to go, and let&apos;s
                                plan something amazing!
                            </p>

                            <h4>Try asking me:</h4>

                            <div className="ai-question-list">
                                {questions.map((question, index) => (
                                    <button
                                        key={index}
                                        onClick={() => handleSuggestion(question)}
                                    >
                                        {question}
                                        <span>↗</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                    ) : (

                        <div className="ai-messages">
                            {messages.map((item, index) => (
                                <div
                                    key={index}
                                    className={`ai-message ${item.sender}`}
                                >
                                    {item.text}
                                </div>
                            ))}
                        </div>

                    )}

                </div>


                <div className="ai-chat-input-area">

                    <div className="ai-input-wrapper">
                        <input
                            type="text"
                            placeholder="Ask anything about your next trip..."
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") handleSend();
                            }}
                        />

                        <button
                            className="ai-send-button"
                            onClick={handleSend}
                            aria-label="Send message"
                        >
                            ➤
                        </button>
                    </div>

                    <p>
                        Way Finder AI can help with hotels, routes,
                        routes and travel planning.
                    </p>

                </div>

            </section>

            <footer className="ai-footer">
                <p>Made for explorers, powered by Way Finder ✦</p>
            </footer>

        </main>
    );
}