import { ConversationManager } from './conversationManager.js';

document.addEventListener('DOMContentLoaded', () => {
  const startButton = document.getElementById('startButton');
  let conversationManager;
  let isActive = false;

  async function initConversation() {
    try {
      conversationManager = new ConversationManager();
      return true;
    } catch (error) {
      console.error('Failed to initialize conversation:', error);
      startButton.textContent = 'Speech Recognition Not Supported';
      startButton.disabled = true;
      return false;
    }
  }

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