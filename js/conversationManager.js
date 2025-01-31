import { AudioManager, SpeechManager } from './audioUtils.js';
import { getAIResponse } from './aiUtils.js';

export class ConversationManager {
  constructor() {
    try {
      this.audioManager = new AudioManager();
      this.speechManager = new SpeechManager();
      this.isConversing = false;
      this.conversationHistory = [];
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

  addToHistory(speaker, text) {
    this.conversationHistory.push({ speaker, text, timestamp: Date.now() });
    // Keep only the most recent messages that total less than 1000 characters
    let totalChars = 0;
    const maxChars = 1000;
    
    for (let i = this.conversationHistory.length - 1; i >= 0; i--) {
      totalChars += this.conversationHistory[i].text.length;
      if (totalChars > maxChars) {
        this.conversationHistory = this.conversationHistory.slice(i + 1);
        break;
      }
    }
  }

  getHistoryContext() {
    return this.conversationHistory.map(entry => 
      `${entry.speaker}: ${entry.text}`
    ).join('\n');
  }

  findBestMatchingVoice(request) {
    const voices = this.getVoices();
    const searchTerms = request.toLowerCase().split(' ');
    
    // First try exact match
    let match = voices.find(v => 
      v.name.toLowerCase() === request.toLowerCase() ||
      v.voiceURI.toLowerCase() === request.toLowerCase()
    );
    
    // If no exact match, try partial match with all search terms
    if (!match) {
      match = voices.find(v => 
        searchTerms.every(term =>
          v.name.toLowerCase().includes(term) ||
          v.voiceURI.toLowerCase().includes(term)
        )
      );
    }
    
    // If still no match, try matching any of the search terms
    if (!match) {
      match = voices.find(v => 
        searchTerms.some(term =>
          v.name.toLowerCase().includes(term) ||
          v.voiceURI.toLowerCase().includes(term)
        )
      );
    }
    
    return match;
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
          this.addToHistory('User', speech);
          
          // Get AI response with available voices and conversation history
          const response = await getAIResponse(speech, this.getVoices(), this.getHistoryContext());
          if (!response || !response.reply) return;

          this.addToHistory('Assistant', response.reply);

          // Handle voice change if requested
          if (response.voiceChange) {
            this.setVoice(response.voiceChange);
            // Update the select element to reflect the voice change
            const voiceSelect = document.getElementById('voiceSelect');
            if (voiceSelect) {
              voiceSelect.value = response.voiceChange;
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