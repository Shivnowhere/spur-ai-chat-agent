import { Request, Response } from 'express';
import crypto from 'crypto';
import { dbService } from '../database/sqlite';
import { llmService } from '../services/llm.service';

// BACKEND RATE LIMITER CACHE (For Spam/DDoS protection)
const lastMessageCache = new Map<string, number>();

export const chatController = {
  /**
   * POST /api/chat/message
   * It handles user messages, calls the LLM, and stores the conversation history.
   */
  async sendMessage(req: Request, res: Response): Promise<void> {
    try {
      let { sessionId, message } = req.body;

      // 1. Strict Input Validation (Stop the Empty message)
      if (!message || typeof message !== 'string' || message.trim() === '') {
        res.status(400).json({ error: 'Message blank nahi ho sakta.' });
        return;
      }

      const sanitizedMessage = message.trim();

      // Prevent very large inputs to avoid token and cost-draining attacks
      if (sanitizedMessage.length > 1000) {
        res.status(413).json({ error: 'Message 1000 characters se zyada lamba nahi hona chahiye.' });
        return;
      }

      // 2. Session Management
      if (!sessionId) {
        sessionId = crypto.randomUUID();
        dbService.createConversation(sessionId);
      }

      // Spam Protection (Rate Limiting) - 3 seconds cooldown
      const currentTime = Date.now();
      const lastActive = lastMessageCache.get(sessionId);
      if (lastActive && (currentTime - lastActive) < 3000) {
        res.status(429).json({ 
          error: 'Please wait a moment. Our agent is typing a response...' 
        });
        return;
      }
      lastMessageCache.set(sessionId, currentTime);

      // Retrieve previous conversation history for context.
      //IMPORTANT: We retrieve the conversation history before saving the new message to the database.
      const rawHistory = dbService.getConversationHistory(sessionId);
      const contextHistory = rawHistory.map((h: any) => ({ sender: h.sender, text: h.text }));

      // 5. User Message will now be saved to DB
      dbService.saveMessage({
        id: crypto.randomUUID(),
        conversationId: sessionId,
        sender: 'user',
        text: sanitizedMessage,
      });

      // 6. Calling LLM Service
      let aiResponseText = '';
      try {
        aiResponseText = await llmService.generateReply(contextHistory, sanitizedMessage);
      } catch (error) {
        // Ensure the server does not crash if the API fails (graceful degradation).
        aiResponseText = "We apologize, but due to high traffic, our AI support agent is currently unavailable. Please try again after some time.";
      }

      // 7. save AI Responses to the DB
      dbService.saveMessage({
        id: crypto.randomUUID(),
        conversationId: sessionId,
        sender: 'ai',
        text: aiResponseText,
      });

      // 8. sending answers to the Frontend
      res.status(200).json({
        sessionId,
        reply: aiResponseText,
      });
    } catch (error) {
      console.error('[Server Error in sendMessage]:', error);
      res.status(500).json({ error: 'An unexpected server error occurred..' });
    }
  },

  /**
   * GET /api/chat/history/:sessionId
   * Retrieve previous users' conversation history when the page is reloaded.
   */
  async getHistory(req: Request, res: Response): Promise<void> {
    try {
      const { sessionId } = req.params;
      if (!sessionId) {
        res.status(400).json({ error: 'Session ID required hai.' });
        return;
      }

      const history = dbService.getConversationHistory(sessionId);
      res.status(200).json({ history });
    } catch (error) {
      console.error('[Server Error in getHistory]:', error);
      res.status(500).json({ error: 'There was a problem retrieving the conversation history.' });
    }
  }
};