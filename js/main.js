import { ConversationManager } from './conversationManager.js';
import { SpeechManager } from './audioUtils.js';

document.addEventListener('DOMContentLoaded', async () => {
  const startButton = document.getElementById('startButton');
  const voiceSelect = document.getElementById('voiceSelect');
  let conversationManager;
  let isActive = false;

  // Initialize speech manager early to load voices
  const speechManager = new SpeechManager();
  
  function populateVoiceList(voices) {
    if (!voices || voices.length === 0) return;
    
    voiceSelect.innerHTML = '';
    voices.forEach(voice => {
      const option = document.createElement('option');
      option.value = voice.voiceURI;
      option.textContent = `${voice.name} (${voice.lang})`;
      voiceSelect.appendChild(option);
    });
  }

  // Initial population of voices
  populateVoiceList(speechManager.getVoices());

  // Listen for voices changed event
  speechSynthesis.onvoiceschanged = () => {
    populateVoiceList(speechManager.getVoices());
  };

  async function initConversation() {
    try {
      conversationManager = new ConversationManager();
      conversationManager.setVoice(voiceSelect.value);
      return true;
    } catch (error) {
      console.error('Failed to initialize conversation:', error);
      startButton.textContent = 'Speech Recognition Not Supported';
      startButton.disabled = true;
      return false;
    }
  }

  voiceSelect.addEventListener('change', (e) => {
    if (conversationManager) {
      conversationManager.setVoice(e.target.value);
    }
  });

  startButton.addEventListener('click', async () => {
    try {
      if (!isActive) {
        if (!conversationManager && !(await initConversation())) {
          return;
        }
        isActive = true;
        startButton.textContent = 'Stop Conversation';
        await conversationManager.start();
      } else {
        isActive = false;
        startButton.textContent = 'Start Conversation';
        conversationManager.stop();
      }
    } catch (error) {
      console.error('Error handling button click:', error);
      startButton.textContent = 'Error - Try Again';
      isActive = false;
    }
  });
});