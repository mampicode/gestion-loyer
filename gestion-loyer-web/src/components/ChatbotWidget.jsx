import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { sendChatMessage } from "../services/chatService";
import logo from "../assets/akani-chatbot-logo.svg";
import "../styles/chatbot.css";

export default function ChatbotWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Bonjour ! Je suis AkanI. Comment puis-je vous aider ?",
    },
  ]);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async (event) => {
    event?.preventDefault();
    const text = message.trim();
    if (!text || loading) return;

    const nextMessages = [...messages, { role: "user", content: text }];
    setMessages(nextMessages);
    setMessage("");
    setLoading(true);

    try {
      const response = await sendChatMessage({
        message: text,
        userId: user?.id || user?.idUtilisateur,
        role: user?.role,
        history: nextMessages.slice(-10),
      });
      setMessages((current) => [
        ...current,
        { role: "assistant", content: response?.answer || "Je n’ai pas pu générer une réponse." },
      ]);
    } catch (error) {
      const detail = error?.response?.data?.message;
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: detail || "Le service de discussion est momentanément indisponible.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {open && (
        <section className="akany-chatbot-panel" role="dialog" aria-label="Assistant AkanI">
          <header className="akany-chatbot-header">
            <div>
              <img className="akany-chatbot-avatar" src={logo} alt="Logo AkanI" />
              <div>
                <strong>AkanI</strong>
                <small>Assistant intelligent</small>
              </div>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Fermer AkanI">×</button>
          </header>

          <div className="akany-chatbot-messages">
            {messages.map((item, index) => (
              <div key={`${item.role}-${index}`} className={`akany-chatbot-message ${item.role}`}>
                {item.content}
              </div>
            ))}
            {loading && (
              <div className="akany-chatbot-message assistant akany-chatbot-loading">
                <i /><i /><i />
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form className="akany-chatbot-form" onSubmit={sendMessage}>
            <input
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Posez votre question..."
              aria-label="Votre message"
              disabled={loading}
            />
            <button type="submit" disabled={loading || !message.trim()} aria-label="Envoyer">
              ↑
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className="akany-chatbot-button"
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? "Fermer AkanI" : "Ouvrir AkanI"}
      >
        {open ? (
          "×"
        ) : (
          <img src={logo} alt="AkanI" />
        )}
      </button>
    </>
  );
}
