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
    
    // Remove previous image if it exists
    if (this.currentImageId) {
      const oldImg = document.getElementById(this.currentImageId);
      if (oldImg) oldImg.remove();
    }

    // Create and add new image element
    const img = document.createElement('img');
    this.currentImageId = this.generateUniqueImageId();
    img.id = this.currentImageId;
    img.className = 'generated-image';
    img.alt = prompt;
    img.src = `data:text/plain,${encodeURIComponent(prompt)}`;
    container.appendChild(img);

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

  addToHistory(speaker, text, artifact = null) {
    // Add artifact to history if provided
    const entry = {
      speaker,
      text,
      timestamp: Date.now()
    };
    
    if (artifact) {
      entry.artifact = artifact;
    }
    
    this.conversationHistory.push(entry);
    
    let totalChars = 0;
    const maxChars = 1000;
    
    for (let i = this.conversationHistory.length - 1; i >= 0; i--) {
      totalChars += this.conversationHistory[i].text.length;
      // Add artifact code length to total if it exists
      if (this.conversationHistory[i].artifact) {
        totalChars += JSON.stringify(this.conversationHistory[i].artifact).length;
      }
      if (totalChars > maxChars) {
        this.conversationHistory = this.conversationHistory.slice(i + 1);
        break;
      }
    }
  }

  getHistoryContext() {
    return this.conversationHistory.map(entry => {
      let text = `${entry.speaker}: ${entry.text}`;
      if (entry.artifact) {
        text += `\nCode Artifact:\n${JSON.stringify(entry.artifact, null, 2)}`;
      }
      return text;
    }).join('\n');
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

  createArtifact(code) {
    const container = document.getElementById('artifactContainer');
    
    // Create shadow DOM for isolation
    container.innerHTML = '';
    const shadow = container.attachShadow({ mode: 'closed' });
    
    // Create wrapper for artifact content
    const wrapper = document.createElement('div');
    wrapper.className = 'artifact-wrapper';
    
    // Add base styles to shadow DOM for basic layout
    const baseStyles = document.createElement('style');
    baseStyles.textContent = `
      .artifact-wrapper {
        width: 100%;
        height: 100%;
        position: relative;
        overflow: hidden;
      }
      * { box-sizing: border-box; }
    `;
    
    // Add custom CSS
    if (code.CSS) {
      const style = document.createElement('style');
      style.textContent = code.CSS;
      shadow.appendChild(style);
    }
    
    // Add HTML
    if (code.HTML) {
      wrapper.innerHTML = code.HTML;
    }
    
    // Add everything to shadow DOM
    shadow.appendChild(baseStyles);
    shadow.appendChild(wrapper);
    
    // Add JavaScript if present
    if (code.JS && code.JS !== '// No JavaScript needed for this example') {
      const script = document.createElement('script');
      // Create closure to contain variables
      script.text = `(function() { ${code.JS} })();`;
      shadow.appendChild(script);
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

          // Add response to history, including code artifact if present
          this.addToHistory(
            'Assistant', 
            response.reply,
            response.generateCode ? response.code : null
          );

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

          // Handle code generation if requested
          if (response.generateCode && response.code) {
            this.createArtifact(response.code);
          }

          // Handle image generation if requested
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