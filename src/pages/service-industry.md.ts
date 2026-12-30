import type { APIRoute } from 'astro';
import { markdownForKind, markdownResponse } from '../lib/llm';

export const GET: APIRoute = () => markdownResponse(markdownForKind('service_industry') ?? '');
