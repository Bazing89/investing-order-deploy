import { z } from "zod";
export const MODEL = "@cf/google/gemma-4-26b-a4b-it" as const;
const completion = z.object({
  choices: z.array(
    z.object({
      message: z.object({ content: z.string().nullable() }),
      finish_reason: z.string().nullable().optional(),
    }),
  ),
});
export async function modelJSON(
  ai: Ai,
  system: string,
  user: string,
  schema: Record<string, unknown>,
  max = 14000,
) {
  const result = await ai.run(MODEL, {
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    temperature: 0,
    max_completion_tokens: max,
    chat_template_kwargs: { enable_thinking: false },
    response_format: {
      type: "json_schema",
      json_schema: { name: "lisa", strict: true, schema },
    },
  });
  const parsed = completion.parse(result),
    choice = parsed.choices[0];
  if (!choice?.message.content || choice.finish_reason === "length")
    throw new Error(
      "AI extraction was incomplete. Please try a shorter illustration or retry.",
    );
  return JSON.parse(choice.message.content);
}
export function modelText(result: unknown): string {
  return completion.parse(result).choices[0]?.message.content ?? "";
}
