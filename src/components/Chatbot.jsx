import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import ReactMarkdown from "react-markdown"; // For rendering Markdown in bot responses

// Chatbot component containing all the chat logic and UI
const Chatbot = () => {
  // State to store the conversation history
  const [messages, setMessages] = useState([]);
  // State to store the current input from the user
  const [input, setInput] = useState("");
  // State to indicate if the API call is in progress
  const [isLoading, setIsLoading] = useState(false);
  // State to store any error messages
  const [error, setError] = useState("");

  // Ref for the chat messages container to enable auto-scrolling
  const messagesEndRef = useRef(null);

  // Effect to scroll to the bottom of the chat whenever messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  /**
   * Handles sending a message to the Gemini API.
   * Now accesses the API key from environment variables.
   * @param {Event} e - The form submission event.
   */
  const sendMessage = async (e) => {
    e.preventDefault();

    if (!input.trim()) {
      setError("Please enter a message.");
      return;
    }

    setError("");
    const userMessage = { type: "user", text: input };
    setMessages((prevMessages) => [...prevMessages, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

      if (!apiKey) {
        throw new Error("API Key is not defined. Please check your .env file.");
      }

      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent`;

      let chatHistory = messages.map((msg) => ({
        role: msg.type === "user" ? "user" : "model",
        parts: [{ text: msg.text }],
      }));
      chatHistory.push({ role: "user", parts: [{ text: userMessage.text }] });

      const payload = {
        contents: chatHistory,
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 800,
        },
      };

      const response = await axios.post(apiUrl, payload, {
        headers: {
          "Content-Type": "application/json",
          "X-goog-api-key": apiKey,
        },
      });

      const result = response.data;

      let botResponseText = "No response from bot.";
      if (
        result.candidates &&
        result.candidates.length > 0 &&
        result.candidates[0].content &&
        result.candidates[0].content.parts &&
        result.candidates[0].content.parts.length > 0
      ) {
        botResponseText = result.candidates[0].content.parts[0].text;
      } else {
        console.warn("Unexpected API response structure:", result);
      }

      setMessages((prevMessages) => [
        ...prevMessages,
        { type: "bot", text: botResponseText },
      ]);
    } catch (err) {
      console.error("Error sending message:", err);
      setError(`Failed to get response: ${err.message || "Please try again."}`);
      setMessages((prevMessages) => [
        ...prevMessages,
        {
          type: "bot",
          text: `Error: ${err.message || "Could not get a response."}`,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4 font-sans">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl flex flex-col h-[90vh] md:h-[80vh] overflow-hidden">
        {/* Chat Header */}
        <div className="bg-gradient-to-r from-blue-500 to-purple-600 text-white p-4 rounded-t-xl shadow-md flex items-center justify-between">
          <h1 className="text-2xl font-bold">Gemini Chatbot</h1>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-8 w-8 text-white"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
            />
          </svg>
        </div>

        {/* Chat Messages Display Area */}
        <div className="flex-1 p-6 overflow-y-auto space-y-4 custom-scrollbar">
          {messages.length === 0 && (
            <div className="text-center text-gray-500 mt-10">
              <p>Start a conversation with Gemini!</p>
              <p>Type your message below and press Enter or click Send.</p>
            </div>
          )}
          {messages.map((msg, index) => (
            <div
              key={index}
              className={`flex ${
                msg.type === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-[75%] p-3 rounded-lg shadow-md ${
                  msg.type === "user"
                    ? "bg-blue-500 text-white rounded-br-none"
                    : "bg-gray-200 text-gray-800 rounded-bl-none"
                }`}
              >
                {/* Use ReactMarkdown to render bot responses that might contain Markdown */}
                {msg.type === "bot" ? (
                  <ReactMarkdown>{msg.text}</ReactMarkdown>
                ) : (
                  msg.text
                )}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="max-w-[75%] p-3 rounded-lg shadow-md bg-gray-200 text-gray-800 rounded-bl-none">
                <div className="flex items-center space-x-2">
                  <div className="h-2.5 w-2.5 bg-gray-600 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                  <div className="h-2.5 w-2.5 bg-gray-600 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                  <div className="h-2.5 w-2.5 bg-gray-600 rounded-full animate-bounce"></div>
                </div>
              </div>
            </div>
          )}
          {/* Ref for auto-scrolling */}
          <div ref={messagesEndRef} />
        </div>

        {/* Error Display */}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-b-xl text-center">
            {error}
          </div>
        )}

        {/* Message Input Area */}
        <form
          onSubmit={sendMessage}
          className="p-4 bg-gray-50 border-t border-gray-200 flex items-center space-x-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message..."
            className="flex-1 p-3 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 transition duration-200"
            disabled={isLoading}
          />
          <button
            type="submit"
            className="bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-full shadow-lg transition duration-200 ease-in-out transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={isLoading}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M14 5l7 7m0 0l-7 7m7-7H3"
              />
            </svg>
          </button>
        </form>
      </div>
    </div>
  );
};

export default Chatbot;
