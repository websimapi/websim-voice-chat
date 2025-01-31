import { AudioManager, SpeechManager } from './audioUtils.js';
import { getAIResponse } from './aiUtils.js';

export class ConversationManager {
  constructor() {
    try {
      this.audioManager = new AudioManager();
      this.speechManager = new SpeechManager();
      this.isConversing = false;
    } catch (error) {
      console.error('Failed to initialize conversation manager:', error);
      throw error;
    }
  }

  setVoice(voiceURI) {
    this.speechManager.setVoice(voiceURI);
  }

  getVoices() {
    return this.speechManager.getVoices();
  }

  async start() {
    try {
      this.isConversing = true;
      await this.startListening();
    } catch (error) {
      console.error('Error starting conversation:', error);
      this.stop();
    }
  }

  async startListening() {
    if (!this.isConversing) return;
    
    try {
      this.audioManager.startListening(async (speech) => {
        if (!speech || !this.isConversing) return;

        try {
          // Get AI response
          const response = await getAIResponse(speech);
          if (!response || !response.reply) return;

          // Handle voice change if requested
          if (response.voiceChange) {
            const voices = this.getVoices();
            const requestedVoice = voices.find(v => 
              v.name.toLowerCase().includes(response.voiceChange.toLowerCase()) ||
              v.voiceURI.toLowerCase().includes(response.voiceChange.toLowerCase())
            );
            if (requestedVoice) {
              this.setVoice(requestedVoice.voiceURI);
            }
          }

          // Split into sentences
          const sentences = response.reply.match(/[^.!?]+[.!?]+/g) || [response.reply];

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
        } catch (error) {
          console.error('Error processing speech:', error);
          if (this.isConversing) {
            this.startListening();
          }
        }
      });
    } catch (error) {
      console.error('Error in startListening:', error);
    }
  }

  stop() {
    this.isConversing = false;
    this.audioManager.stopListening();
  }
}