// @ts-nocheck – Runs inside Framer's environment. All types provided by Framer's runtime.
import * as React from "react"
import { useState, useRef, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { addPropertyControls, ControlType } from "framer"

interface Props {
    apiEndpoint: string
    botName: string
    botRole: string
    placeholderText: string
    suggestedPrompts: string[]
    avatarInitials: string
    avatarColor: string
}

const defaultPrompts = [
    "What are you currently working on?",
    "What's your tech stack?",
    "Are you open to freelance work?",
]

// Exact box-shadow from Delphi source
const PILL_SHADOW = [
    "0 12px 12px 0 rgba(0,0,0,0.09)",
    "0 17.2px 17.2px -8.6px rgba(0,0,0,0.03)",
    "0 8.6px 8.6px -4.3px rgba(0,0,0,0.03)",
    "0 4.3px 4.3px -2.15px rgba(0,0,0,0.03)",
    "0 1.075px 1.075px -0.538px rgba(0,0,0,0.03)",
    "0 -2.15px 2.15px 0 rgba(255,255,255,1) inset",
    "0 2.15px 2.15px 0 rgba(255,255,255,1) inset",
].join(", ")

// ── Typing dots ───────────────────────────────────────────────────────────────

function TypingDots({ color }: { color: string }) {
    return (
        <div style={{ display: "flex", gap: 5, alignItems: "center", padding: "2px 0" }}>
            {[0, 0.15, 0.3].map((delay, i) => (
                <motion.div
                    key={i}
                    style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: color }}
                    animate={{ opacity: [0.25, 1, 0.25], y: [0, -4, 0] }}
                    transition={{ repeat: Infinity, duration: 1.0, delay, ease: "easeInOut" }}
                />
            ))}
        </div>
    )
}

// ── Main ──────────────────────────────────────────────────────────────────────

export default function AIProfileChat(props: Props) {
    const {
        apiEndpoint     = "https://web-production-9f12f9.up.railway.app/api/chat",
        botName         = "Alexandr Mytryk",
        botRole         = "Product Designer",
        placeholderText = "Ask me anything...",
        suggestedPrompts = defaultPrompts,
        avatarInitials  = "AM",
        avatarColor     = "#B89A72",
    } = props

    const [messages, setMessages] = useState([])
    const [input, setInput]       = useState("")
    const [loading, setLoading]   = useState(false)
    const [error, setError]       = useState(null)
    const [focused, setFocused]   = useState(false)
    const bottomRef               = useRef(null)
    const inputRef                = useRef(null)

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" })
    }, [messages, loading])

    const send = async (question) => {
        if (!question.trim()) return
        const next = [...messages, { role: "user", content: question }]
        setMessages(next)
        setInput("")
        setLoading(true)
        setError(null)

        try {
            const history = next.map((m) => ({
                role: m.role === "bot" ? "assistant" : "user",
                content: m.content,
            }))
            const res  = await fetch(apiEndpoint, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ messages: history }),
            })
            if (!res.ok) throw new Error()
            const data = await res.json()
            if (data.error) throw new Error(data.error)
            setMessages((p) => [...p, { role: "bot", content: data.answer }])
        } catch {
            setError("Couldn't connect. Try again.")
        } finally {
            setLoading(false)
        }
    }

    const onSubmit = (e) => { e.preventDefault(); send(input) }

    const hasMessages = messages.length > 0 || loading

    return (
        <div style={outerStyle}>
            {/* ── Messages area ── */}
            <div style={feedStyle}>
                <AnimatePresence>
                    {/* Empty state — suggested prompts float above input */}
                    {!hasMessages && (
                        <motion.div
                            style={emptyStyle}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.28 }}
                        >
                            {/* Identity */}
                            <div style={identityStyle}>
                                <div style={{ ...avatarStyle, backgroundColor: avatarColor }}>
                                    {avatarInitials}
                                </div>
                                <div>
                                    <div style={idNameStyle}>{botName}</div>
                                    <div style={idRoleStyle}>{botRole}</div>
                                </div>
                            </div>

                            {/* Prompts */}
                            <div style={promptsStyle}>
                                {suggestedPrompts.map((p, i) => (
                                    <motion.button
                                        key={i}
                                        style={promptStyle}
                                        onClick={() => send(p)}
                                        whileHover={{ scale: 1.015, backgroundColor: "rgba(255,255,255,0.9)" }}
                                        whileTap={{ scale: 0.975 }}
                                        transition={{ duration: 0.1 }}
                                    >
                                        <span style={promptIconStyle}>↗</span>
                                        {p}
                                    </motion.button>
                                ))}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Message list */}
                <AnimatePresence initial={false}>
                    {messages.map((msg, i) => (
                        <motion.div
                            key={i}
                            style={{
                                display: "flex",
                                justifyContent: msg.role === "user" ? "flex-end" : "flex-start",
                                alignItems: "flex-end",
                                gap: 8,
                            }}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.22, ease: "easeOut" }}
                        >
                            {msg.role === "bot" && (
                                <div style={{ ...smallAvatarStyle, backgroundColor: avatarColor }}>
                                    {avatarInitials}
                                </div>
                            )}
                            <div style={msg.role === "user" ? userBubble : botBubble}>
                                {msg.content.split("\n").map((line, j, arr) => (
                                    <React.Fragment key={j}>
                                        {line}{j < arr.length - 1 && <br />}
                                    </React.Fragment>
                                ))}
                            </div>
                        </motion.div>
                    ))}
                </AnimatePresence>

                {/* Loading */}
                <AnimatePresence>
                    {loading && (
                        <motion.div
                            style={{ display: "flex", alignItems: "flex-end", gap: 8 }}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                        >
                            <div style={{ ...smallAvatarStyle, backgroundColor: avatarColor }}>
                                {avatarInitials}
                            </div>
                            <div style={{ ...botBubble, padding: "12px 16px" }}>
                                <TypingDots color="#9C958E" />
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Error */}
                <AnimatePresence>
                    {error && (
                        <motion.div
                            style={errorStyle}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                        >
                            {error}
                        </motion.div>
                    )}
                </AnimatePresence>

                <div ref={bottomRef} />
            </div>

            {/* ── Floating pill input ── */}
            <div style={pillWrapStyle}>
                <div
                    style={{
                        ...pillStyle,
                        backdropFilter: "blur(8px)",
                        WebkitBackdropFilter: "blur(8px)",
                    }}
                >
                    {/* Avatar badge on the left */}
                    <div style={{ ...pillAvatarStyle, backgroundColor: avatarColor }}>
                        {avatarInitials}
                    </div>

                    {/* Input */}
                    <form onSubmit={onSubmit} style={pillFormStyle}>
                        <input
                            ref={inputRef}
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onFocus={() => setFocused(true)}
                            onBlur={() => setFocused(false)}
                            placeholder={placeholderText}
                            style={pillInputStyle}
                            disabled={loading}
                        />

                        {/* Submit arrow */}
                        <button
                            type="submit"
                            disabled={!input.trim() || loading}
                            style={{
                                ...pillSendStyle,
                                color: input.trim() ? "#21201C" : "rgba(33,32,28,0.28)",
                                cursor: input.trim() ? "pointer" : "default",
                            }}
                        >
                            {/* Up-arrow SVG (matches Delphi exactly) */}
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path fillRule="evenodd" clipRule="evenodd" d="M12 3C12.3315 3 12.6494 3.1317 12.8839 3.36612L18.6339 9.11612C19.122 9.60427 19.122 10.3957 18.6339 10.8839C18.1457 11.372 17.3543 11.372 16.8661 10.8839L13.25 7.26776V19.75C13.25 20.4404 12.6903 21 12 21C11.3096 21 10.75 20.4404 10.75 19.75V7.26777L7.13388 10.8839C6.64573 11.372 5.85427 11.372 5.36612 10.8839C4.87796 10.3957 4.87796 9.60427 5.36612 9.11612L11.1161 3.36612C11.3505 3.1317 11.6685 3 12 3Z" fill="currentColor"
                                />
                            </svg>
                        </button>
                    </form>
                </div>
            </div>
        </div>
    )
}

// ── Styles ────────────────────────────────────────────────────────────────────

const SAND_BG  = "#FAF8F5"
const DARK     = "#21201C"
const MID      = "#6B6560"
const BORDER   = "rgba(33,32,28,0.08)"

const outerStyle: React.CSSProperties = {
    display: "flex",
    flexDirection: "column",
    width: "100%",
    height: "100%",
    fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif',
    WebkitFontSmoothing: "antialiased",
    position: "relative",
    overflow: "hidden",
}

const feedStyle: React.CSSProperties = {
    flex: 1,
    overflowY: "auto",
    padding: "24px 20px 12px",
    display: "flex",
    flexDirection: "column",
    gap: "16px",
    scrollbarWidth: "none",
}

// Empty state
const emptyStyle: React.CSSProperties = {
    display: "flex",
    flexDirection: "column",
    gap: "20px",
    flex: 1,
    justifyContent: "flex-end",
    paddingBottom: "8px",
}

const identityStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: "12px",
}

const avatarStyle: React.CSSProperties = {
    width: 44,
    height: 44,
    borderRadius: "50%",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 16,
    fontWeight: 700,
    letterSpacing: "-0.02em",
    flexShrink: 0,
}

const idNameStyle: React.CSSProperties = {
    fontSize: "16px",
    fontWeight: 700,
    color: DARK,
    letterSpacing: "-0.02em",
    lineHeight: 1.2,
}

const idRoleStyle: React.CSSProperties = {
    fontSize: "13px",
    color: MID,
    marginTop: 2,
}

const promptsStyle: React.CSSProperties = {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
}

const promptStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "11px 16px",
    backgroundColor: "rgba(255,255,255,0.6)",
    border: `1px solid ${BORDER}`,
    borderRadius: "14px",
    color: DARK,
    fontSize: "14px",
    cursor: "pointer",
    textAlign: "left",
    fontFamily: "inherit",
    letterSpacing: "-0.01em",
    lineHeight: 1.4,
    boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
}

const promptIconStyle: React.CSSProperties = {
    color: MID,
    fontSize: "14px",
    flexShrink: 0,
    opacity: 0.6,
}

// Message bubbles
const smallAvatarStyle: React.CSSProperties = {
    width: 26,
    height: 26,
    borderRadius: "50%",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 10,
    fontWeight: 700,
    flexShrink: 0,
    letterSpacing: "-0.01em",
    marginBottom: 2,
}

const userBubble: React.CSSProperties = {
    backgroundColor: DARK,
    color: "#F8F5F1",
    padding: "10px 15px",
    borderRadius: "18px 18px 4px 18px",
    fontSize: "14px",
    lineHeight: 1.55,
    maxWidth: "76%",
    wordBreak: "break-word",
    letterSpacing: "-0.01em",
}

const botBubble: React.CSSProperties = {
    backgroundColor: "rgba(255,255,255,0.72)",
    color: DARK,
    padding: "10px 15px",
    borderRadius: "18px 18px 18px 4px",
    fontSize: "14px",
    lineHeight: 1.55,
    maxWidth: "76%",
    wordBreak: "break-word",
    letterSpacing: "-0.01em",
    border: `1px solid ${BORDER}`,
    boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
}

const errorStyle: React.CSSProperties = {
    color: "#8B2020",
    backgroundColor: "rgba(200,60,60,0.07)",
    border: "1px solid rgba(200,60,60,0.14)",
    padding: "9px 14px",
    borderRadius: "10px",
    fontSize: "13px",
    textAlign: "center",
}

// Pill input
const pillWrapStyle: React.CSSProperties = {
    padding: "0 16px 20px",
    display: "flex",
    justifyContent: "center",
}

const pillStyle: React.CSSProperties = {
    width: "100%",
    maxWidth: "520px",
    height: "66px",
    borderRadius: "48px",
    backgroundColor: "rgba(250,248,245,0.85)",
    boxShadow: PILL_SHADOW,
    display: "flex",
    alignItems: "center",
    padding: "7px",
    gap: "0",
    overflow: "hidden",
}

const pillAvatarStyle: React.CSSProperties = {
    width: 50,
    height: 50,
    borderRadius: "999px",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 15,
    fontWeight: 700,
    letterSpacing: "-0.02em",
    flexShrink: 0,
}

const pillFormStyle: React.CSSProperties = {
    flex: 1,
    display: "flex",
    alignItems: "center",
    minWidth: 0,
    paddingLeft: "4px",
}

const pillInputStyle: React.CSSProperties = {
    flex: 1,
    border: "none",
    outline: "none",
    backgroundColor: "transparent",
    fontSize: "16px",
    color: DARK,
    fontFamily: "inherit",
    letterSpacing: "-0.01em",
    padding: "0 12px",
    minWidth: 0,
    caretColor: DARK,
}

const pillSendStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: 48,
    height: 48,
    borderRadius: "50%",
    border: "none",
    backgroundColor: "transparent",
    flexShrink: 0,
    transition: "color 0.15s",
    padding: 0,
}

// ── Framer Property Controls ──────────────────────────────────────────────────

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
    avatarColor: {
        type: ControlType.Color,
        title: "Avatar Color",
        defaultValue: "#B89A72",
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
            "What are you currently working on?",
            "What's your tech stack?",
            "Are you open to freelance work?",
        ],
    },
})
