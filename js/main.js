import { ConversationManager } from './conversationManager.js';

document.addEventListener('DOMContentLoaded', () => {
  const startButton = document.getElementById('startButton');
  const conversationManager = new ConversationManager();
  let isActive = false;

  startButton.addEventListener('click', () => {
    if (!isActive) {
      isActive = true;
      startButton.textContent = 'Stop Conversation';
      conversationManager.start();
    } else {
      isActive = false;
      startButton.textContent = 'Click to Start Conversation';
      conversationManager.stop();
    }
  });
});