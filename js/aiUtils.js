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
        You can also handle voice-related commands:
        - If they ask about available voices, respond with "Here are the available voices: [LIST_VOICES]"
        - If they ask to change the voice, respond with "Changing voice to: [REQUESTED_VOICE]"
        Keep responses relatively brief and casual, as if in a real conversation.
        
        interface Response {
          reply: string;
          voiceCommand?: {
            type: "list" | "change";
            voice?: string;
          }
        }
        
        {
          "reply": "I'll show you what voices I can use! Here are the available voices: [LIST_VOICES]",
          "voiceCommand": {
            "type": "list"
          }
        }`,
        data: userInput
      }),
    });
    
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching AI response:', error);
    return {
      reply: 'I apologize, but I seem to be having trouble processing right now. Could you please try again?'
    };
  }
}