import type { APIRoute } from 'astro';
import { llmsTxt, markdownResponse } from '../lib/llm';

export const GET: APIRoute = () => markdownResponse(llmsTxt());
