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
    } catch (error) {
      console.error('Failed to initialize conversation manager:', error);
      throw error;
    }
  }

  generateUniqueImageId() {
    return `img-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  async generateImage(prompt) {
    const container = document.querySelector('.container');
    
    // Remove previous image container if it exists
    if (this.currentImageId) {
      const oldContainer = document.getElementById(`container-${this.currentImageId}`);
      if (oldContainer) oldContainer.remove();
    }

    // Create image container
    const imageContainer = document.createElement('div');
    imageContainer.className = 'image-container';
    this.currentImageId = this.generateUniqueImageId();
    imageContainer.id = `container-${this.currentImageId}`;

    // Create image element
    const img = document.createElement('img');
    img.id = this.currentImageId;
    img.className = 'generated-image';
    img.alt = prompt;
    img.src = `data:text/plain,${encodeURIComponent(prompt)}`;

    // Create download button with icon
    const downloadButton = document.createElement('button');
    downloadButton.className = 'download-button';
    
    // Create SVG icon
    const svgIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svgIcon.setAttribute('class', 'download-icon');
    svgIcon.setAttribute('viewBox', '0 0 24 24');
    svgIcon.setAttribute('fill', 'currentColor');
    
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z');
    
    svgIcon.appendChild(path);
    downloadButton.appendChild(svgIcon);
    downloadButton.appendChild(document.createTextNode('Download'));

    // Add download functionality
    downloadButton.addEventListener('click', () => {
      if (img.src.startsWith('http')) {
        const link = document.createElement('a');
        link.href = img.src;
        link.download = `generated-image-${Date.now()}.png`;
        link.click();
      }
    });

    // Add elements to container
    imageContainer.appendChild(img);
    imageContainer.appendChild(downloadButton);
    container.appendChild(imageContainer);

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
        img.src = data.imageUrl;
      }
    } catch (error) {
      console.error('Error generating image:', error);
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