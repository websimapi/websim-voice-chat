export async function getAIResponse(userInput, availableVoices, conversationHistory) {
  try {
    const voiceList = availableVoices.map(voice => ({
      name: voice.name,
      lang: voice.lang,
      voiceURI: voice.voiceURI
    }));

    const response = await fetch('/api/ai_completion', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        prompt: `You are having a natural conversation with a human. Respond naturally and conversationally to what they say.
        Keep in mind the conversation history below to maintain context.

        Previous conversation:
        ${conversationHistory}
        
        Available voices: ${JSON.stringify(voiceList, null, 2)}

        If they mention changing voices, switching voices, or anything related to voice selection:
        1. Look through the available voices list above
        2. Find the best matching voice based on their request
        3. Return the exact voiceURI of the matching voice

        Examples:
        - If they ask for French and there's a "Google français" voice, return that voice's exact URI
        - If they ask for male/female, check the voice names for typical gender indicators
        - If they mention a specific voice name, find the closest match
        
        interface Response {
          reply: string;
          voiceChange?: string | null; // The exact voiceURI from the available voices list
        }

        Example responses:
        {
          "reply": "I've switched to a French voice for you. Comment ça va?",
          "voiceChange": "Google français"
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