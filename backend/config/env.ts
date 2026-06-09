import dotenv from 'dotenv';

// .env file se environment variables load karna
dotenv.config();

export const config = {
  port: process.env.PORT || 3000,
  // Gemini ki jagah ab hum Groq ki key export kar rahe hain
  groqApiKey: process.env.GROQ_API_KEY,
};

// Fail-fast validation: Server start hone se pehle check karega ki API key hai ya nahi
if (!config.groqApiKey || config.groqApiKey === 'apni_asli_api_key_yahan_daalo') {
  console.error('CRITICAL ERROR: GROQ_API_KEY inside environment variables is missing or invalid.');
  console.error('please enter your real API key in env file, server is closing!.');
  process.exit(1);
}