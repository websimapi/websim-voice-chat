export class AudioManager {
  constructor() {
    // Check if SpeechRecognition is supported and properly initialize it
    if (!window.SpeechRecognition && !window.webkitSpeechRecognition) {
      throw new Error('Speech recognition is not supported in this browser');
    }
    
    const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    this.speechRecognition = new SpeechRecognitionAPI();
    
    // Configure speech recognition
    this.speechRecognition.continuous = true;
    this.speechRecognition.interimResults = true;
    this.speechRecognition.lang = 'en-US'; // Set language explicitly
    
    this.isListening = false;
    this.silenceTimer = null;
    this.currentSpeech = '';
    this.silenceThreshold = 1500; // 1.5 seconds of silence
  }

  startListening(onSpeechEnd) {
    if (!this.speechRecognition) {
      console.error('Speech recognition not initialized');
      return;
    }

    try {
      this.isListening = true;
      this.speechRecognition.start();

      this.speechRecognition.onresult = (event) => {
        if (!event || !event.results) return;
        
        clearTimeout(this.silenceTimer);
        
        let finalTranscript = '';
        let interimTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i] && event.results[i][0]) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalTranscript += transcript;
            } else {
              interimTranscript += transcript;
            }
          }
        }

        this.currentSpeech = finalTranscript || interimTranscript;

        // Reset silence timer
        this.silenceTimer = setTimeout(() => {
          if (this.currentSpeech.trim()) {
            onSpeechEnd(this.currentSpeech.trim());
            this.currentSpeech = '';
          }
        }, this.silenceThreshold);
      };

      this.speechRecognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
      };

      this.speechRecognition.onend = () => {
        // Restart if we're still supposed to be listening
        if (this.isListening) {
          this.speechRecognition.start();
        }
      };
    } catch (error) {
      console.error('Error starting speech recognition:', error);
    }
  }

  stopListening() {
    if (!this.speechRecognition) return;
    
    this.isListening = false;
    try {
      this.speechRecognition.stop();
    } catch (error) {
      console.error('Error stopping speech recognition:', error);
    }
  }
}

export class SpeechManager {
  constructor() {
    if (!window.speechSynthesis) {
      throw new Error('Speech synthesis is not supported in this browser');
    }
    this.synth = window.speechSynthesis;
    this.speaking = false;
    this.currentVoice = null;
    this.voices = [];
    
    // Initial voices load attempt
    this.loadVoices();
    
    // Handle voice changes and ensure proper loading on different devices
    window.speechSynthesis.onvoiceschanged = () => {
      this.loadVoices();
    };
  }

  loadVoices() {
    // Cancel any ongoing speech to ensure fresh voice list
    this.synth.cancel();
    
    // Get available voices and do thorough validation
    const rawVoices = this.synth.getVoices();
    
    // More thorough filtering of voices
    this.voices = rawVoices.filter(voice => {
      // Basic validation
      if (!voice || !voice.voiceURI || !voice.name || !voice.lang) {
        return false;
      }

      // Test if the voice is actually supported
      try {
        const testUtterance = new SpeechSynthesisUtterance('test');
        testUtterance.voice = voice;
        // Some mobile devices may list voices they don't actually support
        // This additional check helps filter those out
        return testUtterance.voice === voice;
      } catch (e) {
        return false;
      }
    });
    
    // Additional mobile-specific filtering
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    if (isMobile) {
      // On mobile, prefer native voices and filter out potentially unsupported ones
      this.voices = this.voices.filter(voice => {
        // Keep native voices
        if (voice.localService) return true;
        // Keep well-known supported voices
        if (voice.name.includes('Google') || voice.name.includes('Apple')) return true;
        // Filter out potentially problematic voices
        return !voice.name.includes('Microsoft') && !voice.name.includes('Remote');
      });
    }

    // If no voices are available after filtering, try to get at least the default voice
    if (this.voices.length === 0) {
      const defaultVoice = this.synth.getVoices().find(v => v.default);
      if (defaultVoice) {
        this.voices = [defaultVoice];
      }
    }
    
    // Dispatch event with filtered voices
    window.dispatchEvent(new CustomEvent('voicesloaded', {
      detail: { voices: this.voices }
    }));
  }

  setVoice(voiceURI) {
    // Get fresh list of actually available voices
    const currentVoices = this.getVoices();
    
    const voice = currentVoices.find(v => v.voiceURI === voiceURI);
    if (voice) {
      // Test the voice before setting it
      try {
        const testUtterance = new SpeechSynthesisUtterance('test');
        testUtterance.voice = voice;
        if (testUtterance.voice === voice) {
          this.currentVoice = voice;
          // Cancel any ongoing speech when voice changes
          this.synth.cancel();
        }
      } catch (e) {
        console.warn(`Voice ${voiceURI} failed validation, falling back to default`);
        this.currentVoice = currentVoices[0];
      }
    } else {
      console.warn(`Voice ${voiceURI} not found, falling back to default`);
      this.currentVoice = currentVoices[0];
    }
  }

  getVoices() {
    // Always return fresh, thoroughly filtered list of voices
    const currentVoices = this.synth.getVoices().filter(voice => {
      if (!voice || !voice.voiceURI || !voice.name || !voice.lang) {
        return false;
      }
      
      try {
        const testUtterance = new SpeechSynthesisUtterance('test');
        testUtterance.voice = voice;
        return testUtterance.voice === voice;
      } catch (e) {
        return false;
      }
    });

    // Apply mobile-specific filtering if needed
    if (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) {
      return currentVoices.filter(voice => 
        voice.localService || 
        voice.name.includes('Google') || 
        voice.name.includes('Apple')
      );
    }

    return currentVoices;
  }

  async speak(text) {
    if (!text || !this.synth) return Promise.resolve();

    return new Promise((resolve) => {
      // Cancel any ongoing speech
      this.synth.cancel();
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1;
      utterance.pitch = 1;
      utterance.volume = 1;
      
      // Use current voice if set, otherwise use system default
      if (this.currentVoice) {
        utterance.voice = this.currentVoice;
        utterance.lang = this.currentVoice.lang;
      }

      utterance.onend = () => {
        this.speaking = false;
        resolve();
      };

      utterance.onerror = (event) => {
        console.error('Speech synthesis error:', event);
        this.speaking = false;
        resolve();
      };

      this.speaking = true;
      this.synth.speak(utterance);
    });
  }

  isSpeaking() {
    return this.speaking;
  }
}