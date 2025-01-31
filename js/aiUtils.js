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
        If they mention changing voices or switching voices, extract the voice name or type they want to switch to and include it in the response.
        Keep responses relatively brief and casual, as if in a real conversation.
        
        interface Response {
          reply: string;
          voiceChange?: string | null; // Include the requested voice change if mentioned
        }
        
        {
          "reply": "I'll switch to a different voice for you! Let me know how this sounds.",
          "voiceChange": "Microsoft David"
        }
        `,
        data: userInput
      }),
    });
    
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching AI response:', error);
    return {
      reply: 'I apologize, but I seem to be having trouble processing right now. Could you please try again?',
      voiceChange: null
    };
  }
}