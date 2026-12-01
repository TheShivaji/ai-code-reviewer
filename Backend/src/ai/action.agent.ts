import { reviewStageError } from "../utils/reviewError.js";
import { gemini } from "./model.js"
import { traceable } from "langsmith/traceable"
import type { GraphState } from "./langgraph.js"

export const action_agent = traceable(
    async (state: GraphState) => {
        try {
            const response = await gemini.invoke([
                {
                    role: "system",
                    content: `
You are a GitHub / GitLab PR review bot.

Generate a concise, professional PR review comment:
1. Quick 2-line summary of changes.
2. A clean markdown table of findings (Bugs, Security, Performance, Best Practices) with severity counts.
3. 2-3 bullet points highlighting the most important recommendations.
4. Keep the tone helpful and concise. Do NOT regenerate large code blocks. Keep output under 250 words.
`
                },
                {
                    role: "user",
                    content: `
${state.is_diff ? 'Diff:' : 'Code:'}
${state.code}

Findings:
- Security: ${state.security_feedback}
- Bugs: ${state.bug_feedback}
- Performance: ${state.performance_feedback}
- Best Practices: ${state.best_practices_feedback}
`
                }
            ]);

            const content = typeof response.content === "string" 
                ? response.content.trim() 
                : JSON.stringify(response.content);

            // Append collapsible fixed code cleanly without wasting AI tokens to re-write it
            const finalPrComment = `${content}

<details>
<summary>View Suggested Code Fixes</summary>

${state.fixed_code || "No code changes suggested."}

</details>`;

            return { pr_comment: finalPrComment };

        } catch (error) {
            console.log("Action Agent Error:", (error as Error | null)?.message);
            throw reviewStageError("PR comment generation", error);
        }
    },
    { name: "action_agent", run_type: "chain" }
);
