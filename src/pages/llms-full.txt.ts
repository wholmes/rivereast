import type { APIRoute } from 'astro';
import { llmsFullTxt, markdownResponse } from '../lib/llm';

export const GET: APIRoute = () => markdownResponse(llmsFullTxt());
