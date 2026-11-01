import { ChatGoogleGenerativeAI } from '@langchain/google-genai'
import dotenv from 'dotenv'
dotenv.config()

interface InferenceConfig {
    model: string;
    apiKey: string | undefined;
    temperature: number;
    maxRetries: number;
}

const config: InferenceConfig = {
    model: "gemini-3.8-flash",
    apiKey: process.env.GEMINI_API_KEY,
    temperature: 0.2,
    maxRetries: 1,
};

export const gemini = new ChatGoogleGenerativeAI(config);


export const llama = gemini
export const groq = gemini
export const mistral = gemini