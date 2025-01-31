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
    this.audioManager.startListening(async (speech) => {
      if (!this.isConversing) return;
      
      // Temporary pause listening while processing
      this.audioManager.stopListening();

      // Get AI response
      const response = await getAIResponse(speech);

      // Split response into sentences for natural pausing
      const sentences = response.match(/[^.!?]+[.!?]+/g) || [response];

      // Speak each sentence with natural pauses
      for (const sentence of sentences) {
        if (!this.isConversing) break;
        await this.speechManager.speak(sentence.trim());
        await new Promise(resolve => setTimeout(resolve, 300)); // Brief pause between sentences
      }

      // Resume listening if still conversing
      if (this.isConversing) {
        this.audioManager.startListening((speech) => this.handleSpeech(speech));
      }
    });
  }

  async handleSpeech(speech) {
    if (!this.isConversing) return;
    
    // Handle the same logic as in start()
    this.audioManager.stopListening();
    const response = await getAIResponse(speech);
    const sentences = response.match(/[^.!?]+[.!?]+/g) || [response];
    
    for (const sentence of sentences) {
      if (!this.isConversing) break;
      await this.speechManager.speak(sentence.trim());
      await new Promise(resolve => setTimeout(resolve, 300));
    }
    
    if (this.isConversing) {
      this.audioManager.startListening((speech) => this.handleSpeech(speech));
    }
  }

  stop() {
    this.isConversing = false;
    this.audioManager.stopListening();
  }
}