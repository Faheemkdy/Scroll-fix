import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Common bot user agents and suspicious paths to block
const BANNED_USER_AGENTS = [
  'HTTrack', 'Wget', 'curl', 'python-requests', 'Scrapy', 
  'AhrefsBot', 'SemrushBot', 'Go-http-client', 'libwww-perl',
];

const BANNED_PATHS = [
  '/.env', '/.git', '/wp-admin', '/admin.php', '/config.php', 
  '/.vscode', '/.ssh', '/composer.json', '/package.json'
];

export function middleware(request: NextRequest) {
  const userAgent = request.headers.get('user-agent') || '';
  const pathname = request.nextUrl.pathname;
  
  // 1. Basic Bot & Path Protection
  if (BANNED_USER_AGENTS.some(bot => userAgent.includes(bot)) || 
      BANNED_PATHS.some(path => pathname.includes(path))) {
    return new NextResponse('Access denied. Security protocol triggered.', { status: 403 });
  }

  // 2. Protect Admin Routes
  if (request.nextUrl.pathname.startsWith('/admin')) {
    // This is where you'd check for a session/cookie
    // For now, we ensure it's not being hit by simple bots
  }

  // 3. Security Headers (redundant if set in next.config.ts but good for dynamic responses)
  const response = NextResponse.next();
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  
  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
