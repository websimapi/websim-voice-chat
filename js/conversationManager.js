import { AudioManager, SpeechManager } from './audioUtils.js';
import { getAIResponse } from './aiUtils.js';

export class ConversationManager {
  constructor() {
    this.audioManager = new AudioManager();
    this.speechManager = new SpeechManager();
    this.isConversing = false;
  }

  async start() {
    this.isConversing = true;
    this.startListening();
  }

  startListening() {
    if (!this.isConversing) return;
    
    this.audioManager.startListening(async (speech) => {
      // Only pause listening while AI is speaking
      const response = await getAIResponse(speech);
      const sentences = response.match(/[^.!?]+[.!?]+/g) || [response];

      // Temporarily stop listening while speaking
      this.audioManager.stopListening();

      // Speak each sentence with natural pauses
      for (const sentence of sentences) {
        if (!this.isConversing) break;
        await this.speechManager.speak(sentence.trim());
        await new Promise(resolve => setTimeout(resolve, 300)); // Brief pause between sentences
      }

      // Resume listening immediately after speaking is done
      if (this.isConversing) {
        this.startListening();
      }
    });
  }

  stop() {
    this.isConversing = false;
    this.audioManager.stopListening();
  }
}