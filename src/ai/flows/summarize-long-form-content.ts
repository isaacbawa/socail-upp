'use server';
/**
 * @fileOverview A Genkit flow for summarizing long-form content.
 *
 * - summarizeLongFormContent - A function that handles the content summarization process.
 * - LongFormContentSummaryInput - The input type for the summarizeLongFormContent function.
 * - LongFormContentSummaryOutput - The return type for the summarizeLongFormContent function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const LongFormContentSummaryInputSchema = z.object({
  content: z
    .string()
    .describe('The long-form content (e.g., video transcript, article text) to be summarized.'),
});
export type LongFormContentSummaryInput = z.infer<
  typeof LongFormContentSummaryInputSchema
>;

const LongFormContentSummaryOutputSchema = z.object({
  summary: z.string().describe('A concise summary of the long-form content.'),
});
export type LongFormContentSummaryOutput = z.infer<
  typeof LongFormContentSummaryOutputSchema
>;

const summarizeLongFormContentPrompt = ai.definePrompt({
  name: 'summarizeLongFormContentPrompt',
  input: {schema: LongFormContentSummaryInputSchema},
  output: {schema: LongFormContentSummaryOutputSchema},
  prompt: `You are an AI assistant tasked with summarizing long-form content for distributors on a content platform.
Your goal is to provide a concise and informative summary that quickly communicates the core themes and main points of the content.

Content to summarize:
---
{{{content}}}
---

Please provide a summary that is approximately 3-5 sentences long. Focus on key topics, narrative arc, or main takeaways that a distributor would find useful for creating short-form clips.`,
});

const summarizeLongFormContentFlow = ai.defineFlow(
  {
    name: 'summarizeLongFormContentFlow',
    inputSchema: LongFormContentSummaryInputSchema,
    outputSchema: LongFormContentSummaryOutputSchema,
  },
  async input => {
    const {output} = await summarizeLongFormContentPrompt(input);
    return output!;
  }
);

export async function summarizeLongFormContent(
  input: LongFormContentSummaryInput
): Promise<LongFormContentSummaryOutput> {
  return summarizeLongFormContentFlow(input);
}
