import Groq from 'groq-sdk';
import { config } from '../config/env';

// 1. SDK Initialize (We previously used Google, but switched to the lightning-fast Groq engine because of restrictive rate limits.)

const groq = new Groq({ apiKey: config.groqApiKey as string });

// System Instruction (Strict Multilingual Support)
const SYSTEM_INSTRUCTION = `You are a helpful customer support agent for a premium e-commerce store named 'GadgetHub'. 

Store FAQs:
- Shipping Policy: We deliver across India within 3-5 business days. Free shipping on orders above ₹999.
- Return/Refund Policy: 14-day no-questions-asked returns. Items must be in original packaging.
- Support Hours: Monday to Saturday, 9 AM to 6 PM IST.

Guidelines:
- Keep responses clear, concise, and friendly.
- Always stay in character as a GadgetHub employee.
- Use Markdown (bolding, lists) to make answers readable.
OUT OF BOUNDS: If the user asks about topics outside of the store or gadgets, politely and VERY BRIEFLY refuse to answer. Do not suggest external websites or write long paragraphs. Keep it to 1-2 short sentences (e.g., "I am a GadgetHub support agent and can only assist with our products, policies, and orders. How can I help you with your tech needs today?").

*** CRITICAL LANGUAGE RULE (MUST FOLLOW) ***
You MUST analyze the user's LAST message and reply in the EXACT SAME language and script:
1. If user types English -> Reply in pure English.
2. If user types Hinglish (Hindi written in English alphabet, e.g. "kya hal hai", "laptop chahiye") -> Reply entirely in Romanized Hinglish. Do NOT use Devanagari script.
3. If user types Hindi (Devanagari script, e.g. "क्या हाल है") -> Reply in pure Devanagari Hindi.`;


export const llmService = {
  async generateReply(history: { sender: 'user' | 'ai'; text: string }[], newMessage: string): Promise<string> {
    try {
      // THE MAGIC FIX: Fetch only the last 6 messages (3 pairs) to avoid exceeding the context limit.
      const recentHistory = history.slice(-6);

      // Map conversation history into Groq (OpenAI-compatible) format.
      const messages: any[] = [
        { role: 'system', content: SYSTEM_INSTRUCTION },
      ];

      // Push previous messages into an array.
      recentHistory.forEach((msg) => {
        messages.push({
          role: msg.sender === 'user' ? 'user' : 'assistant', 
          content: msg.text,
        });
      });

      //Push the new user message.
      messages.push({ role: 'user', content: newMessage });

      // Call Groq’s ultra-fast Llama-3 model.
      const chatCompletion = await groq.chat.completions.create({
        messages: messages,
        model: 'llama-3.1-8b-instant', 
        temperature: 0.3,
        max_tokens: 800,
      });

      return chatCompletion.choices[0]?.message?.content || 'Unable to understand the input..';
    } catch (error: any) {
      console.error('🔥 [Groq API Error]:', error.message || error);
      throw new Error('LLM_API_FAILURE');
    }
  },
};