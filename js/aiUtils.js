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

        If the user asks you to modify, update, or expand existing code:
        1. Look through the conversation history for the most recent code artifact
        2. Build upon that code while maintaining its core functionality
        3. Include all previous code with your modifications clearly marked

        If the user asks you to generate, create, show, or draw an image:
        1. Create a detailed image prompt that would work well with image generation
        2. Set generateImage to true and provide the detailed prompt

        If the user asks you to create code, generate a demo, or show an example:
        1. Create the necessary HTML, CSS, and JavaScript code
        2. Set generateCode to true and provide the code in the specified format
        3. All code must be properly escaped to work within JSON strings
        4. Use string escaping for quotes and special characters

        Previous conversation (including code artifacts):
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
          generateCode?: boolean;
          code?: {
            HTML: string;
            CSS: string;
            JS: string;
          };
        }

        Example responses:
        {
          "reply": "I'll create a serene nature scene for you. Here's a beautiful mountain landscape.",
          "voiceChange": null,
          "generateImage": true,
          "imagePrompt": "A majestic mountain landscape at sunset, snow-capped peaks reflecting golden light, with a crystal clear lake in the foreground and pine trees dotting the shoreline, photorealistic style"
        }
        
        {
          "reply": "I'll modify the bouncing ball animation to add a trail effect.",
          "generateCode": true,
          "code": {
            "HTML": "<div class=\\"ball\\"></div><div class=\\"trail\\"></div>",
            "CSS": ".ball { width: 50px; height: 50px; background: red; border-radius: 50%; animation: bounce 1s infinite; }\\n.trail { ... }\\n@keyframes bounce { ... }",
            "JS": "// Updated animation code..."
          }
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
      generateImage: false,
      generateCode: false
    };
  }
}