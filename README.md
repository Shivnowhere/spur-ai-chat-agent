Spur - AI Live Chat Agent

This repository contains the take-home assignment for the **Spur Founding Full-Stack Engineer** role. It is a full-stack web application that simulates a customer support chat where an AI agent (powered by Groq & Llama-3) answers user questions regarding "GadgetHub" e-commerce policies.

##  Tech Stack ##
* **Backend:** Node.js, Express, TypeScript
* **Database:** SQLite (using `better-sqlite3` in WAL mode)
* **Frontend:** Vanilla HTML, JavaScript, Tailwind CSS (via CDN)
* **LLM Provider:** Groq (Llama-3.1-8b-instant)

---

## How to test online? ##
This application is live on render.com, we can test this using the following link
https://gadgethub-ai-agent.onrender.com/

## How to Run Locally

Follow these steps to get the project up and running on your local machine:

1. Install Dependencies
bash
npm install

2. Configure Environment Variables
Create a .env file in the root directory and add your Groq API Key: Code snippet
PORT=3000
GROQ_API_KEY=your_real_groq_api_key_here
(Note: The server has a fail-fast mechanism. If the GROQ_API_KEY is missing or invalid, the server will intentionally crash on startup to prevent silent failures later.)

3. Start the Application
For local development (with auto-restart): npm run dev
For production build:
npm run build
npm start

4. Open the App
Visit http://localhost:3000 in your browser. The frontend is served directly by the Express backend.

##Database Setup (Migrations & Seed)##

No manual setup is required. The database uses better-sqlite3. On server startup, the code automatically:
1.Creates a data/ directory if it doesn't exist.
2.Initializes chat.db with journal_mode = WAL for better concurrent performance.
3.Automatically runs CREATE TABLE IF NOT EXISTS for conversations and messages.

## Architecture Overview ##
The backend is structured using a clean, layered architecture to ensure separation of concerns and easy extensibility for future channels (like WhatsApp, Instagram):

> config/: Handles environment variables and fail-fast validation.
> routes/: Defines API endpoints (/message and /history).
> controllers/: Handles incoming HTTP requests, strict input validation, rate limiting, and orchestrates the response.
> services/: Contains business logic (llm.service.ts for AI communication). Completely decoupled from Express req/res objects.
> database/: The Data Access Layer (sqlite.ts). Encapsulates all SQL queries.
> frontend/: A lightweight, zero-build UI implementation using vanilla JS and Tailwind CSS.

## LLM Notes ##
Provider & Model
I chose Groq utilizing the Llama-3.1-8b-instant model instead of standard providers. This decision was made to ensure lightning-fast responses, which is crucial for a real-time live chat UX.

## Prompt Engineering & Context Management ##

> Domain Knowledge: The system prompt is seeded with hardcoded FAQs (Shipping, Returns, Support Hours) for GadgetHub.
> Strict Boundaries: Guardrails are placed to strictly refuse non-gadget/non-store related queries.
> Multilingual Rules: The prompt detects English, Hindi (Devanagari), or Hinglish inputs and forces the model to reply in the exact same script/language.
> Context Slicing (Cost Control): To prevent token overflow and excessive API costs, the backend only sends the last 6 messages (3 pairs) of the conversation history as context    to the LLM.

## Robustness & Design Decisions ##

> Spam/DDoS Protection: Implemented an in-memory rate limiter (3-second cooldown per session) to prevent API spamming.
> Payload Limits: Express express.json({ limit: '10kb' }) is configured to reject massive payloads before they even reach the controller.
> Strict Validation: Messages > 1000 characters or empty strings are rejected with clean 400/413 HTTP errors.
> Graceful Degradation: If the Groq API fails, times out, or rate-limits, the server catches the error and returns a polite fallback message to the user instead of crashing.
> XSS Protection: Frontend utilizes a custom escapeHTML function and marked.js to safely render markdown without executing malicious scripts.

## Trade-offs & "If I had more time..." ##

> While this architecture perfectly suits the assignment's scope, here is what I would upgrade for a production-scale environment:
> Redis for Rate Limiting: Currently, rate limiting uses an in-memory Map. In a multi-instance deployment, this would fail. I would replace it with a Redis-backed rate limiter.
>WebSockets: The current chat relies on HTTP POST requests. Moving to WebSockets (via Socket.io) would provide true real-time bi-directional communication, avoiding    request overhead.
> PostgreSQL: SQLite is great for local/small scale, but I would migrate to PostgreSQL using an ORM like Prisma or Drizzle for better connection pooling and scaling.
> Vector Database for Knowledge: Instead of hardcoding FAQs in the system prompt, I would build a RAG (Retrieval-Augmented Generation) pipeline using Pinecone/Weaviate     to dynamically inject knowledge based on user queries.



