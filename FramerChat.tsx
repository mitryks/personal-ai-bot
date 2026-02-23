// @ts-nocheck – This file runs inside Framer's environment, not locally.
// All types (React, framer-motion, framer) are provided by Framer's runtime.
import * as React from "react"
import { useState, useRef, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
// @ts-ignore – "framer" is available in Framer's runtime environment
import { addPropertyControls, ControlType } from "framer"

interface Props {
    apiEndpoint: string
    botName: string
    botRole: string
    placeholderText: string
    suggestedPrompts: string[]
    avatarInitials: string
}

const defaultSuggestedPrompts = [
    "What are your core skills?",
    "Tell me about your latest project.",
    "Are you available for freelance work?",
]

// ── Avatar ───────────────────────────────────────────────────────────────────

function Avatar({ initials, size = 32 }: { initials: string; size?: number }) {
    return (
        <div
            style={{
                width: size,
                height: size,
                borderRadius: "50%",
                backgroundColor: "#C4A882",
                color: "#FAF7F4",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: size * 0.38,
                fontWeight: 600,
                letterSpacing: "-0.02em",
                flexShrink: 0,
                userSelect: "none",
            }}
        >
            {initials}
        </div>
    )
}

// ── Typing indicator ─────────────────────────────────────────────────────────

function TypingDots() {
    return (
        <div style={{ display: "flex", alignItems: "center", gap: 4, padding: "4px 0" }}>
            {[0, 0.18, 0.36].map((delay, i) => (
                <motion.div
                    key={i}
                    style={{
                        width: 7,
                        height: 7,
                        borderRadius: "50%",
                        backgroundColor: "#A09A93",
                    }}
                    animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }}
                    transition={{ repeat: Infinity, duration: 1.1, delay, ease: "easeInOut" }}
                />
            ))}
        </div>
    )
}

// ── Main component ───────────────────────────────────────────────────────────

export default function AIProfileChat(props: Props) {
    const {
        apiEndpoint = "https://web-production-9f12f9.up.railway.app/api/chat",
        botName = "Alexandr Mytryk",
        botRole = "Product Designer",
        placeholderText = "Ask me anything...",
        suggestedPrompts = defaultSuggestedPrompts,
        avatarInitials = "AM",
    } = props

    const [messages, setMessages] = useState<
        Array<{ role: "user" | "bot"; content: string }>
    >([])
    const [inputValue, setInputValue] = useState("")
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [inputFocused, setInputFocused] = useState(false)
    const messagesEndRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
    }, [messages, isLoading])

    const handleSend = async (question: string) => {
        if (!question.trim()) return

        const newMessages = [...messages, { role: "user" as const, content: question }]
        setMessages(newMessages)
        setInputValue("")
        setIsLoading(true)
        setError(null)

        try {
            const history = newMessages.map((msg) => ({
                role: msg.role === "bot" ? "assistant" : "user",
                content: msg.content,
            }))

            const response = await fetch(apiEndpoint, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ messages: history }),
            })

            if (!response.ok) throw new Error("Network response was not ok")

            const data = await response.json()
            if (data.error) throw new Error(data.error)

            setMessages((prev) => [...prev, { role: "bot", content: data.answer }])
        } catch (err) {
            console.error(err)
            setError("Connection issue. Please try again.")
        } finally {
            setIsLoading(false)
        }
    }

    const onSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        handleSend(inputValue)
    }

    const isEmpty = messages.length === 0 && !isLoading

    return (
        <div style={containerStyle}>
            {/* Header */}
            <div style={headerStyle}>
                <Avatar initials={avatarInitials} size={38} />
                <div>
                    <div style={headerNameStyle}>{botName}</div>
                    <div style={headerRoleStyle}>{botRole}</div>
                </div>
                <div style={onlinePillStyle}>
                    <div style={onlineDotStyle} />
                    <span>Online</span>
                </div>
            </div>

            {/* Chat area */}
            <div style={chatAreaStyle}>
                <AnimatePresence>
                    {isEmpty && (
                        <motion.div
                            style={emptyStateStyle}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.3 }}
                        >
                            {/* Profile card */}
                            <div style={profileCardStyle}>
                                <Avatar initials={avatarInitials} size={56} />
                                <div style={profileCardNameStyle}>{botName}</div>
                                <div style={profileCardRoleStyle}>{botRole}</div>
                                <p style={profileCardBioStyle}>
                                    Ask me anything about my background, work, skills, or projects.
                                </p>
                            </div>

                            {/* Suggested prompts */}
                            <div style={promptsWrapStyle}>
                                {suggestedPrompts.map((prompt, i) => (
                                    <motion.button
                                        key={i}
                                        style={promptButtonStyle}
                                        onClick={() => handleSend(prompt)}
                                        whileHover={{ backgroundColor: "#EDE8E2", scale: 1.01 }}
                                        whileTap={{ scale: 0.98 }}
                                        transition={{ duration: 0.12 }}
                                    >
                                        <span style={promptArrowStyle}>↗</span>
                                        {prompt}
                                    </motion.button>
                                ))}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Messages */}
                <AnimatePresence initial={false}>
                    {messages.map((msg, index) => (
                        <motion.div
                            key={index}
                            style={{
                                ...messageRowStyle,
                                flexDirection: msg.role === "user" ? "row-reverse" : "row",
                            }}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.25, ease: "easeOut" }}
                        >
                            {msg.role === "bot" && (
                                <div style={{ alignSelf: "flex-end", marginBottom: 2 }}>
                                    <Avatar initials={avatarInitials} size={28} />
                                </div>
                            )}
                            <div
                                style={
                                    msg.role === "user"
                                        ? userBubbleStyle
                                        : botBubbleStyle
                                }
                            >
                                {msg.content.split("\n").map((line, i, arr) => (
                                    <React.Fragment key={i}>
                                        {line}
                                        {i < arr.length - 1 && <br />}
                                    </React.Fragment>
                                ))}
                            </div>
                        </motion.div>
                    ))}
                </AnimatePresence>

                {/* Loading indicator */}
                <AnimatePresence>
                    {isLoading && (
                        <motion.div
                            style={messageRowStyle}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                        >
                            <div style={{ alignSelf: "flex-end", marginBottom: 2 }}>
                                <Avatar initials={avatarInitials} size={28} />
                            </div>
                            <div style={botBubbleStyle}>
                                <TypingDots />
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Error */}
                {error && (
                    <motion.div
                        style={errorStyle}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                    >
                        {error}
                    </motion.div>
                )}

                <div ref={messagesEndRef} />
            </div>

            {/* Input bar */}
            <form onSubmit={onSubmit} style={inputBarStyle}>
                <div
                    style={{
                        ...inputWrapStyle,
                        boxShadow: inputFocused
                            ? "0 0 0 2px rgba(33,32,28,0.18)"
                            : "0 0 0 1px rgba(33,32,28,0.12)",
                    }}
                >
                    <input
                        type="text"
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        onFocus={() => setInputFocused(true)}
                        onBlur={() => setInputFocused(false)}
                        placeholder={placeholderText}
                        style={inputStyle}
                        disabled={isLoading}
                    />
                    <button
                        type="submit"
                        style={{
                            ...sendButtonStyle,
                            backgroundColor: inputValue.trim() ? "#21201C" : "#C4C0BB",
                            cursor: inputValue.trim() ? "pointer" : "default",
                        }}
                        disabled={!inputValue.trim() || isLoading}
                    >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="12" y1="19" x2="12" y2="5" />
                            <polyline points="5 12 12 5 19 12" />
                        </svg>
                    </button>
                </div>
            </form>
        </div>
    )
}

// ── Styles ───────────────────────────────────────────────────────────────────

const CREAM = "#F6F2EE"
const DARK  = "#21201C"
const MID   = "#63635E"
const SAND  = "#E8E2DA"

const containerStyle: React.CSSProperties = {
    display: "flex",
    flexDirection: "column",
    width: "100%",
    height: "100%",
    maxWidth: "460px",
    maxHeight: "640px",
    backgroundColor: CREAM,
    borderRadius: "20px",
    fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif',
    overflow: "hidden",
    WebkitFontSmoothing: "antialiased",
    boxShadow: "0 24px 60px rgba(33,32,28,0.12), 0 4px 16px rgba(33,32,28,0.06)",
}

const headerStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    padding: "16px 20px",
    gap: "12px",
    borderBottom: `1px solid ${SAND}`,
    backgroundColor: "rgba(246,242,238,0.9)",
    backdropFilter: "blur(12px)",
}

const headerNameStyle: React.CSSProperties = {
    fontSize: "15px",
    fontWeight: 600,
    color: DARK,
    lineHeight: 1.2,
    letterSpacing: "-0.01em",
}

const headerRoleStyle: React.CSSProperties = {
    fontSize: "12px",
    color: MID,
    marginTop: "1px",
    letterSpacing: "0.01em",
}

const onlinePillStyle: React.CSSProperties = {
    marginLeft: "auto",
    display: "flex",
    alignItems: "center",
    gap: "5px",
    backgroundColor: "rgba(52,199,89,0.1)",
    color: "#1A8F3A",
    fontSize: "11px",
    fontWeight: 500,
    padding: "4px 10px",
    borderRadius: "20px",
    letterSpacing: "0.01em",
}

const onlineDotStyle: React.CSSProperties = {
    width: "6px",
    height: "6px",
    backgroundColor: "#34C759",
    borderRadius: "50%",
}

const chatAreaStyle: React.CSSProperties = {
    flex: 1,
    overflowY: "auto",
    padding: "20px 20px 8px",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
}

const emptyStateStyle: React.CSSProperties = {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    flex: 1,
    paddingTop: "8px",
}

const profileCardStyle: React.CSSProperties = {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    textAlign: "center",
    padding: "24px 16px 20px",
    gap: "8px",
}

const profileCardNameStyle: React.CSSProperties = {
    fontSize: "18px",
    fontWeight: 700,
    color: DARK,
    letterSpacing: "-0.02em",
    marginTop: "4px",
}

const profileCardRoleStyle: React.CSSProperties = {
    fontSize: "13px",
    color: MID,
    letterSpacing: "0.01em",
}

const profileCardBioStyle: React.CSSProperties = {
    fontSize: "13px",
    color: MID,
    lineHeight: 1.55,
    maxWidth: "280px",
    margin: "6px 0 0",
}

const promptsWrapStyle: React.CSSProperties = {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    width: "100%",
    marginTop: "4px",
}

const promptButtonStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "12px 16px",
    backgroundColor: "rgba(255,255,255,0.7)",
    border: `1px solid ${SAND}`,
    borderRadius: "12px",
    color: DARK,
    fontSize: "13px",
    cursor: "pointer",
    textAlign: "left",
    fontFamily: "inherit",
    letterSpacing: "-0.01em",
    lineHeight: 1.4,
    transition: "background-color 0.15s",
}

const promptArrowStyle: React.CSSProperties = {
    color: MID,
    fontSize: "14px",
    flexShrink: 0,
}

const messageRowStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "flex-end",
    gap: "8px",
}

const userBubbleStyle: React.CSSProperties = {
    backgroundColor: DARK,
    color: "#F8F5F1",
    padding: "10px 15px",
    borderRadius: "18px 18px 4px 18px",
    fontSize: "14px",
    lineHeight: 1.5,
    maxWidth: "78%",
    wordBreak: "break-word",
    letterSpacing: "-0.01em",
}

const botBubbleStyle: React.CSSProperties = {
    backgroundColor: "rgba(255,255,255,0.75)",
    color: DARK,
    padding: "10px 15px",
    borderRadius: "18px 18px 18px 4px",
    fontSize: "14px",
    lineHeight: 1.55,
    maxWidth: "78%",
    wordBreak: "break-word",
    letterSpacing: "-0.01em",
    border: `1px solid ${SAND}`,
}

const inputBarStyle: React.CSSProperties = {
    padding: "12px 16px 16px",
    backgroundColor: CREAM,
    borderTop: `1px solid ${SAND}`,
}

const inputWrapStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: "14px",
    padding: "6px 6px 6px 16px",
    gap: "8px",
    transition: "box-shadow 0.15s",
}

const inputStyle: React.CSSProperties = {
    flex: 1,
    border: "none",
    outline: "none",
    backgroundColor: "transparent",
    fontSize: "14px",
    color: DARK,
    fontFamily: "inherit",
    letterSpacing: "-0.01em",
    minWidth: 0,
    padding: "6px 0",
}

const sendButtonStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "36px",
    height: "36px",
    borderRadius: "10px",
    border: "none",
    color: "#FAF7F4",
    flexShrink: 0,
    transition: "background-color 0.15s",
}

const errorStyle: React.CSSProperties = {
    color: "#8B2020",
    backgroundColor: "rgba(220,80,80,0.08)",
    border: "1px solid rgba(220,80,80,0.15)",
    padding: "10px 14px",
    borderRadius: "10px",
    fontSize: "13px",
    textAlign: "center",
}

// ── Framer Property Controls ─────────────────────────────────────────────────

addPropertyControls(AIProfileChat, {
    apiEndpoint: {
        type: ControlType.String,
        title: "API Endpoint",
        defaultValue: "https://web-production-9f12f9.up.railway.app/api/chat",
    },
    botName: {
        type: ControlType.String,
        title: "Name",
        defaultValue: "Alexandr Mytryk",
    },
    botRole: {
        type: ControlType.String,
        title: "Role",
        defaultValue: "Product Designer",
    },
    avatarInitials: {
        type: ControlType.String,
        title: "Initials",
        defaultValue: "AM",
    },
    placeholderText: {
        type: ControlType.String,
        title: "Placeholder",
        defaultValue: "Ask me anything...",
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
