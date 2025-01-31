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

        If the user asks you to generate, create, show, or draw an image, or anything related to visual creation:
        1. Create a detailed image prompt that would work well with image generation
        2. Set generateImage to true and provide the detailed prompt

        Previous conversation:
        ${conversationHistory}
        
        Available voices: ${JSON.stringify(voiceList, null, 2)}

        If they mention changing voices, switching voices, or anything related to voice selection:
        1. Look through the available voices list above
        2. Find the best matching voice based on their request
        3. Return the exact voiceURI of the matching voice

        interface Response {
          reply: string;
          voiceChange?: string | null;
          generateImage?: boolean;
          imagePrompt?: string;
        }

        Example responses:
        {
          "reply": "I'll create a serene nature scene for you. Here's a beautiful mountain landscape.",
          "voiceChange": null,
          "generateImage": true,
          "imagePrompt": "A majestic mountain landscape at sunset, snow-capped peaks reflecting golden light, with a crystal clear lake in the foreground and pine trees dotting the shoreline, photorealistic style"
        }
        
        {
          "reply": "I've switched to a French voice for you. Comment ça va?",
          "voiceChange": "Google français",
          "generateImage": false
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
      voiceChange: null,
      generateImage: false
    };
  }
}