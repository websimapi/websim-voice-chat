import { AudioManager, SpeechManager } from './audioUtils.js';
import { getAIResponse } from './aiUtils.js';

export class ConversationManager {
  constructor() {
    try {
      this.audioManager = new AudioManager();
      this.speechManager = new SpeechManager();
      this.isConversing = false;
      this.conversationHistory = [];
      this.currentImageId = null;
      this.imageGenerator = null;
      this.imageContainer = null;
      this.setupImageElements();
    } catch (error) {
      console.error('Failed to initialize conversation manager:', error);
      throw error;
    }
  }

  setupImageElements() {
    // Create hidden image element for generation
    this.imageGenerator = document.createElement('img');
    this.imageGenerator.className = 'image-generator';
    
    // Create div for displaying the final image
    this.imageContainer = document.createElement('div');
    this.imageContainer.className = 'generated-image-container';
    
    // Add both to the container
    const container = document.querySelector('.container');
    container.appendChild(this.imageGenerator);
    container.appendChild(this.imageContainer);

    // Listen for when the generator image loads
    this.imageGenerator.addEventListener('load', () => {
      if (this.imageGenerator.src.startsWith('http')) {
        // Update the display div with the new image
        this.imageContainer.style.backgroundImage = `url(${this.imageGenerator.src})`;
        this.imageContainer.classList.add('visible');
      }
    });
  }

  generateUniqueImageId() {
    return `img-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  async generateImage(prompt) {
    // Reset current display
    this.imageContainer.style.backgroundImage = 'none';
    this.imageContainer.classList.remove('visible');
    
    // Set the generator image source to the prompt initially
    this.imageGenerator.src = `data:text/plain,${encodeURIComponent(prompt)}`;
    this.imageGenerator.alt = prompt;

    try {
      const response = await fetch('/api/generate_image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt }),
      });

      if (!response.ok) throw new Error('Image generation failed');
      
      const data = await response.json();
      if (data.imageUrl) {
        this.imageGenerator.src = data.imageUrl;
      }
    } catch (error) {
      console.error('Error generating image:', error);
      this.imageContainer.classList.remove('visible');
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
    
    let match = voices.find(v => 
      v.name.toLowerCase() === request.toLowerCase() ||
      v.voiceURI.toLowerCase() === request.toLowerCase()
    );
    
    if (!match) {
      match = voices.find(v => 
        searchTerms.every(term =>
          v.name.toLowerCase().includes(term) ||
          v.voiceURI.toLowerCase().includes(term)
        )
      );
    }
    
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
          
          const response = await getAIResponse(speech, this.getVoices(), this.getHistoryContext());
          if (!response || !response.reply) return;

          this.addToHistory('Assistant', response.reply);

          if (response.voiceChange) {
            this.setVoice(response.voiceChange);
            const voiceSelect = document.getElementById('voiceSelect');
            if (voiceSelect) {
              voiceSelect.value = response.voiceChange;
            }
          }

          const sentences = response.reply.match(/[^.!?]+[.!?]+/g) || [response.reply];

          this.audioManager.stopListening();

          // Speak all sentences first
          for (const sentence of sentences) {
            if (!this.isConversing) break;
            await this.speechManager.speak(sentence.trim());
            await new Promise(resolve => setTimeout(resolve, 300)); 
          }

          // Only generate image after speaking is complete
          if (response.generateImage && response.imagePrompt && this.isConversing) {
            await this.generateImage(response.imagePrompt);
          }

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