import dotenv from "dotenv"
dotenv.config()
import { StateGraph, START, END, Annotation, MemorySaver } from "@langchain/langgraph"
import { z } from "zod"
import { gemini } from "./model.js"
import { fetchFromURL } from "./fetcher.agent.js"
import { security_agent } from "./security.agent.js"
import { decision_layer } from "./decision.agent.js"
import { fix_generator } from "./fixgenerator.agent.js"
import { action_agent } from "./action.agent.js"
import { traceable } from "langsmith/traceable"


const stateSchema = Annotation.Root({
    code: Annotation<string>(),
    language: Annotation<string>(),
    source_type: Annotation<string>(),
    is_diff: Annotation<boolean>(),
    url: Annotation<string>(),
    security_feedback: Annotation<string>(),
    bug_feedback: Annotation<string>(),
    performance_feedback: Annotation<string>(),
    best_practices_feedback: Annotation<string>(),
    severity: Annotation<string>(),
    fixed_code: Annotation<string>(),
    pr_comment: Annotation<string>(),
    final_review: Annotation<string>(),
})

export type GraphState = typeof stateSchema.State;

const agentIssueSchema = z.object({
    title: z.string().describe("Short title describing the issue"),
    severity: z.enum(["Critical", "High", "Medium", "Low", "Warning"]).describe("Severity level"),
    description: z.string().describe("Specific details of the issue"),
    fix: z.string().describe("Corrected code block or description of fix"),
})

const agentFeedbackSchema = z.object({
    issues: z.array(agentIssueSchema).describe("List of detected issues"),
    summary: z.string().describe("Overall summary of findings"),
})

const structuredAgentModel = gemini.withStructuredOutput(agentFeedbackSchema)

// 0. Fetcher Node: Pulls code/diff from GitLab / GitHub URL if provided
const fetcher_node = traceable(
    async (state: GraphState) => {
        try {
            if (state.url) {
                console.log(`[Fetcher Node] Pulling code from URL: ${state.url}`);
                const fetched = await fetchFromURL(state.url);
                return {
                    code: fetched.code,
                    is_diff: fetched.isDiff,
                };
            }
            return {};
        } catch (error) {
            console.error("[Fetcher Node Error]:", (error as Error).message);
            return {};
        }
    },
    { name: "fetcher_node", run_type: "tool" }
);

const bug_detector = traceable(
    async (state: GraphState) => {
        try {
            const response = await structuredAgentModel.invoke([
                {
                    role: "system",
                    content: `You are a senior software engineer and code auditor.
Analyze the given code carefully for:
1. Logic bugs
2. Edge cases
3. Bad error handling
4. Null/undefined risks
${state.is_diff ? "CRITICAL: The input is a Git diff. You MUST ONLY analyze issues introduced by the new/added lines (lines starting with '+')." : ""}`
                },
                {
                    role: "user",
                    content: `${state.is_diff ? 'Diff:' : 'Code:'}\n${state.code}\n\nLanguage:\n${state.language}`
                },
            ]);

            return {
                bug_feedback: JSON.stringify(response),
            };
        } catch (error) {
            console.log("Bug Detector Error:", (error as Error).message);

            return {
                bug_feedback: JSON.stringify({ issues: [], summary: "Bug analysis failed." }),
            };
        }
    },
    { name: "bug_detector", run_type: "chain" }
);

const performance_analyser = traceable(
    async (state: GraphState) => {
        try {
            const response = await structuredAgentModel.invoke([
                {
                    role: "system",
                    content: `You are a senior performance engineer.
Analyze the code for:
1. Time complexity issues
2. Memory inefficiencies
3. Unnecessary loops
4. Expensive operations
5. Blocking operations
6. Poor async handling
${state.is_diff ? "CRITICAL: The input is a Git diff. You MUST ONLY analyze performance issues introduced by the new/added lines (lines starting with '+')." : ""}`
                },
                {
                    role: "user",
                    content: `${state.is_diff ? 'Diff:' : 'Code:'}\n${state.code}\n\nLanguage:\n${state.language}`
                },
            ]);

            return {
                performance_feedback: JSON.stringify(response),
            };
        } catch (error) {
            console.log("Performance Analyser Error:", (error as Error).message);

            return {
                performance_feedback: JSON.stringify({ issues: [], summary: "Performance analysis failed." }),
            };
        }
    },
    { name: "performance_analyser", run_type: "chain" }
);

const best_practices_feedback = traceable(
    async (state: GraphState) => {
        try {
            const response = await structuredAgentModel.invoke([
                {
                    role: "system",
                    content: `You are a senior software architect.
Review the code for:
1. Clean code principles
2. Naming conventions
3. Reusability and Maintainability
4. SOLID principles
5. Error handling and logging
${state.is_diff ? "CRITICAL: The input is a Git diff. You MUST ONLY analyze best practice issues introduced by the new/added lines (lines starting with '+')." : ""}`
                },
                {
                    role: "user",
                    content: `${state.is_diff ? 'Diff:' : 'Code:'}\n${state.code}\n\nLanguage:\n${state.language}`
                }
            ]);

            return {
                best_practices_feedback: JSON.stringify(response),
            };
        } catch (error) {
            console.log("Best Practices Error:", (error as Error).message);

            return {
                best_practices_feedback: JSON.stringify({ issues: [], summary: "Best practices analysis failed." }),
            };
        }
    },
    { name: "best_practices_agent", run_type: "chain" }
);

const final_reviewer = traceable(
    async (state: GraphState) => {
        try {
            const response = await gemini.invoke([
                {
                    role: "system",
                    content: `
You are a Staff-level code reviewer.

Your job:
1. Consolidate all findings from the provided Bug, Performance, and Best Practices reports.
2. Remove duplicate issues and prioritize critical problems.
3. Give an overall engineering assessment and decide production readiness.
4. Keep the review concise, punchy, and to the point (under 250 words).

CRITICAL: You MUST ONLY report issues that are explicitly mentioned in the Bug, Performance, or Best Practices reports below. Do NOT assume, hallucinate, or add any other issues that are not present in the provided reports.
            `,

                },
                {
                    role: "user",
                    content: `
Bug Analysis:
${state.bug_feedback}

Performance Analysis:
${state.performance_feedback}

Best Practices Analysis:
${state.best_practices_feedback}

Return output in markdown.

Required Format:

# Final Code Review

## Overall Score
Score: X/10

## Critical Issues
- Issue 1
- Issue 2
- Issue 3

## Strengths
- Strength 1
- Strength 2

## Recommended Improvements
- Improvement 1
- Improvement 2

## Production Readiness
Explain whether this code is production ready or not.

## Final Verdict
2-3 concise lines.

[Unique ID: ${Date.now()}]
            `,
                },
            ]);
            const content = typeof response.content === "string" ? response.content : JSON.stringify(response.content);
            return {
                final_review: content,
            };
        } catch (error) {
            console.log("Final Reviewer Error:", (error as Error).message);
            return {
                final_review: "Final review failed.",
            };
        }
    },
    { name: "final_reviewer", run_type: "chain" }
);


function routeFromStart(state: GraphState): string[] {
    if (state.url || ['gitlab_url', 'github_url', 'pr_diff'].includes(state.source_type)) {
        return ["fetcher_node"];
    }
    return ["security_agent", "bug_detector", "performance_analyser", "best_practices_agent"];
}


function shouldRunActionAgent(state: GraphState): "run_action" | "skip_action" {
    if (state.is_diff || state.source_type !== 'paste') {
        return "run_action";
    }
    return "skip_action";
}
function shouldGenerateFixes(state: GraphState): "generate_fixes" | "skip_fixes" {
    try {
        const sev: any = typeof state.severity === 'string'
            ? JSON.parse(state.severity)
            : state.severity;

        const issueCount = (sev?.critical_count || 0) + (sev?.warning_count || 0);

        if (issueCount > 0) {
            return "generate_fixes";
        }
    } catch (e) {

        return "generate_fixes";
    }


    return "skip_fixes";
}


export const checkpointer = new MemorySaver();

// Lang graph definition
export const graph = new StateGraph(stateSchema)
    .addNode("fetcher_node", (state: GraphState) => fetcher_node(state))
    .addNode("security_agent", security_agent)
    .addNode("bug_detector", (state: GraphState) => bug_detector(state))
    .addNode("performance_analyser", (state: GraphState) => performance_analyser(state))
    .addNode("best_practices_agent", (state: GraphState) => best_practices_feedback(state))
    .addNode("decision_layer", (state:GraphState) => decision_layer(state))
    .addNode("fix_generator", (state: GraphState) => fix_generator(state))

    .addNode("action_agent", (state:GraphState) =>
    action_agent(state))
    .addNode("final_reviewer", (state: GraphState) => final_reviewer(state))


    .addConditionalEdges(
        START,
        routeFromStart,
        ["fetcher_node", "security_agent", "bug_detector", "performance_analyser", "best_practices_agent"]
    )


    .addEdge("fetcher_node", "security_agent")
    .addEdge("fetcher_node", "bug_detector")
    .addEdge("fetcher_node", "performance_analyser")
    .addEdge("fetcher_node", "best_practices_agent")


    .addEdge("security_agent", "decision_layer")
    .addEdge("bug_detector", "decision_layer")
    .addEdge("performance_analyser", "decision_layer")
    .addEdge("best_practices_agent", "decision_layer")

    // 4. Decision Layer → Fix Generator (Suggested fixes banega)

    .addConditionalEdges(
        "decision_layer",
        shouldGenerateFixes,
        {
            generate_fixes: "fix_generator", skip_fixes: "final_reviewer"
        }
    )

    .addConditionalEdges(
        "fix_generator",
        shouldRunActionAgent,
        {
            run_action: "action_agent",
            skip_action: "final_reviewer",
        }
    )

    // 6. Action Agent → Final Reviewer
    .addEdge("action_agent", "final_reviewer")

    // 7. Final Reviewer → END
    .addEdge("final_reviewer", END)
    .compile({
        checkpointer,
        interruptBefore: ["action_agent"]
    })

const _reviewCodePipeline = traceable(
    async (
        code: string,
        language: string,
        sourceType: string = 'paste',
        isDiff: boolean = false,
        url: string = '',
        threadId: string = ''
    ) => {
        const finalThreadId = threadId || `thread_${Date.now()}_${Math.random().toString(36).substring(7)}`;
        console.log("Invoking graph with input:", { code, language, sourceType, isDiff, url, threadId: finalThreadId });

        const config = { configurable: { thread_id: finalThreadId } };
        const result = await graph.invoke({
            code,
            language,
            source_type: sourceType,
            is_diff: isDiff,
            url,
            security_feedback: "",
            bug_feedback: "",
            performance_feedback: "",
            best_practices_feedback: "",
            severity: "",
            fixed_code: "",
            pr_comment: "",
            final_review: ""
        }, config);

        const stateSnapshot = await graph.getState(config);
        const isInterrupted = Array.isArray(stateSnapshot.next) && stateSnapshot.next.includes("action_agent");

        return {
            security_feedback: result.security_feedback,
            bug_feedback: result.bug_feedback,
            performance_feedback: result.performance_feedback,
            best_practices_feedback: result.best_practices_feedback,
            severity: result.severity,
            fixed_code: result.fixed_code,
            pr_comment: result.pr_comment,
            final_review: result.final_review,
            thread_id: finalThreadId,
            is_interrupted: isInterrupted,
            pending_action: isInterrupted ? "action_agent" : null
        };
    },
    {
        name: "AI Code Reviewer Pipeline",
        run_type: "chain",
        tags: ["langgraph", "code-review"],
    }
);

export const resumeReview = traceable(
    async (threadId: string, approve: boolean = true) => {
        const config = { configurable: { thread_id: threadId } };
        if (!approve) {
            await graph.updateState(config, {
                pr_comment: "PR review comment posting was skipped by user."
            });
        }
        const result = await graph.invoke(null, config);
        return {
            security_feedback: result.security_feedback,
            bug_feedback: result.bug_feedback,
            performance_feedback: result.performance_feedback,
            best_practices_feedback: result.best_practices_feedback,
            severity: result.severity,
            fixed_code: result.fixed_code,
            pr_comment: result.pr_comment,
            final_review: result.final_review,
            thread_id: threadId,
            is_interrupted: false,
            pending_action: null
        };
    },
    {
        name: "Resume Review Pipeline",
        run_type: "chain",
        tags: ["langgraph", "resume"],
    }
);

export const reviewCode = _reviewCodePipeline;