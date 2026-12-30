import type { APIRoute, GetStaticPaths } from 'astro';
import { articles } from '../../data/articles';
import { markdownForArticle, markdownResponse } from '../../lib/llm';

export const getStaticPaths: GetStaticPaths = () =>
  articles.map((article) => ({ params: { slug: article.slug } }));

export const GET: APIRoute = ({ params }) => {
  const body = markdownForArticle(params.slug ?? '');
  if (!body) return new Response('Not found', { status: 404 });
  return markdownResponse(body);
};
