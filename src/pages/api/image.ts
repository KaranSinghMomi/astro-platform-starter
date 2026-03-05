import type { APIRoute } from 'astro';
import { getStore } from '@netlify/blobs';

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
    const key = url.searchParams.get('key');
    if (!key) {
        return new Response('Bad Request: missing key parameter', { status: 400 });
    }

    const imageStore = getStore('images');
    const result = await imageStore.getWithMetadata(key);

    if (!result || !result.data) {
        return new Response('Not Found', { status: 404 });
    }

    const contentType = result.metadata?.contentType || 'application/octet-stream';
    const blob = await result.data.arrayBuffer();

    return new Response(blob, {
        headers: {
            'Content-Type': contentType,
            'Cache-Control': 'public, max-age=31536000, immutable'
        }
    });
};
