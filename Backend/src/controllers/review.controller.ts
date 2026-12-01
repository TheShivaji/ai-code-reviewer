import { reviewErrorResponse } from "../utils/reviewError.js";
import prisma from '../db/prisma.js';
import { reviewCode, resumeReview } from '../ai/langgraph.js';
import { detectLanguage } from '../utils/detectlanguage.js';
import { extractScore } from '../utils/extractScore.js';
import { fetchFromURL } from '../ai/fetcher.agent.js';
import { v4 as uuidv4 } from 'uuid';
import type { Request, Response } from 'express';
import type { AuthRequest } from './auth.controller.js';

export const formatReview = (review: any) => {
    if (!review) return review;
    return {
        ...review,
        user_id: review.userId ?? review.user_id,
        source_type: review.sourceType ?? review.source_type,
        security_feedback: review.securityFeedback ?? review.security_feedback,
        bug_feedback: review.bugFeedback ?? review.bug_feedback,
        performance_feedback: review.performanceFeedback ?? review.performance_feedback,
        best_practice_feedback: review.bestPracticeFeedback ?? review.best_practice_feedback,
        fixed_code: review.fixedCode ?? review.fixed_code,
        pr_comment: review.prComment ?? review.pr_comment,
        final_summary: review.finalSummary ?? review.final_summary,
        share_token: review.shareToken ?? review.share_token,
        created_at: review.createdAt ?? review.created_at,
        thread_id: review.threadId ?? review.thread_id,
        is_interrupted: review.isInterrupted ?? review.is_interrupted ?? false,
        pending_action: review.pendingAction ?? review.pending_action ?? null
    };
};

export const createReview = async (req: AuthRequest, res: Response) => {
    try {
        const { githubUrl, prUrl, gitlabUrl } = req.body;
        let { code } = req.body;
        let { language } = req.body;
        let sourceType = 'paste';

        let isDiff = false;
        let actualGitLabUrl = gitlabUrl;
        let actualPrUrl = prUrl;

        if (prUrl && prUrl.includes('gitlab.com')) {
            actualGitLabUrl = prUrl;
            actualPrUrl = undefined;
        }

        if (githubUrl) {
            const fetched = await fetchFromURL(githubUrl);
            code = fetched.code;
            isDiff = fetched.isDiff;
            sourceType = 'github_url';
        } else if (actualPrUrl) {
            const fetched = await fetchFromURL(actualPrUrl);
            code = fetched.code;
            isDiff = fetched.isDiff;
            sourceType = 'pr_diff';
        } else if (actualGitLabUrl) {
            const fetched = await fetchFromURL(actualGitLabUrl);
            code = fetched.code;
            isDiff = fetched.isDiff;
            sourceType = 'gitlab_url';
        }

        if (!code) {
            return res.status(400).json({
                success: false,
                message: "Code is required"
            });
        }

        if (!language || language === 'auto') {
            language = detectLanguage(code);
            console.log("Automatically detected language:", language);
        }

        const targetUrl = actualGitLabUrl || actualPrUrl || githubUrl || '';
        const threadId = req.body.threadId || (req.userId ? `user_${req.userId}_${uuidv4()}` : `guest_${uuidv4()}`);

        const review = await reviewCode(code, language, sourceType, isDiff, targetUrl, threadId);

        console.log(`[Review Controller] Thread ID: ${threadId}`);
        console.log(`[Review Controller] Is Interrupted: ${review.is_interrupted}`);

        // Only post comment immediately if NOT interrupted
        if (!review.is_interrupted && actualGitLabUrl && review.pr_comment) {
            const { postGitLabComment } = await import('../ai/fetcher.agent.js');
            await postGitLabComment(actualGitLabUrl, review.pr_comment);
        }

        const score = extractScore(review.final_review);
        const shareToken = uuidv4();

        const createdReview = await prisma.review.create({
            data: {
                userId: req.userId ? Number(req.userId) : null,
                code,
                language,
                sourceType,
                securityFeedback: review.security_feedback,
                bugFeedback: review.bug_feedback,
                performanceFeedback: review.performance_feedback,
                bestPracticeFeedback: review.best_practices_feedback,
                severity: review.severity,
                fixedCode: review.fixed_code,
                prComment: review.pr_comment,
                finalSummary: review.final_review,
                score,
                shareToken
            }
        });

        res.status(201).json({
            success: true,
            message: review.is_interrupted ? "Review paused for human approval" : "Review created successfully",
            thread_id: threadId,
            is_interrupted: review.is_interrupted,
            pending_action: review.pending_action,
            review: {
                ...formatReview(createdReview),
                thread_id: threadId,
                is_interrupted: review.is_interrupted,
                pending_action: review.pending_action,
                actual_gitlab_url: actualGitLabUrl
            }
        });
    } catch (error) {
        console.log("Error in createReview", (error as Error | null)?.message);
        const failure = reviewErrorResponse(error);
        return res.status(failure.status).json(failure.body);
    }
};

export const resumeActionReview = async (req: AuthRequest, res: Response) => {
    try {
        const { threadId, approve, reviewId, actualGitLabUrl } = req.body;
        if (!threadId) {
            return res.status(400).json({ success: false, message: "threadId is required" });
        }

        console.log(`[Resume Action Review] Thread: ${threadId}, Approve: ${approve}`);
        const result = await resumeReview(threadId, approve !== false);

        if (approve !== false && actualGitLabUrl && result.pr_comment) {
            const { postGitLabComment } = await import('../ai/fetcher.agent.js');
            await postGitLabComment(actualGitLabUrl, result.pr_comment);
        }

        let updatedReview = null;
        if (reviewId) {
            updatedReview = await prisma.review.update({
                where: { id: Number(reviewId) },
                data: {
                    prComment: result.pr_comment,
                    finalSummary: result.final_review
                }
            });
        }

        res.json({
            success: true,
            message: approve !== false ? "PR comment approved and published!" : "PR comment skipped by user.",
            review: updatedReview ? formatReview(updatedReview) : formatReview(result)
        });
    } catch (error) {
        console.log("Error in resumeActionReview:", (error as Error | null)?.message);
        const failure = reviewErrorResponse(error);
        return res.status(failure.status).json(failure.body);
    }
};

export const getReviews = async (req: AuthRequest, res: Response) => {
    try {
        const userId = Number(req.userId);
        if (isNaN(userId)) {
            return res.status(400).json({ message: 'Invalid user ID' });
        }

        const reviews = await prisma.review.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' }
        });

        res.json({
            success: true,
            reviews: reviews.map(formatReview)
        });
    } catch (error) {
        console.log("Error in getReviews", (error as Error | null)?.message);
        const failure = reviewErrorResponse(error);
        return res.status(failure.status).json(failure.body);
    }
};

export const getScoreHistory = async (req: AuthRequest, res: Response) => {
    try {
        const userId = Number(req.userId);
        if (isNaN(userId)) {
            return res.status(400).json({ message: 'Invalid user ID' });
        }

        const history = await prisma.review.findMany({
            where: { userId },
            select: {
                score: true,
                language: true,
                createdAt: true
            },
            orderBy: { createdAt: 'asc' },
            take: 20
        });

        res.json({
            success: true,
            history: history.map((item) => ({
                score: item.score,
                language: item.language,
                created_at: item.createdAt
            }))
        });
    } catch (error) {
        console.log("Error in getScoreHistory", (error as Error | null)?.message);
        const failure = reviewErrorResponse(error);
        return res.status(failure.status).json(failure.body);
    }
};

export const getSharedReview = async (req: Request, res: Response) => {
    try {
        const shareToken = String(req.params.shareToken);
        const review = await prisma.review.findUnique({
            where: { shareToken }
        });

        if (!review) {
            return res.status(404).json({ message: 'Review not found' });
        }

        res.json({
            success: true,
            review: formatReview(review)
        });
    } catch (error) {
        console.log("Error in getSharedReview", (error as Error | null)?.message);
        const failure = reviewErrorResponse(error);
        return res.status(failure.status).json(failure.body);
    }
};
