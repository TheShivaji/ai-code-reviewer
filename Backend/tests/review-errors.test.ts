import assert from 'node:assert/strict';
import test from 'node:test';
import { ReviewError, reviewErrorResponse, reviewStageError } from '../src/utils/reviewError.js';

process.env.LANGSMITH_TRACING = 'false';
process.env.LANGCHAIN_TRACING_V2 = 'false';

test('review errors preserve rate limits, timeouts, and safe public messages', () => {
    assert.equal(reviewStageError('Analysis', { status: 429 }).status, 429);
    assert.equal(reviewStageError('Fetch', { response: { status: 429 } }).status, 429);
    assert.equal(reviewStageError('Analysis', { code: 'ETIMEDOUT' }).status, 504);
    assert.equal(reviewStageError('Analysis', null).status, 502);
    const invalid = new ReviewError('Invalid URL', 400);
    assert.equal(reviewStageError('Fetch', invalid), invalid);
    const response = reviewErrorResponse(new Error('secret database connection string'));
    assert.equal(response.status, 500);
    assert.equal(response.body.success, false);
    assert.doesNotMatch(response.body.message, /secret/);
});

test('failed security analysis rejects instead of returning empty findings', async () => {
    process.env.GEMINI_API_KEY = 'test-key';
    process.env.LANGSMITH_TRACING = 'false';
    const { gemini } = await import('../src/ai/model.js');
    const original = gemini.withStructuredOutput;
    try {
        gemini.withStructuredOutput = (() => ({
            invoke: async () => { throw { status: 429 }; },
        })) as typeof original;
        const { security_agent } = await import('../src/ai/security.agent.js');
        await assert.rejects(
            () => security_agent({ code: 'const x = 1', language: 'javascript' }),
            (error: unknown) => error instanceof ReviewError && error.status === 429,
        );
    } finally {
        gemini.withStructuredOutput = original;
    }
});

test('failed GitLab publication rejects instead of reporting success', async () => {
    const { default: axios } = await import('axios');
    const original = axios.post;
    try {
        axios.post = async () => { throw { response: { status: 503 } }; };
        const { postGitLabComment } = await import('../src/ai/fetcher.agent.js');
        await assert.rejects(
            () => postGitLabComment('https://gitlab.com/group/project/-/merge_requests/1', 'Review'),
            (error: unknown) => error instanceof ReviewError && error.status === 502,
        );
    } finally {
        axios.post = original;
    }
});
