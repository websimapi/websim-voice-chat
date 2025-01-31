import { ConversationManager } from './conversationManager.js';

document.addEventListener('DOMContentLoaded', () => {
  const startButton = document.getElementById('startButton');
  const voiceSelect = document.getElementById('voiceSelect');
  let conversationManager;
  let isActive = false;

  async function initConversation() {
    try {
      conversationManager = new ConversationManager();
      await loadVoices(); 
      return true;
    } catch (error) {
      console.error('Failed to initialize conversation:', error);
      startButton.textContent = 'Speech Recognition Not Supported';
      startButton.disabled = true;
      return false;
    }
  }

  async function loadVoices() {
    let voices = conversationManager.getVoices();
    
    if (!voices.length) {
      voices = await new Promise(resolve => {
        window.speechSynthesis.onvoiceschanged = () => {
          const voices = conversationManager.getVoices();
          resolve(voices);
        };
      });
    }

    populateVoiceList(voices);
  }

  function populateVoiceList(voices) {
    voiceSelect.innerHTML = '';
    const englishVoices = voices.filter(voice => voice.lang.includes('en'));
    
    englishVoices.forEach(voice => {
      const option = document.createElement('option');
      option.value = voice.voiceURI;
      option.textContent = voice.name;
      voiceSelect.appendChild(option);
    });

    const preferredVoices = ['Daniel', 'Samantha', 'David'];
    const defaultVoice = englishVoices.find(voice => 
      preferredVoices.some(preferred => voice.name.includes(preferred))
    ) || englishVoices[0];

    if (defaultVoice) {
      voiceSelect.value = defaultVoice.voiceURI;
      conversationManager.setVoice(defaultVoice.voiceURI);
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