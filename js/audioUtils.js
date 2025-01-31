export class AudioManager {
  constructor() {
    this.speechRecognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
    this.speechRecognition.continuous = true;
    this.speechRecognition.interimResults = true;
    this.isListening = false;
    this.silenceTimer = null;
    this.currentSpeech = '';
    this.silenceThreshold = 1500; // 1.5 seconds of silence
  }

  startListening(onSpeechEnd) {
    this.isListening = true;
    this.speechRecognition.start();

    this.speechRecognition.onresult = (event) => {
      clearTimeout(this.silenceTimer);
      
      let finalTranscript = '';
      let interimTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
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
  }

  stopListening() {
    this.isListening = false;
    this.speechRecognition.stop();
  }
}

export class SpeechManager {
  constructor() {
    this.synth = window.speechSynthesis;
    this.speaking = false;
  }

  async speak(text) {
    return new Promise((resolve) => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1;
      utterance.pitch = 1;
      utterance.volume = 1;
      
      utterance.onend = () => {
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