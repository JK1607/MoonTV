import { NextRequest } from 'next/server';

export const runtime = 'edge';

/**
 * 内置图片代理：/api/image-proxy?url=<图片地址>
 * 片源图床常拦截外站 Referer 或在部分网络下无法直连，经由本站转发可避免封面空白。
 * 受 middleware 登录校验保护，只转发图片内容。
 */
export async function GET(request: NextRequest) {
  const target = request.nextUrl.searchParams.get('url');
  if (!target) {
    return new Response('Missing url', { status: 400 });
  }

  let targetUrl: URL;
  try {
    targetUrl = new URL(target);
  } catch {
    return new Response('Invalid url', { status: 400 });
  }
  if (targetUrl.protocol !== 'http:' && targetUrl.protocol !== 'https:') {
    return new Response('Invalid protocol', { status: 400 });
  }

  const headers: Record<string, string> = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
    Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
  };
  // 豆瓣图片无 Referer 返回 418，外站 Referer 返回 403，需带豆瓣自身 Referer
  if (targetUrl.hostname.endsWith('doubanio.com')) {
    headers.Referer = 'https://movie.douban.com/';
  }

  try {
    const upstream = await fetch(targetUrl.toString(), { headers });

    const contentType = upstream.headers.get('content-type') || '';
    if (!upstream.ok || !contentType.startsWith('image/')) {
      return new Response('Upstream error', { status: 502 });
    }

    return new Response(upstream.body, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=604800, s-maxage=604800',
      },
    });
  } catch {
    return new Response('Fetch failed', { status: 502 });
  }
}
