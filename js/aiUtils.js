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
        
        If they mention changing voices, switching voices, or anything related to voice selection, carefully extract the voice name/type they want and include it in voiceChange. Pay attention to any specific voice names or descriptions they provide.

        Examples of voice change requests:
        - "Switch to a male voice" -> voiceChange: "male"
        - "Can you use Microsoft David?" -> voiceChange: "Microsoft David"
        - "Change to a British accent" -> voiceChange: "British"
        
        Keep responses relatively brief and casual, as if in a real conversation.
        
        interface Response {
          reply: string;
          voiceChange?: string | null; // The requested voice change if mentioned, null otherwise
        }

        Example responses:
        {
          "reply": "I've switched to a different voice for you. How's this one?",
          "voiceChange": "Microsoft David"
        }
        
        {
          "reply": "I love talking about movies too! What's your favorite genre?",
          "voiceChange": null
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