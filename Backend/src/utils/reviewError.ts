export class ReviewError extends Error {
    constructor(message: string, public readonly status: number, cause?: unknown) {
        super(message, { cause });
        this.name = 'ReviewError';
    }
}

export function reviewStageError(stage: string, cause: unknown): ReviewError {
    if (cause instanceof ReviewError) return cause;
    const error = cause as { status?: unknown; response?: { status?: unknown }; code?: unknown } | null;
    const status = Number(error?.status ?? error?.response?.status);
    if (status === 429) {
        return new ReviewError('AI or source service quota/rate limit reached. Please try again later.', 429, cause);
    }
    if (status === 504 || error?.code === 'ETIMEDOUT' || error?.code === 'ECONNABORTED') {
        return new ReviewError(`${stage} timed out. Please try again.`, 504, cause);
    }
    return new ReviewError(`${stage} failed. Please try again later.`, 502, cause);
}

export function reviewErrorResponse(error: unknown) {
    return {
        status: error instanceof ReviewError ? error.status : 500,
        body: {
            success: false,
            message: error instanceof ReviewError ? error.message : 'Unable to process the review. Please try again later.',
        },
    };
}
