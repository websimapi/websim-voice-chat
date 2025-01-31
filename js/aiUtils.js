export async function getAIResponse(userInput) {
  try {
    const response = await fetch('/api/ai_completion', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        prompt: `You are having a natural conversation with a human. Respond naturally and conversationally to what they say.
        Keep responses relatively brief and casual, as if in a real conversation.
        
        <typescript-interface>
        interface Response {
          reply: string;
        }
        </typescript-interface>
        
        <example>
        {
          "reply": "That's really interesting! I've always found space exploration fascinating too. What got you interested in astronomy?"
        }
        </example>`,
        data: userInput
      }),
    });
    
    const data = await response.json();
    return data.reply;
  } catch (error) {
    console.error('Error fetching AI response:', error);
    return 'I apologize, but I seem to be having trouble processing right now. Could you please try again?';
  }
}