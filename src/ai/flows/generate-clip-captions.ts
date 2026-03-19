'use server';
/**
 * @fileOverview A Genkit flow for automatically generating accurate, editable captions for video clips.
 *
 * - generateClipCaptions - A function that handles the caption generation process.
 * - GenerateClipCaptionsInput - The input type for the generateClipCaptions function.
 - GenerateClipCaptionsOutput - The return type for the generateClipCaptions function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GenerateClipCaptionsInputSchema = z.object({
  videoDataUri: z
    .string()
    .describe(
      "The video content as a data URI that must include a MIME type (e.g., 'video/mp4') and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    )
});
export type GenerateClipCaptionsInput = z.infer<typeof GenerateClipCaptionsInputSchema>;

const GenerateClipCaptionsOutputSchema = z.object({
  captions: z.string().describe('The automatically generated, editable captions for the video clip.')
});
export type GenerateClipCaptionsOutput = z.infer<typeof GenerateClipCaptionsOutputSchema>;

export async function generateClipCaptions(
  input: GenerateClipCaptionsInput
): Promise<GenerateClipCaptionsOutput> {
  return generateClipCaptionsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateClipCaptionsPrompt',
  input: { schema: GenerateClipCaptionsInputSchema },
  output: { schema: GenerateClipCaptionsOutputSchema },
  prompt: `You are an expert transcriber and caption generator. Your task is to analyze the provided video content and generate accurate, editable captions from the spoken dialogue.\n  \n  Focus on clarity, correctness, and natural flow. Do not include timestamps. Provide the complete captions as a single block of text.\n\n  Video: {{media url=videoDataUri}}`
});

const generateClipCaptionsFlow = ai.defineFlow(
  {
    name: 'generateClipCaptionsFlow',
    inputSchema: GenerateClipCaptionsInputSchema,
    outputSchema: GenerateClipCaptionsOutputSchema
  },
  async (input) => {
    const { output } = await prompt(input);
    if (!output) {
      throw new Error('Failed to generate captions: LLM output was empty.');
    }
    return output;
  }
);
