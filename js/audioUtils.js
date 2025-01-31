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
    this.loadVoices();
  }

  loadVoices() {
    // Get the available voices
    const allVoices = this.synth.getVoices();
    // Filter voices to only include reliable ones
    this.voices = allVoices.filter(voice => {
      // Keep local voices and specifically supported cloud voices
      const isLocal = !voice.localService;
      const isGoogleVoice = voice.name.includes('Google');
      const isMicrosoftVoice = voice.name.includes('Microsoft');
      
      // Additional checks for mobile compatibility
      const isDefaultVoice = voice.default;
      const hasValidLang = voice.lang && voice.lang.length > 0;
      
      return (isLocal || isGoogleVoice || isMicrosoftVoice) && 
             hasValidLang && 
             voice.voiceURI && 
             (isDefaultVoice || voice.name.length > 0);
    });
    
    // If voices aren't loaded yet, wait for them
    if (this.voices.length === 0) {
      window.speechSynthesis.addEventListener('voiceschanged', () => {
        const allVoices = this.synth.getVoices();
        this.voices = allVoices.filter(voice => {
          const isLocal = !voice.localService;
          const isGoogleVoice = voice.name.includes('Google');
          const isMicrosoftVoice = voice.name.includes('Microsoft');
          
          const isDefaultVoice = voice.default;
          const hasValidLang = voice.lang && voice.lang.length > 0;
          
          return (isLocal || isGoogleVoice || isMicrosoftVoice) && 
                 hasValidLang && 
                 voice.voiceURI && 
                 (isDefaultVoice || voice.name.length > 0);
        });
      });
    }
  }

  setVoice(voiceURI) {
    const voice = this.voices.find(v => v.voiceURI === voiceURI);
    if (voice) {
      this.currentVoice = voice;
    }
  }

  getVoices() {
    return this.voices;
  }

  async speak(text) {
    if (!text || !this.synth) return Promise.resolve();

    return new Promise((resolve) => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1;
      utterance.pitch = 1;
      utterance.volume = 1;
      utterance.lang = 'en-US';
      
      if (this.currentVoice) {
        utterance.voice = this.currentVoice;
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