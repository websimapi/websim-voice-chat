import { ConversationManager } from './conversationManager.js';

document.addEventListener('DOMContentLoaded', () => {
  const startButton = document.getElementById('startButton');
  const voiceSelect = document.getElementById('voiceSelect');
  let conversationManager;
  let isActive = false;

  async function initConversation() {
    try {
      conversationManager = new ConversationManager();
      
      // Wait a bit for voices to load
      setTimeout(() => {
        const voices = conversationManager.getVoices();
        populateVoiceList(voices);
      }, 100);
      
      return true;
    } catch (error) {
      console.error('Failed to initialize conversation:', error);
      startButton.textContent = 'Speech Recognition Not Supported';
      startButton.disabled = true;
      return false;
    }
  }

  function populateVoiceList(voices) {
    voiceSelect.innerHTML = '';
    voices.forEach(voice => {
      const option = document.createElement('option');
      option.value = voice.voiceURI;
      option.textContent = `${voice.name} (${voice.lang})`;
      voiceSelect.appendChild(option);
    });

    // Set initial voice
    if (voices.length > 0) {
      conversationManager.setVoice(voices[0].voiceURI);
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
        startButton.textContent = 'Click to Start Conversation';
        conversationManager.stop();
      }
    } catch (error) {
      console.error('Error handling button click:', error);
      startButton.textContent = 'Error - Try Again';
      isActive = false;
    }
  });
});