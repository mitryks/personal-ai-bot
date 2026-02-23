import * as React from "react"
import { useState, useRef, useEffect } from "react"
import { motion } from "framer-motion"
// @ts-ignore – "framer" is available in Framer's runtime environment
import { addPropertyControls, ControlType } from "framer"

// Define the expected prop types for Framer
interface Props {
    apiEndpoint: string
    botName: string
    placeholderText: string
    suggestedPrompts: string[]
}

const defaultSuggestedPrompts = [
    "What are your core skills?",
    "Tell me about your latest project.",
    "Are you available for freelance work?",
]

export default function AIProfileChat(props: Props) {
    const {
        apiEndpoint = "http://localhost:3000/api/chat", // Replace with your production URL once deployed
        botName = "Personal AI",
        placeholderText = "Ask me anything about my experience...",
        suggestedPrompts = defaultSuggestedPrompts,
    } = props

    const [messages, setMessages] = useState<
        Array<{ role: "user" | "bot"; content: string }>
    >([])
    const [inputValue, setInputValue] = useState("")
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const messagesEndRef = useRef<HTMLDivElement>(null)

    // Auto-scroll to bottom of chat
    useEffect(() => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: "smooth" })
        }
    }, [messages, isLoading])

    const handleSend = async (question: string) => {
        if (!question.trim()) return

        const newMessages = [...messages, { role: "user" as const, content: question }]
        setMessages(newMessages)
        setInputValue("")
        setIsLoading(true)
        setError(null)

        try {
            // Build conversation history for the API
            const history = newMessages.map((msg) => ({
                role: msg.role === "bot" ? "assistant" : "user",
                content: msg.content,
            }))

            const response = await fetch(apiEndpoint, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ messages: history }),
            })

            if (!response.ok) {
                throw new Error("Network response was not ok")
            }

            const data = await response.json()

            if (data.error) {
                throw new Error(data.error)
            }

            setMessages((prev) => [
                ...prev,
                { role: "bot", content: data.answer },
            ])
        } catch (err) {
            console.error(err)
            setError(
                "Sorry, I'm having trouble connecting right now. Please try again later."
            )
        } finally {
            setIsLoading(false)
        }
    }

    const onSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        handleSend(inputValue)
    }

    return (
        <div style={containerStyle}>
            {/* Header */}
            <div style={headerStyle}>
                <div style={statusDotStyle} />
                <h3 style={headerTitleStyle}>{botName}</h3>
            </div>

            {/* Chat Area */}
            <div style={chatAreaStyle}>
                {messages.length === 0 && !isLoading && (
                    <div style={emptyStateStyle}>
                        <p style={welcomeTextStyle}>
                            Hello! I am an AI trained on my creator's profile. Ask me about their skills, experience, or projects.
                        </p>
                        <div style={suggestionsContainerStyle}>
                            {suggestedPrompts.map((prompt, index) => (
                                <button
                                    key={index}
                                    style={suggestionButtonStyle}
                                    onClick={() => handleSend(prompt)}
                                >
                                    {prompt}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {messages.map((msg, index) => (
                    <div
                        key={index}
                        style={{
                            ...messageWrapperStyle,
                            justifyContent:
                                msg.role === "user" ? "flex-end" : "flex-start",
                        }}
                    >
                        <div
                            style={{
                                ...messageBubbleStyle,
                                backgroundColor:
                                    msg.role === "user" ? "#007BFF" : "#F1F1F1",
                                color: msg.role === "user" ? "#FFF" : "#333",
                                borderBottomRightRadius:
                                    msg.role === "user" ? "4px" : "18px",
                                borderBottomLeftRadius:
                                    msg.role === "bot" ? "4px" : "18px",
                            }}
                        >
                            {/* Render basic markdown/line breaks if needed */}
                            {msg.content.split("\n").map((line, i) => (
                                <span key={i}>
                                    {line}
                                    <br />
                                </span>
                            ))}
                        </div>
                    </div>
                ))}

                {isLoading && (
                    <div
                        style={{
                            ...messageWrapperStyle,
                            justifyContent: "flex-start",
                        }}
                    >
                        <div
                            style={{
                                ...messageBubbleStyle,
                                backgroundColor: "#F1F1F1",
                                color: "#888",
                                display: "flex",
                                alignItems: "center",
                                gap: "4px",
                            }}
                        >
                            <motion.span
                                animate={{ opacity: [0, 1, 0] }}
                                transition={{ repeat: Infinity, duration: 1.5, delay: 0 }}
                            >•</motion.span>
                            <motion.span
                                animate={{ opacity: [0, 1, 0] }}
                                transition={{ repeat: Infinity, duration: 1.5, delay: 0.2 }}
                            >•</motion.span>
                            <motion.span
                                animate={{ opacity: [0, 1, 0] }}
                                transition={{ repeat: Infinity, duration: 1.5, delay: 0.4 }}
                            >•</motion.span>
                        </div>
                    </div>
                )}

                {error && <div style={errorStyle}>{error}</div>}

                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <form onSubmit={onSubmit} style={inputAreaStyle}>
                <input
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder={placeholderText}
                    style={inputStyle}
                    disabled={isLoading}
                />
                <button
                    type="submit"
                    style={{
                        ...submitButtonStyle,
                        opacity: inputValue.trim() || !isLoading ? 1 : 0.5,
                    }}
                    disabled={!inputValue.trim() || isLoading}
                >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="22" y1="2" x2="11" y2="13"></line>
                        <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                    </svg>
                </button>
            </form>
        </div>
    )
}

// NOTE: Framer PropertyControls can be added here if needed for visual editing in Framer

// --- Styles ---
// These are standard inline styles to ensure it pastes cleanly into Framer Code Components.

const containerStyle: React.CSSProperties = {
    display: "flex",
    flexDirection: "column",
    width: "100%",
    height: "100%",
    maxWidth: "450px", // Reasonable max width for a widget
    maxHeight: "600px",
    backgroundColor: "#ffffff",
    borderRadius: "16px",
    boxShadow: "0 8px 30px rgba(0,0,0,0.08)",
    fontFamily:
        '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    overflow: "hidden",
    border: "1px solid #EAEAEA",
}

const headerStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    padding: "16px 20px",
    borderBottom: "1px solid #EAEAEA",
    backgroundColor: "#FAFAFA",
    gap: "10px",
}

const statusDotStyle: React.CSSProperties = {
    width: "10px",
    height: "10px",
    backgroundColor: "#34C759", // Green iOS color
    borderRadius: "50%",
}

const headerTitleStyle: React.CSSProperties = {
    margin: 0,
    fontSize: "16px",
    fontWeight: 600,
    color: "#111",
}

const chatAreaStyle: React.CSSProperties = {
    flex: 1,
    overflowY: "auto",
    padding: "20px",
    display: "flex",
    flexDirection: "column",
    gap: "16px",
    position: "relative",
}

const emptyStateStyle: React.CSSProperties = {
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    height: "100%",
    textAlign: "center",
}

const welcomeTextStyle: React.CSSProperties = {
    color: "#666",
    fontSize: "14px",
    lineHeight: 1.5,
    marginBottom: "20px",
    maxWidth: "80%",
}

const suggestionsContainerStyle: React.CSSProperties = {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    width: "100%",
}

const suggestionButtonStyle: React.CSSProperties = {
    padding: "10px 16px",
    backgroundColor: "#F8F8F8",
    border: "1px solid #EAEAEA",
    borderRadius: "20px",
    color: "#333",
    fontSize: "13px",
    cursor: "pointer",
    transition: "background-color 0.2s",
    textAlign: "left",
}

const messageWrapperStyle: React.CSSProperties = {
    display: "flex",
    width: "100%",
}

const messageBubbleStyle: React.CSSProperties = {
    padding: "12px 16px",
    borderRadius: "18px",
    maxWidth: "85%",
    fontSize: "14px",
    lineHeight: 1.4,
    wordWrap: "break-word",
}

const inputAreaStyle: React.CSSProperties = {
    display: "flex",
    padding: "16px",
    borderTop: "1px solid #EAEAEA",
    backgroundColor: "#FFF",
    gap: "10px",
}

const inputStyle: React.CSSProperties = {
    flex: 1,
    padding: "12px 16px",
    border: "1px solid #EAEAEA",
    borderRadius: "24px",
    fontSize: "14px",
    outline: "none",
    transition: "border-color 0.2s",
}

const submitButtonStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "44px",
    height: "44px",
    borderRadius: "50%",
    backgroundColor: "#000",
    color: "#FFF",
    border: "none",
    cursor: "pointer",
    transition: "transform 0.1s, opacity 0.2s",
}

const errorStyle: React.CSSProperties = {
    color: "#D8000C",
    backgroundColor: "#FFBABA",
    padding: "10px",
    borderRadius: "8px",
    fontSize: "13px",
    textAlign: "center",
    marginTop: "10px",
}

// --- Framer Property Controls ---
// These allow visual editing of props directly inside the Framer canvas.
addPropertyControls(AIProfileChat, {
    apiEndpoint: {
        type: ControlType.String,
        title: "API Endpoint",
        defaultValue: "http://localhost:3000/api/chat",
    },
    botName: {
        type: ControlType.String,
        title: "Bot Name",
        defaultValue: "Personal AI",
    },
    placeholderText: {
        type: ControlType.String,
        title: "Placeholder Text",
        defaultValue: "Ask me anything about my experience...",
    },
    suggestedPrompts: {
        type: ControlType.Array,
        title: "Suggested Prompts",
        control: { type: ControlType.String },
        defaultValue: [
            "What are your core skills?",
            "Tell me about your latest project.",
            "Are you available for freelance work?",
        ],
    },
})
