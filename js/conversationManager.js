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

  async start() {
    try {
      this.isConversing = true;
      await this.startListening();
    } catch (error) {
      console.error('Error starting conversation:', error);
      this.stop();
    }
  }

  async handleVoiceCommand(response) {
    if (!response.voiceCommand) return response.reply;

    if (response.voiceCommand.type === 'list') {
      const voices = this.speechManager.getVoiceList();
      const voiceList = voices.map(v => `${v.name} (${v.lang})`).join(', ');
      return response.reply.replace('[LIST_VOICES]', voiceList);
    } 
    else if (response.voiceCommand.type === 'change' && response.voiceCommand.voice) {
      const success = this.speechManager.setVoice(response.voiceCommand.voice);
      if (success) {
        return response.reply.replace('[REQUESTED_VOICE]', response.voiceCommand.voice);
      } else {
        return `I couldn't find a voice matching "${response.voiceCommand.voice}". Would you like me to list the available voices?`;
      }
    }

    return response.reply;
  }

  async startListening() {
    if (!this.isConversing) return;
    
    try {
      this.audioManager.startListening(async (speech) => {
        if (!speech || !this.isConversing) return;

        try {
          // Get AI response
          const response = await getAIResponse(speech);
          if (!response) return;

          // Handle any voice commands and get final response text
          const finalResponse = await this.handleVoiceCommand(response);
          if (!finalResponse) return;

          // Split into sentences
          const sentences = finalResponse.match(/[^.!?]+[.!?]+/g) || [finalResponse];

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