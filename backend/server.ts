import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import path from 'path';
import { config } from './config/env';
import chatRoutes from './routes/chat.routes';

const app = express();

// Security aur Parsing Middleware
app.use(cors());
app.use(express.json({ limit: '10kb' })); // Bohot bade payloads block karne ke liye

// API Routing
app.use('/api/chat', chatRoutes);

// Frontend file (HTML) ko serve karna
const frontendPath = path.resolve(__dirname, '../frontend');
app.use(express.static(frontendPath));

// Yahan humne string ki jagah JS Regular Expression /.*/ use kiya hai
// Jo ki Express v5 mein SPA fallback ke liye sabse safe aur best tareeqa hai
app.get(/.*/, (req: Request, res: Response) => {
  res.sendFile(path.join(frontendPath, 'index.html'));
});

// Global Error Handler
// Agar koi unexpected error aaye toh app crash nahi hoga
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('[Unhandled App Error]:', err.message);

  // Agar error 10kb payload limit cross karne ka hai (Express body-parser error)
  if (err.type === 'entity.too.large') {
    res.status(413).json({ 
      error: 'Message is too large. Please keep it under 10KB.' 
    });
    return;
  }

  // Baaki kisi bhi unexpected server crash ke liye default response
  res.status(500).json({ 
    error: 'A critical server error occurred. Our engineering team has been notified.' 
  });
});

// Server Start karna
app.listen(config.port, () => {
  console.log(`✅ Server successfully initialized`);
  console.log(`🌐 Listening on http://localhost:${config.port}`);
});