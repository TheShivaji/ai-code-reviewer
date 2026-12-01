import { ReviewError, reviewStageError } from "../utils/reviewError.js";
import axios from 'axios';
import { traceable } from 'langsmith/traceable';

export interface FetchedCode {
  code: string;
  isDiff: boolean;
}

export const fetchFromURL = traceable(
  async (url: string): Promise<FetchedCode> => {
    try {
      // GitHub Raw URL
      if (url.includes('raw.githubusercontent.com')) {
        const response = await axios.get(url);
        return { code: response.data, isDiff: false };
      }

      // GitHub PR diff
      if (url.includes('github.com') && url.includes('/pull/')) {
        const apiUrl = url
          .replace('github.com', 'api.github.com/repos')
          .replace('/pull/', '/pulls/');
        const response = await axios.get(apiUrl, {
          headers: { Accept: 'application/vnd.github.diff' }
        });
        return { code: response.data, isDiff: true };
      }

      // GitHub normal file URL
      if (url.includes('github.com')) {
        const rawUrl = url
          .replace('github.com', 'raw.githubusercontent.com')
          .replace('/blob/', '/');
        const response = await axios.get(rawUrl);
        return { code: response.data, isDiff: false };
      }

      // GitLab MR diff
      if (url.includes('gitlab.com') && url.includes('/merge_requests/')) {
        const parts = url.match(/gitlab\.com\/(.+?)\/-\/merge_requests\/(\d+)/);
        if (parts) {
          const [, projectPath, mrId] = parts;
          const encodedPath = encodeURIComponent(projectPath);
          const apiUrl = `https://gitlab.com/api/v4/projects/${encodedPath}/merge_requests/${mrId}/diffs`;
          console.log(`[Fetcher] Fetching GitLab MR Diffs from: ${apiUrl}`);
          console.log(`[Fetcher] Using GITLAB_TOKEN: ${process.env.GITLAB_TOKEN ? 'Yes (starts with ' + process.env.GITLAB_TOKEN.substring(0, 10) + '...)' : 'No'}`);
          const response = await axios.get(apiUrl, {
            headers: process.env.GITLAB_TOKEN
              ? { 'PRIVATE-TOKEN': process.env.GITLAB_TOKEN }
              : {}
          });
          const diffText = response.data
            .map((d: any) => `--- ${d.old_path}\n+++ ${d.new_path}\n${d.diff}`)
            .join('\n\n');
          return { code: diffText, isDiff: true };
        }
      }

      throw new ReviewError('Invalid URL format. Use a supported GitHub file, pull request, or GitLab merge request URL.', 400);

    } catch (error: any) {
      console.error(`[Fetcher] Error details:`, error?.response ? { status: error.response.status } : error?.message);
      throw reviewStageError("Source fetch", error);
    }
  },
  { name: "fetchFromURL", run_type: "tool" }
);

export const postGitLabComment = traceable(
  async (mrUrl: string, comment: string): Promise<void> => {
    try {
      const parts = mrUrl.match(/gitlab\.com\/(.+?)\/-\/merge_requests\/(\d+)/);
      if (!parts) throw new ReviewError('Invalid GitLab MR URL', 400);

      const [, projectPath, mrId] = parts;
      const encodedPath = encodeURIComponent(projectPath);

      await axios.post(
        `https://gitlab.com/api/v4/projects/${encodedPath}/merge_requests/${mrId}/notes`,
        { body: comment },
        { headers: { 'PRIVATE-TOKEN': process.env.GITLAB_TOKEN } }
      );
      console.log('✅ GitLab comment posted!');
    } catch (error: any) {
      console.log('GitLab comment failed:', error?.message);
      throw reviewStageError('GitLab comment publishing', error);
    }
  },
  { name: "postGitLabComment", run_type: "tool" }
);
