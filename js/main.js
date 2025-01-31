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
    
    // Sort voices by language and name for better organization
    const sortedVoices = [...voices].sort((a, b) => {
      // Prioritize native voices first
      if (a.localService !== b.localService) {
        return a.localService ? -1 : 1;
      }
      // Then sort by language
      if (a.lang !== b.lang) {
        return a.lang.localeCompare(b.lang);
      }
      // Finally sort by name
      return a.name.localeCompare(b.name);
    });

    sortedVoices.forEach(voice => {
      const option = document.createElement('option');
      option.value = voice.voiceURI;
      // Format name to show language code and voice name
      const langCode = voice.lang.split('-')[0].toUpperCase();
      const localBadge = voice.localService ? '📱 ' : '';
      option.textContent = `${localBadge}[${langCode}] ${voice.name}`;
      voiceSelect.appendChild(option);
    });
    
    // Set initial selected voice - prefer default or first local voice
    if (sortedVoices.length > 0) {
      const defaultVoice = sortedVoices.find(v => v.default) || 
                          sortedVoices.find(v => v.localService) ||
                          sortedVoices[0];
      voiceSelect.value = defaultVoice.voiceURI;
      speechManager.setVoice(defaultVoice.voiceURI);
    }

    // Force a layout update to ensure proper rendering on mobile
    voiceSelect.style.display = 'none';
    voiceSelect.offsetHeight; // Force reflow
    voiceSelect.style.display = '';
  }

  // Listen for voices loaded event
  window.addEventListener('voicesloaded', (event) => {
    if (event.detail && event.detail.voices) {
      populateVoiceList(event.detail.voices);
    }
  });

  // Initial population of voices with a slight delay to ensure voices are loaded
  setTimeout(() => {
    const initialVoices = speechManager.getVoices();
    if (initialVoices.length > 0) {
      populateVoiceList(initialVoices);
    }
  }, 100);

  async function initConversation() {
    try {
      conversationManager = new ConversationManager();
      // Set initial voice from select element
      if (voiceSelect.value) {
        conversationManager.setVoice(voiceSelect.value);
      }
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
    } else {
      speechManager.setVoice(e.target.value);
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