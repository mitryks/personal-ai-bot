// @ts-nocheck – Runs inside Framer's environment. All types provided by Framer's runtime.
import * as React from "react"
import * as ReactDOM from "react-dom"
import { useState, useRef, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { addPropertyControls, ControlType } from "framer"

interface Props {
    apiEndpoint:      string
    botName:          string
    botRole:          string
    placeholderText:  string
    suggestedPrompts: string[]
    avatarInitials:   string
    avatarColor:      string
    overlayBg:        string
}

const defaultPrompts = [
    "What are you currently working on?",
    "What's your tech stack?",
    "Are you open to freelance work?",
]

// Exact shadow from Delphi source
const PILL_SHADOW = [
    "0 12px 12px 0 rgba(0,0,0,0.09)",
    "0 17.2px 17.2px -8.6px rgba(0,0,0,0.03)",
    "0 8.6px 8.6px -4.3px rgba(0,0,0,0.03)",
    "0 4.3px 4.3px -2.15px rgba(0,0,0,0.03)",
    "0 1.075px 1.075px -0.538px rgba(0,0,0,0.03)",
    "0 -2.15px 2.15px 0 rgba(255,255,255,1) inset",
    "0 2.15px 2.15px 0 rgba(255,255,255,1) inset",
].join(", ")

const SPRING = { type: "spring", damping: 32, stiffness: 280 }

// ── Sub-components ────────────────────────────────────────────────────────────

function Avatar({ initials, color, size = 40 }: any) {
    return (
        <div style={{
            width: size, height: size, borderRadius: "50%",
            backgroundColor: color, color: "#fff",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: size * 0.36, fontWeight: 700, letterSpacing: "-0.02em",
            flexShrink: 0, userSelect: "none",
        }}>
            {initials}
        </div>
    )
}

function TypingDots() {
    return (
        <div style={{ display: "flex", gap: 5, alignItems: "center", padding: "3px 0" }}>
            {[0, 0.14, 0.28].map((delay, i) => (
                <motion.div key={i}
                    style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: "rgba(255,255,255,0.45)" }}
                    animate={{ opacity: [0.2, 1, 0.2], y: [0, -4, 0] }}
                    transition={{ repeat: Infinity, duration: 0.9, delay, ease: "easeInOut" }}
                />
            ))}
        </div>
    )
}

// Defined OUTSIDE AIProfileChat — prevents a new component type on every
// parent re-render, which was causing React to unmount/remount the input and
// losing focus after every keystroke (symbol or otherwise).
function PillInput({ avatarInitials, avatarColor, input, onInputChange, onSubmit, loading, placeholderText, inputRef = null, compact = false, dark = false }: any) {
    return (
        <div style={{
            ...pillStyle,
            backgroundColor: dark ? "rgba(64,64,64,0.95)" : "rgba(250,248,245,0.88)",
            boxShadow: dark ? "none" : PILL_SHADOW,
            border: dark ? "1px solid rgba(255,255,255,0.1)" : "none",
            backdropFilter: "blur(8px)",
            WebkitBackdropFilter: "blur(8px)",
            maxWidth: compact ? "760px" : "520px",
        }}>
            {!dark && <Avatar initials={avatarInitials} color={avatarColor} size={50} />}
            <form onSubmit={onSubmit} style={pillFormStyle}>
                <input
                    ref={inputRef}
                    id="chat-input"
                    name="message"
                    type="text"
                    autoComplete="off"
                    value={input}
                    onChange={onInputChange}
                    placeholder={placeholderText}
                    style={{
                        ...pillInputStyle,
                        color: dark ? "#ececec" : "#21201C",
                        caretColor: dark ? "#ececec" : "#21201C",
                    }}
                    disabled={loading}
                />
                <button
                    type="submit"
                    disabled={!input.trim() || loading}
                    style={{
                        ...pillSendStyle,
                        backgroundColor: dark && input.trim() ? "rgba(255,255,255,0.9)" : "transparent",
                        color: dark
                            ? (input.trim() ? "#212121" : "rgba(255,255,255,0.25)")
                            : (input.trim() ? "#21201C" : "rgba(33,32,28,0.25)"),
                        cursor: input.trim() ? "pointer" : "default",
                    }}
                >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                        <path fillRule="evenodd" clipRule="evenodd" d="M12 3C12.3315 3 12.6494 3.1317 12.8839 3.36612L18.6339 9.11612C19.122 9.60427 19.122 10.3957 18.6339 10.8839C18.1457 11.372 17.3543 11.372 16.8661 10.8839L13.25 7.26776V19.75C13.25 20.4404 12.6903 21 12 21C11.3096 21 10.75 20.4404 10.75 19.75V7.26777L7.13388 10.8839C6.64573 11.372 5.85427 11.372 5.36612 10.8839C4.87796 10.3957 4.87796 9.60427 5.36612 9.11612L11.1161 3.36612C11.3505 3.1317 11.6685 3 12 3Z" fill="currentColor" />
                    </svg>
                </button>
            </form>
        </div>
    )
}

// ── Main ──────────────────────────────────────────────────────────────────────

export default function AIProfileChat(props: Props) {
    const {
        apiEndpoint      = "https://web-production-9f12f9.up.railway.app/api/chat",
        botName          = "Alexandr Mytryk",
        botRole          = "Product Designer",
        placeholderText  = "Ask me anything...",
        suggestedPrompts = defaultPrompts,
        avatarInitials   = "AM",
        avatarColor      = "#B89A72",
        overlayBg        = "#212121",
    } = props

    const [messages, setMessages] = useState([])
    const [input, setInput]       = useState("")
    const [loading, setLoading]   = useState(false)
    const [error, setError]       = useState(null)
    const [isOpen, setIsOpen]     = useState(false)
    const [portalEl, setPortalEl] = useState(null)
    const bottomRef               = useRef(null)
    const inputRef                = useRef(null)

    // Mount a portal container directly in document.body so that position:fixed
    // covers the full viewport — Framer often applies CSS transforms to ancestor
    // elements which would otherwise break fixed positioning.
    useEffect(() => {
        const el = document.createElement("div")
        document.body.appendChild(el)
        setPortalEl(el)
        return () => { document.body.removeChild(el) }
    }, [])

    // Auto-scroll inside the overlay
    useEffect(() => {
        if (isOpen) bottomRef.current?.scrollIntoView({ behavior: "smooth" })
    }, [messages, loading, isOpen])

    // Focus input when overlay opens
    useEffect(() => {
        if (isOpen) setTimeout(() => inputRef.current?.focus(), 400)
    }, [isOpen])

    // Close overlay on Escape
    useEffect(() => {
        const handler = (e) => { if (e.key === "Escape") setIsOpen(false) }
        window.addEventListener("keydown", handler)
        return () => window.removeEventListener("keydown", handler)
    }, [])

    const send = async (question) => {
        if (!question.trim()) return
        if (!isOpen) setIsOpen(true)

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

    const onSubmit      = (e) => { e.preventDefault(); send(input) }
    const onInputChange = (e) => setInput(e.target.value)
    const close         = () => setIsOpen(false)

    // Show suggestions only after the last bot message, when not loading
    const showSuggestions =
        messages.length > 0 &&
        messages[messages.length - 1].role === "bot" &&
        !loading

    const pillProps = { avatarInitials, avatarColor, input, onInputChange, onSubmit, loading, placeholderText }

    // ── Fullscreen overlay (rendered through a portal to escape Framer transforms)
    const overlayContent = (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    style={{ ...overlayStyle, backgroundColor: overlayBg }}
                    initial={{ y: "100%" }}
                    animate={{ y: 0 }}
                    exit={{ y: "100%" }}
                    transition={SPRING}
                >
                    {/* Top bar */}
                    <motion.div
                        style={topBarStyle}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.18, duration: 0.2 }}
                    >
                        <button onClick={close} style={backBtnStyle}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="15 18 9 12 15 6" />
                            </svg>
                            <span>Back</span>
                        </button>

                        <div style={topIdentityStyle}>
                            <Avatar initials={avatarInitials} color={avatarColor} size={28} />
                            <span style={topNameStyle}>{botName}</span>
                        </div>

                        <div style={{ width: 80 }} />
                    </motion.div>

                    {/* Messages feed */}
                    <div style={feedStyle}>
                        <AnimatePresence initial={false}>
                            {messages.map((msg, i) => (
                                <motion.div key={i}
                                    style={{
                                        display: "flex",
                                        justifyContent: msg.role === "user" ? "flex-end" : "flex-start",
                                        alignItems: "flex-end",
                                        gap: 12,
                                    }}
                                    initial={{ opacity: 0, y: 14 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                                >
                                    {msg.role === "bot" && (
                                        <Avatar initials={avatarInitials} color={avatarColor} size={30} />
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

                        {/* Typing indicator */}
                        <AnimatePresence>
                            {loading && (
                                <motion.div
                                    style={{ display: "flex", alignItems: "flex-end", gap: 12 }}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.95 }}
                                    transition={{ duration: 0.2 }}
                                >
                                    <Avatar initials={avatarInitials} color={avatarColor} size={30} />
                                    <div style={{ ...botBubble, padding: "4px 0" }}>
                                        <TypingDots />
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Error */}
                        <AnimatePresence>
                            {error && (
                                <motion.div style={errorStyle}
                                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                >
                                    {error}
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Suggestion pills — appear after bot replies */}
                        <AnimatePresence>
                            {showSuggestions && (
                                <motion.div
                                    style={suggestionsStyle}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ delay: 0.15, duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                                >
                                    {suggestedPrompts.map((p, i) => (
                                        <motion.button
                                            key={i}
                                            style={suggestionPillStyle}
                                            onClick={() => send(p)}
                                            initial={{ opacity: 0, y: 6 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: 0.18 + i * 0.07, duration: 0.22 }}
                                            whileHover={{ scale: 1.02, backgroundColor: "rgba(255,255,255,0.1)" }}
                                            whileTap={{ scale: 0.97 }}
                                        >
                                            <span style={{ opacity: 0.4, marginRight: 6 }}>↗</span>
                                            {p}
                                        </motion.button>
                                    ))}
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <div ref={bottomRef} style={{ height: 8 }} />
                    </div>

                    {/* Bottom pill input */}
                    <motion.div
                        style={overlayPillWrapStyle}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1, ...SPRING }}
                    >
                        <PillInput {...pillProps} inputRef={inputRef} compact dark />
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    )

    return (
        <div style={rootStyle}>

            {/* ── Default state: just the floating pill ── */}
            <AnimatePresence>
                {!isOpen && (
                    <motion.div
                        style={defaultPillWrapStyle}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 20, scale: 0.97 }}
                        transition={SPRING}
                    >
                        <PillInput {...pillProps} />
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Overlay via portal — escapes any ancestor transforms applied by Framer */}
            {portalEl && ReactDOM.createPortal(overlayContent, portalEl)}
        </div>
    )
}

// ── Styles ────────────────────────────────────────────────────────────────────

// ChatGPT dark palette (used in the overlay)
const GPT_TEXT   = "#ececec"
const GPT_MUTED  = "rgba(236,236,236,0.45)"
const GPT_BORDER = "rgba(255,255,255,0.08)"

// Light palette (used in the default floating pill)
const DARK   = "#21201C"
const BORDER = "rgba(33,32,28,0.08)"

const FONT = '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif'

const rootStyle: React.CSSProperties = {
    position: "relative",
    width: "100%",
    height: "100%",
    minHeight: 80,
    display: "flex",
    flexDirection: "column",
    justifyContent: "flex-end", // pill always visible at bottom
    fontFamily: FONT,
    WebkitFontSmoothing: "antialiased",
    // no overflow: hidden — that was clipping the pill in Framer's canvas
}

// Default: pill in normal flow, pushed to bottom by rootStyle's justify-content
const defaultPillWrapStyle: React.CSSProperties = {
    display: "flex",
    justifyContent: "center",
    padding: "0 20px 24px",
    width: "100%",
    boxSizing: "border-box",
}

// Fullscreen overlay — rendered via portal, covers entire viewport
const overlayStyle: React.CSSProperties = {
    position: "fixed",
    inset: 0,
    zIndex: 9999,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    fontFamily: FONT,
    WebkitFontSmoothing: "antialiased",
}

const topBarStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "16px 20px",
    borderBottom: `1px solid ${GPT_BORDER}`,
    flexShrink: 0,
}

const backBtnStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: 6,
    background: "none",
    border: "none",
    color: GPT_MUTED,
    fontSize: "14px",
    fontWeight: 500,
    cursor: "pointer",
    padding: "6px 10px 6px 4px",
    borderRadius: "8px",
    fontFamily: "inherit",
    letterSpacing: "-0.01em",
    width: 80,
}

const topIdentityStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: 8,
}

const topNameStyle: React.CSSProperties = {
    fontSize: "14px",
    fontWeight: 600,
    color: GPT_TEXT,
    letterSpacing: "-0.01em",
}

const feedStyle: React.CSSProperties = {
    flex: 1,
    overflowY: "auto",
    padding: "28px 20px 8px",
    display: "flex",
    flexDirection: "column",
    gap: 22,
    scrollbarWidth: "none",
    maxWidth: 760,
    width: "100%",
    margin: "0 auto",
    boxSizing: "border-box",
}

// User bubble: ChatGPT-style dark gray pill
const userBubble: React.CSSProperties = {
    backgroundColor: "#2f2f2f",
    color: GPT_TEXT,
    padding: "12px 18px",
    borderRadius: "18px",
    fontSize: "15px",
    lineHeight: 1.6,
    maxWidth: "72%",
    wordBreak: "break-word",
    letterSpacing: "-0.01em",
}

// Bot response: ChatGPT-style — no bubble, just text on dark background
const botBubble: React.CSSProperties = {
    backgroundColor: "transparent",
    color: GPT_TEXT,
    padding: "2px 0",
    fontSize: "15px",
    lineHeight: 1.75,
    maxWidth: "85%",
    wordBreak: "break-word",
    letterSpacing: "-0.01em",
}

const errorStyle: React.CSSProperties = {
    color: "#f87171",
    backgroundColor: "rgba(248,113,113,0.1)",
    border: "1px solid rgba(248,113,113,0.2)",
    padding: "9px 14px",
    borderRadius: "10px",
    fontSize: "13px",
    textAlign: "center",
}

const suggestionsStyle: React.CSSProperties = {
    display: "flex",
    flexDirection: "column",
    gap: 6,
    marginTop: 4,
    paddingLeft: 42, // avatar(30) + gap(12)
}

const suggestionPillStyle: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    padding: "9px 14px",
    backgroundColor: "rgba(255,255,255,0.06)",
    border: `1px solid ${GPT_BORDER}`,
    borderRadius: "20px",
    color: GPT_TEXT,
    fontSize: "13px",
    cursor: "pointer",
    textAlign: "left",
    fontFamily: "inherit",
    letterSpacing: "-0.01em",
    lineHeight: 1.3,
    whiteSpace: "nowrap",
    alignSelf: "flex-start",
    transition: "background-color 0.15s",
}

const overlayPillWrapStyle: React.CSSProperties = {
    padding: "12px 20px 24px",
    display: "flex",
    justifyContent: "center",
    flexShrink: 0,
    borderTop: `1px solid ${GPT_BORDER}`,
}

// Pill shared base style (background/shadow overridden per context)
const pillStyle: React.CSSProperties = {
    width: "100%",
    height: "66px",
    borderRadius: "48px",
    display: "flex",
    alignItems: "center",
    padding: "7px",
    overflow: "hidden",
}

const pillFormStyle: React.CSSProperties = {
    flex: 1,
    display: "flex",
    alignItems: "center",
    minWidth: 0,
    paddingLeft: 4,
}

const pillInputStyle: React.CSSProperties = {
    flex: 1,
    border: "none",
    outline: "none",
    backgroundColor: "transparent",
    fontSize: "16px",
    fontFamily: "inherit",
    letterSpacing: "-0.01em",
    padding: "0 12px",
    minWidth: 0,
}

const pillSendStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: 48,
    height: 48,
    borderRadius: "50%",
    border: "none",
    flexShrink: 0,
    transition: "color 0.15s, background-color 0.15s",
    padding: 0,
}

// ── Framer Property Controls ──────────────────────────────────────────────────

addPropertyControls(AIProfileChat, {
    apiEndpoint: {
        type: ControlType.String,
        title: "API Endpoint",
        defaultValue: "https://web-production-9f12f9.up.railway.app/api/chat",
    },
    botName:         { type: ControlType.String, title: "Name",         defaultValue: "Alexandr Mytryk" },
    botRole:         { type: ControlType.String, title: "Role",         defaultValue: "Product Designer" },
    avatarInitials:  { type: ControlType.String, title: "Initials",     defaultValue: "AM" },
    avatarColor:     { type: ControlType.Color,  title: "Avatar Color", defaultValue: "#B89A72" },
    overlayBg:       { type: ControlType.Color,  title: "Overlay BG",  defaultValue: "#212121" },
    placeholderText: { type: ControlType.String, title: "Placeholder",  defaultValue: "Ask me anything..." },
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
